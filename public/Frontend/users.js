import { socket } from './socket.js';
import { ROOM, state, isOnline, getContact, isChatVisible } from './state.js';
import { el, createAvatar, showToast } from './ui.js';
import { openConversation, updateConversation } from './messages.js';

const roomBtn = document.getElementById('room-btn');
const roomSub = document.getElementById('room-sub');
const roomBadge = document.getElementById('room-badge');

const searchInput = document.getElementById('user-search-input');
const searchResults = document.getElementById('search-results');
const sidebarMain = document.getElementById('sidebar-main');

const requestsSection = document.getElementById('requests-section');
const contactRequests = document.getElementById('contact-requests');
const contactsList = document.getElementById('contacts');
const onlineSection = document.getElementById('online-section');
const onlineUsers = document.getElementById('online-users');

// Requests sent since this page was opened
const requested = new Set();

async function api(url, body) {
    const response = await fetch(url, body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Something went wrong');

    return data;
}

function createRowText(name, sub) {
    const text = el('span', 'row-text');
    text.append(
        el('span', 'row-name truncate', name),
        el('span', 'row-sub truncate', sub)
    );
    return text;
}

function selectConversation(id) {
    searchInput.value = '';
    showSearch(false);
    openConversation(id);
    renderSidebar();
}


// A contact opens a chat; anyone else can be sent a request
function createContactRow(user) {
    const online = isOnline(user._id);
    const isOpen = state.active === user._id && isChatVisible();
    const unread = isOpen ? 0 : state.unread[user._id] || 0;

    const row = el('button', 'row');
    row.type = 'button';
    row.dataset.userId = user._id;
    row.classList.toggle('has-unread', unread > 0);
    row.setAttribute('aria-current', state.active === user._id);
    row.append(
        createAvatar(user.fullName, user._id, { online }),
        createRowText(user.fullName, online ? 'Online' : 'Offline')
    );

    if (unread) {
        const badge = el('span', 'badge', String(unread));
        badge.setAttribute('aria-label', `${unread} unread`);
        row.append(badge);
    }

    row.addEventListener('click', () => selectConversation(user._id));

    const item = el('li');
    item.append(row);
    return item;
}

function createPersonRow(user) {
    const item = el('li', 'row');
    const button = el('button', 'btn btn-quiet', 'Add');
    button.type = 'button';
    button.setAttribute('aria-label', `Add ${user.fullName}`);

    if (requested.has(user._id)) {
        button.disabled = true;
        button.textContent = 'Requested';
    }

    button.addEventListener('click', async () => {
        button.disabled = true;

        try {
            await api('/user/contact-request', { receiverId: user._id });
            requested.add(user._id);
            button.textContent = 'Requested';
        } catch (error) {
            button.disabled = false;
            showToast(error.message);
        }
    });

    item.append(
        createAvatar(user.fullName, user._id, { online: isOnline(user._id) }),
        createRowText(user.fullName, `@${user.username}`),
        button
    );
    return item;
}

export function renderSidebar() {
    // Rebuilding the list must not drop keyboard focus
    const focusedId = document.activeElement?.dataset?.userId;

    roomBtn.setAttribute('aria-current', state.active === ROOM);
    roomSub.textContent = `${state.online.length} online`;
    roomBadge.textContent = state.roomUnread;
    roomBadge.hidden = state.roomUnread === 0;

    const contacts = [...state.contacts].sort((a, b) =>
        isOnline(b._id) - isOnline(a._id) || a.fullName.localeCompare(b.fullName)
    );

    if (contacts.length) {
        contactsList.replaceChildren(...contacts.map(createContactRow));
    } else {
        contactsList.replaceChildren(
            el('li', 'list-note', 'No contacts yet. Find someone by username to send a request.')
        );
    }

    const others = state.online
        .filter((user) =>
            user.userId !== state.me?.userId &&
            !getContact(user.userId) &&
            !state.requests.some((request) => request.senderId._id === user.userId)
        )
        .map((user) => ({ ...user, _id: user.userId }));

    onlineSection.hidden = others.length === 0;
    onlineUsers.replaceChildren(...others.map(createPersonRow));

    if (focusedId) {
        contactsList.querySelector(`[data-user-id="${focusedId}"]`)?.focus();
    }
}


async function loadContacts() {
    try {
        const { contacts } = await api('/user/contacts');

        // Skip contacts whose account no longer exists
        state.contacts = contacts.filter(Boolean);
    } catch (error) {
        console.error('Load contacts error:', error);
        showToast('Could not load your contacts. Refresh to try again.');
    }

    renderSidebar();
    updateConversation();
}

async function loadContactRequests() {
    try {
        const data = await api('/user/contact-requests');
        state.requests = data.requests.filter((request) => request.senderId);

        requestsSection.hidden = state.requests.length === 0;
        contactRequests.replaceChildren(...state.requests.map(createRequestRow));
        renderSidebar();
    } catch (error) {
        console.error('Load contact requests error:', error);
        showToast('Could not load contact requests. Refresh to try again.');
    }
}

function createRequestRow(request) {
    const { fullName, username, _id } = request.senderId;

    const item = el('li', 'row request');
    const actions = el('div', 'request-actions');
    const acceptBtn = el('button', 'btn', 'Accept');
    const rejectBtn = el('button', 'btn btn-quiet', 'Reject');

    async function respond(action) {
        acceptBtn.disabled = true;
        rejectBtn.disabled = true;

        try {
            await api('/user/respond-contact-request', {
                requestId: request._id,
                action
            });
            await Promise.all([loadContactRequests(), loadContacts()]);
        } catch (error) {
            acceptBtn.disabled = false;
            rejectBtn.disabled = false;
            showToast(error.message);
        }
    }

    acceptBtn.type = 'button';
    rejectBtn.type = 'button';
    acceptBtn.addEventListener('click', () => respond('accepted'));
    rejectBtn.addEventListener('click', () => respond('rejected'));

    actions.append(acceptBtn, rejectBtn);
    item.append(
        createAvatar(fullName, _id),
        createRowText(fullName, `@${username}`),
        actions
    );
    return item;
}


function showSearch(visible) {
    searchResults.hidden = !visible;
    sidebarMain.hidden = visible;
}

let searchTimer;

async function searchUsers(query) {
    let rows;

    try {
        const { users } = await api(
            `/user/search?username=${encodeURIComponent(query)}`
        );

        rows = users.length
            ? users.map((user) =>
                getContact(user._id) ? createContactRow(user) : createPersonRow(user)
            )
            : [el('li', 'list-note', `No one has a username like “${query}”.`)];
    } catch (error) {
        console.error('User search error:', error);
        rows = [el('li', 'list-note', 'Search is not working right now. Try again.')];
    }

    // Ignore results for text that has since changed
    if (searchInput.value.trim() !== query) return;

    searchResults.replaceChildren(...rows);
    showSearch(true);
}


export function initializeUsers() {

    roomBtn.addEventListener('click', () => selectConversation(ROOM));

    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimer);
        const query = searchInput.value.trim();

        if (!query) {
            showSearch(false);
            return;
        }

        searchTimer = setTimeout(() => searchUsers(query), 200);
    });

    socket.on('update users', (users) => {
        state.online = users;
        renderSidebar();
        updateConversation();
    });

    socket.on('unread counts', (counts) => {
        state.unread = counts;
        renderSidebar();
    });

    socket.on('new contact request', () => {
        loadContactRequests();
        showToast('You have a new contact request.');
    });

    socket.on('contact request accepted', () => {
        loadContacts();
        showToast('Your contact request was accepted.');
    });

    // Also runs after a reconnect, when events may have been missed
    socket.on('connect', () => {
        loadContactRequests();
        loadContacts();
    });

    renderSidebar();
}
