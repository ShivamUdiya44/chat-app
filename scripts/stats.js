// Prints usage statistics from the database. Read-only.
// Run with: npm run stats
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');

// Do not create collections or indexes while reading
mongoose.set('autoCreate', false);
mongoose.set('autoIndex', false);

const User = require('../models/user');
const Message = require('../models/message');
const PrivateMessage = require('../models/privateMessage');
const MediaMessage = require('../models/mediaMessage');
const ContactRequest = require('../models/contactRequest');

// Users who sent at least one message in the last given number of days
async function countActiveUsers(days) {
    const since = { createdAt: { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) } };

    const senders = await Promise.all([
        Message.distinct('userId', since),
        PrivateMessage.distinct('senderId', since),
        MediaMessage.distinct('senderId', since)
    ]);

    return new Set(senders.flat().map(String)).size;
}

async function printStats() {
    await mongoose.connect(process.env.MONGO_URL);

    const [
        users, active7, active30, publicMessages, privateMessages, media, contacts, pending
    ] = await Promise.all([
        User.countDocuments(),
        countActiveUsers(7),
        countActiveUsers(30),
        Message.countDocuments(),
        PrivateMessage.countDocuments(),
        MediaMessage.countDocuments(),
        ContactRequest.countDocuments({ status: 'accepted' }),
        ContactRequest.countDocuments({ status: 'pending' })
    ]);

    console.table({
        'Registered users': users,
        'Active users, last 7 days (sent a message)': active7,
        'Active users, last 30 days (sent a message)': active30,
        'Messages exchanged, total': publicMessages + privateMessages + media,
        'Public room messages': publicMessages,
        'Private text messages': privateMessages,
        'Photos and videos shared': media,
        'Accepted contacts': contacts,
        'Pending contact requests': pending
    });
}

printStats()
    .catch((error) => {
        console.error('Could not read statistics:', error.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
