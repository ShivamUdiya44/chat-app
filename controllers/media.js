const uploadToCloudinary = require('../utils/uploadToCloudinary');

async function handleMediaUpload(req, res) {

    try {

        // Check whether a file was received
        if (!req.file) {
            return res.status(400).json({
                message: 'Please select a file'
            });
        }

        // Upload file to Cloudinary
        const uploadStartTime = Date.now();

const result = await uploadToCloudinary(req.file.buffer);

const uploadEndTime = Date.now();

        // Send upload details to frontend
        return res.status(200).json({
            message: 'Media uploaded successfully',

            media: {
                url: result.secure_url,
                publicId: result.public_id,
                resourceType: result.resource_type,
                format: result.format,
                size: result.bytes
            }
        });

    } catch (error) {

        console.error('Media upload error:', error);

        return res.status(500).json({
            message: 'Media upload failed'
        });
    }
}

module.exports = {
    handleMediaUpload
};