// Create an element with a class and text
export function el(tag, className = '', text = '') {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text) element.textContent = text;

    return element;
}

// Initials on a colour that stays the same for each user
export function createAvatar(name, id, { online = false, small = false } = {}) {
    const words = (name || '?').trim().split(/\s+/);
    const first = [...words[0]][0] || '?';
    const last = words.length > 1 ? [...words[words.length - 1]][0] : '';

    let hue = 0;
    for (const char of String(id)) {
        hue = (hue * 31 + char.charCodeAt(0)) % 360;
    }

    const avatar = el('span', 'avatar', (first + last).toUpperCase());
    avatar.style.setProperty('--hue', hue);
    avatar.setAttribute('aria-hidden', 'true');
    avatar.classList.toggle('is-online', online);
    avatar.classList.toggle('is-small', small);

    return avatar;
}

export function createRoomAvatar() {
    const avatar = el('span', 'avatar is-room');
    avatar.setAttribute('aria-hidden', 'true');
    avatar.append(el('i', 'bi bi-people-fill'));
    return avatar;
}

export function showToast(message) {
    const toast = el('div', 'toast', message);
    document.getElementById('toasts').append(toast);
    setTimeout(() => toast.remove(), 4000);
}

export function formatTime(date) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDay(date) {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';

    return date.toLocaleDateString([], {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric'
    });
}
