const cloudinary = require('../cloudinary');
const { Readable } = require('stream');

function uploadToCloudinary(fileBuffer) {

    return new Promise((resolve, reject) => {

        const uploadStream = cloudinary.uploader.upload_stream(
            {
                resource_type: 'auto',
                folder: 'chat-app'
            },
            (error, result) => {

                if (error) {
                    return reject(error);
                }

                resolve(result);
            }
        );

        Readable.from(fileBuffer).pipe(uploadStream);
    });
}

module.exports = uploadToCloudinary;