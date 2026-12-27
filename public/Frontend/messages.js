import { socket } from './socket.js';
import { ROOM, state, isOnline, getContact, isChatVisible } from './state.js';
import {
    el,
    createAvatar,
    createRoomAvatar,
    formatDay,
    formatTime,
    showToast
} from './ui.js';

const GROUP_WINDOW = 5 * 60 * 1000;

const app = document.getElementById('app');
const list = document.getElementById('messages');

const chatAvatar = document.getElementById('chat-avatar');
const chatTitle = document.getElementById('chat-title');
const chatStatus = document.getElementById('chat-status');

const form = document.getElementById('message-form');
const input = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const note = document.getElementById('composer-note');

const mediaInput = document.getElementById('media-input');
const mediaBtn = document.getElementById('media-upload-btn');
const upload = document.getElementById('upload');
const uploadStatus = document.getElementById('upload-status');
const uploadPercentage = document.getElementById('upload-percentage');
const uploadProgress = document.getElementById('upload-progress');

let roomMessages = [];
let privateMessages = [];
let historyLoaded = false;  // for the open private conversation
let lastRendered = null;
let pendingSend = null;     // private text not yet confirmed by the server
let uploading = false;
const drafts = new Map();


// Public and private messages use different field names
function normalize(data) {
    return {
        senderId: data.userId || data.senderId,
        name: data.fullName || data.senderName,
        username: data.username,
        text: data.message,
        mediaUrl: data.mediaUrl,
        resourceType: data.resourceType,
        read: data.read === true,
        date: new Date(data.createdAt)
    };
}

function isAtBottom() {
    return list.scrollHeight - list.scrollTop - list.clientHeight < 80;
}

function scrollToBottom() {
    list.scrollTop = list.scrollHeight;
}

function createMedia(message) {
    const isVideo = message.resourceType === 'video';
    const media = el(isVideo ? 'video' : 'img');

    // Keep the newest message in view once the media has a height
    media.addEventListener(isVideo ? 'loadedmetadata' : 'load', () => {
        if (media.dataset.follow) scrollToBottom();
    });

    media.dataset.follow = 'true';
    media.src = message.mediaUrl;

    if (isVideo) {
        media.controls = true;
        return media;
    }

    media.alt = `Photo from ${message.name}`;

    const link = el('a');
    link.href = message.mediaUrl;
    link.target = '_blank';
    link.rel = 'noopener';
    link.append(media);
    return link;
}

// One tick for sent, two for seen
function setReceipt(receipt, read) {
    const label = read ? 'Seen' : 'Sent';
    receipt.className = `receipt bi ${read ? 'bi-check2-all' : 'bi-check2'}`;
    receipt.title = label;
    receipt.setAttribute('aria-label', label);
}

function appendMessage(message) {
    const isMine = message.senderId === state.me?.userId;
    const isPrivate = state.active !== ROOM;

    const newDay = !lastRendered ||
        lastRendered.date.toDateString() !== message.date.toDateString();

    const grouped = !newDay &&
        lastRendered.senderId === message.senderId &&
        message.date - lastRendered.date < GROUP_WINDOW;

    if (newDay) {
        list.append(el('div', 'day', formatDay(message.date)));
    }

    const row = el('div', 'msg');
    row.classList.toggle('is-mine', isMine);
    row.classList.toggle('is-private', isPrivate);
    row.classList.toggle('is-grouped', grouped);

    if (!isMine && !isPrivate && !grouped) {
        const author = el('div', 'msg-author', message.name);
        author.append(el('span', '', `@${message.username}`));
        row.append(
            createAvatar(message.name, message.senderId, { small: true }),
            author
        );
    }

    const bubble = el('div', 'bubble');

    if (message.mediaUrl) {
        bubble.classList.add('is-media');
        bubble.append(createMedia(message));
    } else {
        bubble.append(el('span', 'bubble-text', message.text));
    }

    const time = el('time', '', formatTime(message.date));
    time.dateTime = message.date.toISOString();

    if (isMine && isPrivate) {
        message.receipt = el('i');
        message.receipt.setAttribute('role', 'img');
        setReceipt(message.receipt, message.read);
        time.append(message.receipt);
    }

    bubble.append(time);

    row.append(bubble);
    list.append(row);
    lastRendered = message;
}

