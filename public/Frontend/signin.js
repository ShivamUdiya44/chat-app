const signinForm = document.getElementById('signin-form');

const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');

const signinMessage = document.getElementById('signin-message');


signinForm.addEventListener('submit', async (event) => {

    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    try {

    const response = await fetch('/user/signin', {
        method: 'POST',

        headers: {
            'Content-Type': 'application/json'
        },

        body: JSON.stringify({
            email,
            password
        })
    });

    const result = await response.json();
    if (response.ok) {

    signinMessage.textContent = result.message;
    signinMessage.className = 'text-success mb-3';

    window.location.href = '/chat.html';

} else {

    signinMessage.textContent = result.message;
    signinMessage.className = 'text-danger mb-3';

}

} catch (error) {
    
    signinMessage.textContent = 'Unable to connect to the server. Please try again.';
signinMessage.className = 'text-danger mb-3';

}

});