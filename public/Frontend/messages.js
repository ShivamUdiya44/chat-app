
import { socket } from './socket.js';
import { selectedReceiverId } from './users.js';

const messages = document.getElementById('messages');
const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');
const privateMessageForm = document.getElementById('private-message-form');
const privateMessageInput = document.getElementById('private-message-input');


// Display an individual message
export function displayMessage(data) {
    const messageElement = document.createElement('div');

    const sender = document.createElement('strong');
sender.textContent = data.fullName;

const username = document.createElement('small');
username.textContent = ` @${data.username}`;
username.classList.add('text-secondary', 'ms-2');

    const content = document.createElement('p');
    content.textContent = data.message;

    const time = document.createElement('small');

    time.textContent = new Date(data.createdAt)
        .toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        });

    time.classList.add('text-secondary');

    messageElement.appendChild(sender);
    messageElement.appendChild(username);
    messageElement.appendChild(content);
    messageElement.appendChild(time);
    
    messageElement.classList.add('mb-3');


    messages.appendChild(messageElement);
    messages.scrollTop = messages.scrollHeight;
}

// Display an individual media message
export function displayMediaMessage(data) {

    const messageElement = document.createElement('div');

    const sender = document.createElement('strong');
    sender.textContent = data.senderName;

    const time = document.createElement('small');
    time.textContent = new Date(data.createdAt)
        .toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        });

    time.classList.add('text-secondary', 'd-block');

    messageElement.appendChild(sender);

    // Display image or video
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

    messageElement.appendChild(time);
    messageElement.classList.add('mb-3');

    messages.appendChild(messageElement);
    messages.scrollTop = messages.scrollHeight;
}
// Display incoming messages
export function initializeMessages() {

    // Sending messages
    messageForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const message = messageInput.value.trim();

        if (!message) return;

        socket.emit('chat message', message);

        messageInput.value = '';
    });

    // Sending private messages
privateMessageForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const message = privateMessageInput.value.trim();

    if (!message || !selectedReceiverId) return;

    socket.emit('private message', {
        receiverId: selectedReceiverId,
        message: message
    });

    privateMessageInput.value = '';
});

    // Receiving new messages
    socket.on('chat message', (data) => {
        displayMessage(data);
    });

    // Receiving previous messages
    socket.on('chat history', (history) => {
        history.forEach((data) => {
            displayMessage(data);
        });
    });

    
}
