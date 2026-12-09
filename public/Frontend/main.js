


// Identify the current page
const joinForm = document.getElementById('join-form');

// Join page
if (joinForm) {

    joinForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const username = document.getElementById('username').value.trim();

        if (!username) {
            alert('Please enter your name');
            return;
        }

        sessionStorage.setItem('username', username);

        window.location.href = '/chat.html';
    });

}