function showEmpty(title, text) {
    const empty = el('div', 'empty');
    empty.append(el('h2', '', title), el('p', '', text));
    list.replaceChildren(empty);
}

function renderMessages() {
    list.replaceChildren();
    lastRendered = null;

    const messages = state.active === ROOM ? roomMessages : privateMessages;

    if (messages.length) {
        messages.forEach(appendMessage);
        scrollToBottom();
    } else if (state.active === ROOM) {
        showEmpty('The room is quiet', 'Say hello. Everyone on ChatRoom can read what you post here.');
    } else if (historyLoaded) {
        const name = getContact(state.active)?.fullName;
        showEmpty(`Say hello to ${name}`, 'Only the two of you can see this conversation.');
    }
}

// Add one live message to the open conversation
function addMessage(messages, message) {
    const isMine = message.senderId === state.me?.userId;
    const follow = isMine || isAtBottom();

    messages.push(message);

    if (messages.length === 1) {
        list.replaceChildren();
        lastRendered = null;
    }

    appendMessage(message);

    if (follow) {
        scrollToBottom();
    } else {
        list.querySelectorAll('[data-follow]')
            .forEach((media) => delete media.dataset.follow);
    }
}


// Header and composer reflect who is open and whether they are online
export function updateConversation() {
    const isRoom = state.active === ROOM;
    const contact = isRoom ? null : getContact(state.active);
    const online = !isRoom && isOnline(state.active);

    if (isRoom) {
        chatAvatar.replaceChildren(createRoomAvatar());
        chatTitle.textContent = 'Public room';
        chatStatus.textContent = `${state.online.length} online`;
        input.placeholder = 'Message everyone';
    } else {
        chatAvatar.replaceChildren(
            createAvatar(contact?.fullName, state.active, { online })
        );
        chatTitle.textContent = contact?.fullName || '';
        chatStatus.textContent = online ? 'Online' : 'Offline';
        input.placeholder = `Message ${contact?.fullName || ''}`;
    }

    const canSend = state.connected;
    input.disabled = !canSend;
    sendBtn.disabled = !canSend;
    mediaBtn.disabled = !canSend || uploading;
    mediaBtn.hidden = isRoom;

    note.hidden = isRoom || online || !state.connected;
    note.textContent = `${contact?.fullName} is offline. They will see your messages when they sign in.`;

    // Loading marks messages as read, so wait until the chat is on screen
    if (!isRoom && !historyLoaded && state.connected && isChatVisible()) {
        socket.emit('load private history', state.active);
    }
}

function resizeInput() {
    input.style.height = 'auto';
    input.style.height = `${input.scrollHeight}px`;
}

export function openConversation(id) {
    drafts.set(state.active, input.value);

    if (id !== state.active) {
        privateMessages = [];
        historyLoaded = false;
        state.active = id;
    }

    if (id === ROOM) {
        state.roomUnread = 0;
    } else {
        // Reload so that messages which arrived meanwhile are marked read
        historyLoaded = false;
    }

    app.classList.add('is-chat-open');
    input.value = drafts.get(id) || '';

    renderMessages();
    updateConversation();
    resizeInput();

    if (!input.disabled && window.matchMedia('(hover: hover)').matches) {
        input.focus();
    }
}


