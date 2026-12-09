const multer = require('multer');

// Store uploaded files in memory
const storage = multer.memoryStorage();

// Allow only images and videos
function fileFilter(req, file, callback) {

    if (
        file.mimetype.startsWith('image/') ||
        file.mimetype.startsWith('video/')
    ) {
        callback(null, true);
    } else {
        callback(new Error('Only images and videos are allowed!'), false);
    }
}

// Configure multer
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 50 * 1024 * 1024
    },
    fileFilter: fileFilter
});

module.exports = upload;