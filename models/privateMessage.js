const mongoose = require('mongoose');

const privateMessageSchema = new mongoose.Schema({
    senderId: {
        type: String,
        required: true
    },

    receiverId: {
        type: String,
        required: true
    },

    senderName: {
        type: String,
        required: true
    },

    message: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
    },
    read: {
        type: Boolean,
        default: false
    },
    
}, {
    timestamps: true
});

const PrivateMessage = mongoose.model(
    'PrivateMessage',
    privateMessageSchema
);

module.exports = PrivateMessage;