function uploadMedia(file) {
    // The user may switch chats during the upload
    const receiverId = state.active;
    const xhr = new XMLHttpRequest();

    function finish(errorMessage) {
        uploading = false;
        upload.hidden = true;
        mediaInput.value = '';
        updateConversation();
        if (errorMessage) showToast(errorMessage);
    }

    if (file.size > 50 * 1024 * 1024) {
        finish('That file is too large. The limit is 50 MB.');
        return;
    }

    uploading = true;
    upload.hidden = false;
    uploadStatus.textContent = `Uploading ${file.name}`;
    uploadPercentage.textContent = '0%';
    uploadProgress.value = 0;
    updateConversation();

    xhr.upload.addEventListener('progress', (event) => {
        if (!event.lengthComputable) return;

        const percentage = Math.round((event.loaded / event.total) * 100);
        uploadProgress.value = percentage;
        uploadPercentage.textContent = `${percentage}%`;

        // The server still has to pass the file on to storage
        if (percentage === 100) uploadStatus.textContent = 'Processing…';
    });

    xhr.addEventListener('load', () => {
        let result = {};

        try {
            result = JSON.parse(xhr.responseText);
        } catch {
            // Upload errors can come back as an HTML page
        }

        if (xhr.status !== 200 || !result.media) {
            finish(result.message || 'Upload failed. Please try again.');
            return;
        }

        socket.emit('private media message', { receiverId, media: result.media });
        finish();
    });

    xhr.addEventListener('error', () => {
        finish('Upload failed. Check your connection and try again.');
    });

    const formData = new FormData();
    formData.append('media', file);
    xhr.open('POST', '/media/upload');
    xhr.send(formData);
}


export function initializeMessages({ onUnreadChange }) {

    form.addEventListener('submit', (event) => {
        event.preventDefault();

        const message = input.value.trim();
        if (!message || input.disabled) return;

        if (state.active === ROOM) {
            socket.emit('chat message', message);
        } else {
            pendingSend = { receiverId: state.active, message };
            socket.emit('private message', pendingSend);
        }

        input.value = '';
        resizeInput();
        input.focus();
    });

    // Enter sends, Shift+Enter adds a line
    input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
            event.preventDefault();
            form.requestSubmit();
        }
    });

    input.addEventListener('input', resizeInput);

    mediaBtn.addEventListener('click', () => mediaInput.click());

    mediaInput.addEventListener('change', () => {
        if (mediaInput.files[0]) uploadMedia(mediaInput.files[0]);
    });

    // Sent on every connection, so this also refreshes after a reconnect
    socket.on('chat history', (history) => {
        roomMessages = history.map(normalize);
        if (state.active === ROOM) renderMessages();
    });

    socket.on('chat message', (data) => {
        const message = normalize(data);

        if (state.active === ROOM) {
            addMessage(roomMessages, message);
        } else {
            roomMessages.push(message);
        }

        if (state.active !== ROOM || !isChatVisible()) {
            state.roomUnread += 1;
            onUnreadChange();
        }
    });

    socket.on('private chat history', (history) => {
        if (state.active === ROOM) return;

        // Ignore a reply for a conversation that is no longer open
        const belongsHere = history.every((message) =>
            [message.senderId, message.receiverId].includes(state.active)
        );
        if (!belongsHere) return;

        privateMessages = history.map(normalize);
        historyLoaded = true;
        renderMessages();
    });

    function receivePrivate(data) {
        const isMine = data.senderId === state.me?.userId;
        const otherId = isMine ? data.receiverId : data.senderId;

        if (isMine && !data.mediaUrl) pendingSend = null;
        if (otherId !== state.active || !historyLoaded) return;

        addMessage(privateMessages, normalize(data));

        if (!isMine && isChatVisible()) {
            socket.emit('mark messages read', data.senderId);
        }
    }

    socket.on('private message', receivePrivate);
    socket.on('private media message', receivePrivate);

    socket.on('messages read', ({ readerId, readAt }) => {
        if (readerId !== state.active) return;

        privateMessages.forEach((message) => {
            if (message.receipt && message.date <= new Date(readAt)) {
                message.read = true;
                setReceipt(message.receipt, true);
            }
        });
    });

    // Catch up on messages that arrived while the tab was in the background
    document.addEventListener('visibilitychange', () => {
        if (state.active === ROOM || !isChatVisible()) return;

        if (historyLoaded) socket.emit('mark messages read', state.active);
        updateConversation();
    });

    socket.on('private message error', (error) => {
        showToast(error);

        // Give the unsent text back
        if (pendingSend?.receiverId === state.active && !input.value) {
            input.value = pendingSend.message;
            resizeInput();
        }
        pendingSend = null;
    });

    socket.on('private history error', showToast);

    // Reload the open private chat after a reconnect
    socket.on('disconnect', () => {
        historyLoaded = false;
    });

    updateConversation();
}
