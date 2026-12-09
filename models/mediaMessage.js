const mongoose = require('mongoose');

const mediaMessageSchema = new mongoose.Schema({

    senderId: {
        type: String,
        required: true
    },

    receiverId: {
        type: String,
        default: null
    },

    senderName: {
        type: String,
        required: true
    },

    mediaUrl: {
        type: String,
        required: true
    },

    publicId: {
        type: String,
        required: true
    },

    resourceType: {
        type: String,
        enum: ['image', 'video'],
        required: true
    },

    format: {
        type: String,
        required: true
    },

    size: {
        type: Number,
        required: true
    },

    read: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true
});

const MediaMessage = mongoose.model(
    'MediaMessage',
    mediaMessageSchema
);

module.exports = MediaMessage;