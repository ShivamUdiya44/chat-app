const express = require('express');

const router = express.Router();

const {
    handleUserSignup,
    handleUserSignin,
    handleUserSignout,
    handleUserSearch,
    handleSendContactRequest,
    handleGetContactRequests,
    handleRespondToContactRequest,
    handleGetContacts,
} = require('../controllers/user');

const authenticateUser = require('../middlewares/authentication');


// Signup route
router.post('/signup', handleUserSignup);

// Signin route
router.post('/signin', handleUserSignin);

//Signout route
router.post('/signout', handleUserSignout);

// Search users (Protected)
router.get('/search', authenticateUser(), handleUserSearch);

// Contact Request (Protected)
router.post('/contact-request',authenticateUser(),handleSendContactRequest);
router.get('/contact-requests',authenticateUser(),handleGetContactRequests);
router.post('/respond-contact-request',authenticateUser(),handleRespondToContactRequest);
router.get('/contacts', authenticateUser(), handleGetContacts);

module.exports = router;