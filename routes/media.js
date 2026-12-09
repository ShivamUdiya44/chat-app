const express = require('express');

const router = express.Router();

// Middleware
const authenticateUser = require('../middlewares/authentication');
const upload = require('../middlewares/upload');

// Controller
const {
    handleMediaUpload
} = require('../controllers/media');

// Upload media
router.post(
    '/upload',
    authenticateUser(),
    upload.single('media'),
    handleMediaUpload
);

module.exports = router;