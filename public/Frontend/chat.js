import { socket } from './socket.js';
import { state } from './state.js';
import { createAvatar, showToast } from './ui.js';
import { initializeMessages, updateConversation } from './messages.js';
import { initializeUsers, renderSidebar } from './users.js';

const app = document.getElementById('app');
const banner = document.getElementById('connection-banner');
const signoutBtn = document.getElementById('signout-btn');

function setConnected(connected) {
    state.connected = connected;
    banner.hidden = connected;
    updateConversation();
}

socket.on('current user', (user) => {
    state.me = user;

    document.getElementById('me-avatar')
        .replaceChildren(createAvatar(user.fullName, user.userId));
    document.getElementById('me-name').textContent = user.fullName;
    document.getElementById('me-username').textContent = `@${user.username}`;
});

socket.on('connect', () => setConnected(true));
socket.on('disconnect', () => setConnected(false));

socket.on('connect_error', (error) => {
    // The session has expired or is no longer valid
    if (['Authentication required', 'Authentication failed', 'User not found'].includes(error.message)) {
        window.location.replace('/signin.html');
        return;
    }

    setConnected(false);
});

// Phones: return to the conversation list
document.getElementById('back-btn').addEventListener('click', () => {
    app.classList.remove('is-chat-open');
    renderSidebar();
});

signoutBtn.addEventListener('click', async () => {
    signoutBtn.disabled = true;

    try {
        const response = await fetch('/user/signout', { method: 'POST' });
        if (!response.ok) throw new Error('Signout failed');

        socket.disconnect();
        sessionStorage.clear();
        window.location.replace('/signin.html');
    } catch (error) {
        console.error('Signout error:', error);
        signoutBtn.disabled = false;
        showToast('Could not sign out. Please try again.');
    }
});

initializeMessages({ onUnreadChange: renderSidebar });
initializeUsers();
