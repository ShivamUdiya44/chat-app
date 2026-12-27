import { enablePasswordToggles } from './password.js';

const signupForm = document.getElementById('signup-form');
const signupMessage = document.getElementById('signup-message');

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const fullName = document.getElementById('fullName').value.trim();
    const username = document.getElementById('username').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Check password length
    if (password.length < 8) {
        signupMessage.textContent = 'Password must be at least 8 characters long.';
        signupMessage.className = 'form-message is-error';
        return;
    }

    // Check whether passwords match
    if (password !== confirmPassword) {
        signupMessage.textContent = 'Passwords do not match.';
        signupMessage.className = 'form-message is-error';
        return;
    }

    try {
        const response = await fetch('/user/signup', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
    fullName,
    username,
    email,
    password,
    confirmPassword
})
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Signup failed.');
        }

        signupMessage.textContent = data.message;
        signupMessage.className = 'form-message is-success';

        signupForm.reset();

        setTimeout(() => {
            window.location.href = './signin.html';
        }, 1500);

    } catch (error) {
        signupMessage.textContent = error.message;
        signupMessage.className = 'form-message is-error';
    }
});

enablePasswordToggles();
