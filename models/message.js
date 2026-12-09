const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({

    userId: {
        type: String,
        required: true
    },

    fullName: {
        type: String,
        required: true,
        trim: true
    },

    username: {
        type: String,
        required: true,
        trim: true
    },

    message: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
    }

}, { timestamps: true });

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;