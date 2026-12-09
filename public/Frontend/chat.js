import { socket } from './socket.js';
import { initializeMessages } from './messages.js';
import { initializeUsers } from './users.js';


function initializeChat() {

    // Display authenticated user's information
    const welcomeUser = document.getElementById('welcome-user');
    const signoutBtn = document.getElementById('signout-btn');

    signoutBtn.addEventListener('click', async () => {

    signoutBtn.disabled = true;

    try {

        const response = await fetch('/user/signout', {
            method: 'POST'
        });

        if (!response.ok) {
            throw new Error('Signout failed');
        }

        // Disconnect Socket.IO
        socket.disconnect();

        // Clear old session data
        sessionStorage.clear();

        // Redirect to signin
        window.location.replace('/signin.html');

    } catch (error) {

        console.error('Signout error:', error);

        signoutBtn.disabled = false;
        alert('Unable to sign out. Please try again.');

    }
});

    socket.on('current user', (user) => {
        welcomeUser.textContent = `Welcome, ${user.fullName}!`;
    });

    // Initialize message and user functionality
    initializeMessages();
    initializeUsers();
}

initializeChat();