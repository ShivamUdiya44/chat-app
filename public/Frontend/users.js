
import { socket } from './socket.js';

const onlineUsers = document.getElementById('online-users');
const searchInput = document.getElementById('user-search-input');
const searchResults = document.getElementById('search-results');
const contactRequests = document.getElementById('contact-requests');
const messages = document.getElementById('messages');

const privateTabItem = document.getElementById('private-tab-item');
const privateTabButton = document.getElementById('private-tab-button');

const privateChatHeader = document.getElementById('private-chat-header');
const privateMessages = document.getElementById('private-messages');

const privateMessageInput = document.getElementById('private-message-input');
const privateSendBtn = document.getElementById('private-send-btn');

const mediaInput = document.getElementById('media-input');
const mediaUploadBtn = document.getElementById('media-upload-btn');

const uploadProgressContainer = document.getElementById('upload-progress-container');
const uploadProgressBar = document.getElementById('upload-progress-bar');
const uploadPercentage = document.getElementById('upload-percentage');
const uploadStatus = document.getElementById('upload-status');

// Search registered users
async function searchUsers(query) {
    try {
        const response = await fetch(
            `/user/search?username=${encodeURIComponent(query)}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Search failed');
        }

        searchResults.innerHTML = '';

        if (data.users.length === 0) {
            searchResults.textContent = 'No users found';
            return;
        }

        data.users.forEach(user => {
            const li = document.createElement('li');
            li.className = 'list-group-item d-flex justify-content-between align-items-center';

            const userInfo = document.createElement('div');

            const name = document.createElement('div');
            name.textContent = user.fullName;

            const username = document.createElement('small');
            username.className = 'text-muted';
            username.textContent = `@${user.username}`;

            userInfo.append(name, username);

            const sendBtn = document.createElement('button');
            sendBtn.className = 'btn btn-sm btn-primary';
            sendBtn.textContent = 'Add';

            sendBtn.addEventListener('click', () => {
                sendContactRequest(user._id, sendBtn);
            });

            li.append(userInfo, sendBtn);
            searchResults.appendChild(li);
        });

    } catch (error) {
        console.error('User search error:', error);
    }
}

searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim();

    if (!query) {
        searchResults.innerHTML = '';
        return;
    }

    searchUsers(query);
});


// Send a contact request
async function sendContactRequest(receiverId, button) {
    try {
        button.disabled = true;
        button.textContent = 'Sending...';

        const response = await fetch('/user/contact-request', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ receiverId })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Request failed');
        }

        button.textContent = 'Request Sent';
        button.classList.remove('btn-primary');
        button.classList.add('btn-success');

    } catch (error) {
        console.error('Contact request error:', error);

        button.disabled = false;
        button.textContent = 'Add';

        alert(error.message);
    }
}

// Accept or reject a contact request
async function respondToContactRequest(requestId, action) {
    try {
        const response = await fetch('/user/respond-contact-request', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                requestId,
                action
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to respond to request');
        }

        await Promise.all([
    loadContactRequests(),
    loadContacts()
]);

// Refresh online users to update their chat permissions
displayOnlineUsers(onlineUserList);

    } catch (error) {
        console.error('Respond to contact request error:', error);
        alert(error.message);
    }
}

// Load incoming contact requests
async function loadContactRequests() {
    try {
        const response = await fetch('/user/contact-requests');

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to load requests');
        }

        contactRequests.innerHTML = '';

        if (data.requests.length === 0) {
            contactRequests.textContent = 'No pending requests';
            return;
        }

        data.requests.forEach(request => {
            const li = document.createElement('li');
            li.className = 'list-group-item';

            const name = document.createElement('div');
            name.textContent = request.senderId.fullName;

            const username = document.createElement('small');
            username.className = 'text-muted';
            username.textContent = `@${request.senderId.username}`;

            // Create Accept button
            const acceptBtn = document.createElement('button');
            acceptBtn.textContent = 'Accept';
            acceptBtn.className = 'btn btn-sm btn-success me-2';

            // Create Reject button
            const rejectBtn = document.createElement('button');
            rejectBtn.textContent = 'Reject';
            rejectBtn.className = 'btn btn-sm btn-danger';

            acceptBtn.addEventListener('click', () => {
    respondToContactRequest(request._id, 'accepted');
});

rejectBtn.addEventListener('click', () => {
    respondToContactRequest(request._id, 'rejected');
});

            const buttons = document.createElement('div');
buttons.className = 'mt-2';

buttons.append(acceptBtn, rejectBtn);

li.append(name, username, buttons);
contactRequests.appendChild(li);
        });

    } catch (error) {
        console.error('Load contact requests error:', error);
    }
}

// Load accepted contact IDs (background only)
async function loadContacts() {
    try {
        const response = await fetch('/user/contacts');
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to load contacts');
        }

        contactIds = data.contacts.map(user => user._id);

    } catch (error) {
        console.error('Load contact IDs error:', error);
    }
}

// Currently selected receiver
export let selectedReceiverId = null;
export let currentUserId = null;
// Store unread message counts for each user
let unreadCounts = {};
let onlineUserList = [];

let contactIds = [];


// Display join/leave notifications
export async function showNotification(message) {
    const notification = document.createElement('div');

    notification.textContent = message;

    notification.classList.add(
        'text-center',
        'text-secondary',
        'small',
        'my-2'
    );

    messages.appendChild(notification);
    messages.scrollTop = messages.scrollHeight;
}


// Display online users
function displayOnlineUsers(userList) {

    onlineUsers.innerHTML = '';

    userList.forEach((user) => {

        const userElement = document.createElement('li');

        userElement.classList.add(
            'list-group-item',
            'd-flex',
            'align-items-center',
            'gap-2'
        );

        // Green online indicator
        const statusDot = document.createElement('span');

        statusDot.classList.add(
            'rounded-circle',
            'bg-success',
            'flex-shrink-0'
        );

        statusDot.style.width = '9px';
        statusDot.style.height = '9px';

        // Username button
        const usernameBtn = document.createElement('button');

        usernameBtn.type = 'button';
        usernameBtn.classList.add(
            'btn',
            'btn-link',
            'text-decoration-none',
            'text-dark',
            'p-0',
            'text-start'
        );

        usernameBtn.textContent = user.fullName;

        const username = document.createElement('small');
        username.textContent = `@${user.username}`;
        username.classList.add('text-secondary', 'ms-2');

        usernameBtn.appendChild(username);


        let addBtn = null;

        // Identify the current user
if (user.userId === currentUserId) {

    usernameBtn.textContent += ' (You)';
    usernameBtn.disabled = true;

} else if (!contactIds.some(id => String(id) === String(user.userId))) {

    // Add contact button for non-contacts
    addBtn = document.createElement('button');

    addBtn.type = 'button';
    addBtn.className = 'btn btn-sm btn-primary ms-auto';
    addBtn.textContent = 'Add';

    addBtn.addEventListener('click', () => {
        sendContactRequest(user.userId, addBtn);
    });

} else {

    // Accepted contacts can open private chat
    usernameBtn.addEventListener('click', () => {

        selectedReceiverId = user.userId;

        privateChatHeader.textContent =
            `Private Chat with ${user.fullName}`;

        privateMessages.innerHTML = '';
        socket.emit('load private history', selectedReceiverId);

        privateMessageInput.disabled = false;
        privateSendBtn.disabled = false;
        mediaUploadBtn.disabled = false;

        privateTabItem.classList.remove('d-none');

        const privateTab =
            bootstrap.Tab.getOrCreateInstance(privateTabButton);

        privateTab.show();

    });
}

        userElement.appendChild(statusDot);
userElement.appendChild(usernameBtn);

if (addBtn) {
    userElement.appendChild(addBtn);
}

        // Display unread message badge
        const unreadCount = unreadCounts[user.userId] || 0;

        if (unreadCount > 0) {
            const unreadBadge = document.createElement('span');

            unreadBadge.classList.add(
                'badge',
                'bg-danger',
                'rounded-pill',
                'ms-auto'
            );

            unreadBadge.textContent = unreadCount;

            userElement.appendChild(unreadBadge);
        }

        onlineUsers.appendChild(userElement);
    });
}


function displayPrivateMessage(data) {
    const messageElement = document.createElement('div');
    messageElement.classList.add('mb-3');

    const senderElement = document.createElement('div');
    senderElement.classList.add('fw-bold', 'small');

    senderElement.textContent =
        data.senderId === currentUserId ? 'You' : data.senderName;

    const contentElement = document.createElement('div');
    contentElement.textContent = data.message;

    const timeElement = document.createElement('div');
    timeElement.classList.add('text-muted', 'small');

    timeElement.textContent = new Date(data.createdAt)
        .toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        });

    messageElement.append(
        senderElement,
        contentElement,
        timeElement
    );

    privateMessages.appendChild(messageElement);
}


// Display private media messages
function displayPrivateMediaMessage(data) {

    const messageElement = document.createElement('div');
    messageElement.classList.add('mb-3');

    const senderElement = document.createElement('div');
    senderElement.classList.add('fw-bold', 'small');

    senderElement.textContent =
        data.senderId === currentUserId ? 'You' : data.senderName;

    messageElement.appendChild(senderElement);

    if (data.resourceType === 'image') {

        const image = document.createElement('img');

        image.src = data.mediaUrl;
        image.alt = 'Shared image';
        image.classList.add('img-fluid', 'rounded', 'mt-2');

        image.style.maxWidth = '250px';

        messageElement.appendChild(image);

    } else if (data.resourceType === 'video') {

        const video = document.createElement('video');

        video.src = data.mediaUrl;
        video.controls = true;
        video.classList.add('img-fluid', 'rounded', 'mt-2');

        video.style.maxWidth = '300px';

        messageElement.appendChild(video);
    }

    const timeElement = document.createElement('div');
    timeElement.classList.add('text-muted', 'small');

    timeElement.textContent = new Date(data.createdAt)
        .toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        });

    messageElement.appendChild(timeElement);

    privateMessages.appendChild(messageElement);
}

// Initialize online users and notifications
export async function initializeUsers() {

    // Open file picker when attachment button is clicked
    mediaUploadBtn.addEventListener('click', () => {
        mediaInput.click();
    });

    // Handle selected media file
    // Handle selected media file
    mediaInput.addEventListener('change', async () => {
        const file = mediaInput.files[0];

        if (!file) return;

        const formData = new FormData();
        formData.append('media', file);
        try {
            uploadProgressContainer.classList.remove('d-none');

            // Reset progress bar
            uploadProgressBar.style.width = '0%';
            uploadProgressBar.setAttribute('aria-valuenow', 0);
            uploadProgressBar.classList.remove('bg-danger', 'bg-success');

            // Reset percentage and status
            uploadPercentage.textContent = '0%';
            uploadStatus.textContent = 'Uploading...';
            const xhr = new XMLHttpRequest();

            xhr.open('POST', '/media/upload');

            // Track upload progress
            xhr.upload.addEventListener('progress', (event) => {
                uploadProgressBar.classList.add('progress-bar-animated');
                if (event.lengthComputable) {
                    const percentage = Math.round(
                        (event.loaded / event.total) * 100
                    );

                    uploadProgressBar.style.width = `${percentage}%`;
                    uploadProgressBar.setAttribute('aria-valuenow', percentage);
                    uploadPercentage.textContent = `${percentage}%`;
                }
            });

            // Handle successful response
            xhr.addEventListener('load', () => {
                const result = JSON.parse(xhr.responseText);

                if (xhr.status < 200 || xhr.status >= 300) {
                    uploadStatus.textContent = result.message || 'Upload failed';
                    uploadProgressBar.classList.add('bg-danger');
                    return;
                }

                uploadProgressBar.style.width = '100%';
                uploadPercentage.textContent = '100%';
                uploadStatus.textContent = 'Upload complete';

                socket.emit('private media message', {
                    receiverId: selectedReceiverId,
                    media: result.media
                });

                mediaInput.value = '';
                uploadProgressBar.classList.remove('progress-bar-animated');
                uploadProgressBar.classList.add('bg-success');
            });

            // Handle upload errors
            xhr.addEventListener('error', () => {
                uploadStatus.textContent = 'Upload failed';
                uploadProgressBar.classList.add('bg-danger');
            });

            xhr.send(formData);

        } catch (error) {
            console.error('Upload error:', error);
            uploadStatus.textContent = 'Something went wrong';
        }
    });

    // Keep private tab hidden initially
    privateTabItem.classList.add('d-none');

    socket.on('current user', (user) => {
        currentUserId = user.userId;
    });

    socket.on('update users', (userList) => {
    onlineUserList = userList;
    displayOnlineUsers(onlineUserList);
});

socket.on('new contact request', async () => {
    await loadContactRequests();
    showNotification('You received a new contact request.');
});

socket.on('contact request accepted', async () => {

    await loadContacts();

    displayOnlineUsers(onlineUserList);

    showNotification('Your contact request was accepted!');

});

    // Receive new private messages
    socket.on('private message', (data) => {

        const isCurrentConversation =
            (data.senderId === currentUserId &&
                data.receiverId === selectedReceiverId) ||

            (data.senderId === selectedReceiverId &&
                data.receiverId === currentUserId);

        if (!isCurrentConversation) return;

        displayPrivateMessage(data);

        // Mark incoming messages as read if this conversation is open
        if (data.receiverId === currentUserId) {
            socket.emit('mark messages read', data.senderId);
        }

        privateMessages.scrollTop = privateMessages.scrollHeight;
    });

    // Receive new private media messages
    socket.on('private media message', (data) => {

        const isCurrentConversation =
            (data.senderId === currentUserId &&
                data.receiverId === selectedReceiverId) ||

            (data.senderId === selectedReceiverId &&
                data.receiverId === currentUserId);

        if (!isCurrentConversation) return;

        displayPrivateMediaMessage(data);

        // Mark incoming media as read
        if (data.receiverId === currentUserId) {
            socket.emit('mark messages read', data.senderId);
        }

        privateMessages.scrollTop = privateMessages.scrollHeight;
    });

    socket.on('private message error', (error) => {
        console.log('Private message error:', error);
    });

    socket.on('private chat history', (history) => {
        privateMessages.innerHTML = '';

        history.forEach((message) => {

            if (message.mediaUrl) {
                displayPrivateMediaMessage(message);
            } else {
                displayPrivateMessage(message);
            }

        });

        privateMessages.scrollTop = privateMessages.scrollHeight;
    });

    socket.on('unread counts', (counts) => {
        unreadCounts = counts;
        displayOnlineUsers(onlineUserList);
    });

    // Load incoming contact requests when chat initializes
    await Promise.all([
    loadContactRequests(),
    loadContacts()
]);


}
