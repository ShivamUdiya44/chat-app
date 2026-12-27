// Shared client state. ROOM is the public room; any other value of
// `active` is the user ID of the open private conversation.
export const ROOM = 'room';

export const state = {
    me: null,
    active: ROOM,
    connected: false,
    contacts: [],
    requests: [],
    online: [],
    unread: {},
    roomUnread: 0
};

export function isOnline(userId) {
    return state.online.some((user) => user.userId === userId);
}

export function getContact(userId) {
    return state.contacts.find((user) => user._id === userId);
}

// False in a background tab, and on phones while the list is showing
export function isChatVisible() {
    if (document.visibilityState !== 'visible') return false;

    return !window.matchMedia('(max-width: 767px)').matches ||
        document.getElementById('app').classList.contains('is-chat-open');
}
