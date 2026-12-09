const PrivateMessage = require('../models/privateMessage');
const MediaMessage = require('../models/mediaMessage');
const ContactRequest = require('../models/contactRequest');

// Check whether two users are accepted contacts
async function areContacts(userId1, userId2) {
    const contact = await ContactRequest.findOne({
        status: 'accepted',
        $or: [
            { senderId: userId1, receiverId: userId2 },
            { senderId: userId2, receiverId: userId1 }
        ]
    });

    return !!contact;
}

function handlePrivateChat(io, socket, users) {

    // Send unread message counts to the current user
async function sendUnreadCounts(
    targetUserId = socket.userId,
    targetSocketIds = [socket.id]
)
     {
    try {
        const unreadCounts = await PrivateMessage.aggregate([
    {
        $match: {
            receiverId: targetUserId,
            $or: [
                { read: false },
                { read: { $exists: false } }
            ]
        }
    },
    {
        $group: {
            _id: '$senderId',
            count: { $sum: 1 }
        }
    }
]);

const unreadMediaCounts = await MediaMessage.aggregate([
    {
        $match: {
            receiverId: targetUserId,
            $or: [
                { read: false },
                { read: { $exists: false } }
            ]
        }
    },
    {
        $group: {
            _id: '$senderId',
            count: { $sum: 1 }
        }
    }
]);

// Combine unread text and media counts
unreadMediaCounts.forEach((item) => {
    const senderId = item._id;

    const existingCount = unreadCounts.find(
        (message) => message._id === senderId
    );

    if (existingCount) {
        existingCount.count += item.count;
    } else {
        unreadCounts.push(item);
    }
});

        const counts = {};

        unreadCounts.forEach((item) => {
            counts[item._id] = item.count;
        });

        targetSocketIds.forEach((socketId) => {
    io.to(socketId).emit('unread counts', counts);
});

    } catch (error) {
        console.error('Error fetching unread counts:', error);
    }
}

sendUnreadCounts();

    // Load private conversation history
    socket.on('load private history', async (receiverId) => {

        if (typeof receiverId !== 'string') return;
        if (!socket.userId) return;

        // Verify receiver is online
        if (!users.isUserOnline(receiverId)) {
            socket.emit('private history error', 'User is offline');
            return;
        }

        // Prevent messaging yourself
        if (receiverId === socket.userId) return;

        try {

            // Verify that both users are accepted contacts
if (!(await areContacts(socket.userId, receiverId))) {
    socket.emit(
        'private history error',
        'You can only chat with accepted contacts.'
    );
    return;
}

            // Mark received messages from this user as read
await PrivateMessage.updateMany(
    {
        senderId: receiverId,
        receiverId: socket.userId,
        $or: [
            { read: false },
            { read: { $exists: false } }
        ]
    },
    {
        $set: { read: true }
    }
);

await MediaMessage.updateMany(
    {
        senderId: receiverId,
        receiverId: socket.userId,
        $or: [
            { read: false },
            { read: { $exists: false } }
        ]
    },
    {
        $set: { read: true }
    }
);

// Refresh unread counts across all of the user's active sockets
await sendUnreadCounts(
    socket.userId,
    users.getSocketIds(socket.userId)
);

            const conversationFilter = {
    $or: [
        {
            senderId: socket.userId,
            receiverId: receiverId
        },
        {
            senderId: receiverId,
            receiverId: socket.userId
        }
    ]
};

const [textHistory, mediaHistory] = await Promise.all([
    PrivateMessage.find(conversationFilter)
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),

    MediaMessage.find(conversationFilter)
        .sort({ createdAt: -1 })
        .limit(50)
        .lean()
]);

// Combine both types of messages
const history = [...textHistory, ...mediaHistory]
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(-50);

socket.emit('private chat history', history);

        } catch (error) {

            console.error('Error fetching private history:', error);

            socket.emit(
                'private history error',
                'Could not load conversation history.'
            );
        }
    });


    // Mark messages as read
socket.on('mark messages read', async (senderId) => {

    if (typeof senderId !== 'string') return;
    if (!socket.userId) return;

    try {

        // Only accepted contacts can mark each other's messages as read
if (!(await areContacts(socket.userId, senderId))) {
    return;
}

        await PrivateMessage.updateMany(
            {
                senderId: senderId,
                receiverId: socket.userId,
                $or: [
                    { read: false },
                    { read: { $exists: false } }
                ]
            },
            {
                $set: { read: true }
            }
        );

        // Refresh unread counts across all active sockets
        await sendUnreadCounts(
            socket.userId,
            users.getSocketIds(socket.userId)
        );

    } catch (error) {
        console.error('Error marking messages as read:', error);
    }
});


    // Send private message
    socket.on('private message', async (data) => {

        if (!data || typeof data !== 'object') return;

        const { receiverId, message } = data;

        if (typeof receiverId !== 'string') return;
        if (typeof message !== 'string') return;

        const trimmedMessage = message.trim();

        if (!trimmedMessage || trimmedMessage.length > 1000) return;
        if (!socket.userId) return;

        // Verify receiver is online
        if (!users.isUserOnline(receiverId)) {
            socket.emit('private message error', 'User is offline');
            return;
        }

        if (receiverId === socket.userId) return;

        try {

            // Verify that the receiver is an accepted contact
if (!(await areContacts(socket.userId, receiverId))) {
    socket.emit(
        'private message error',
        'You can only message accepted contacts.'
    );
    return;
}

            // Save message using permanent user IDs
            const newMessage = await PrivateMessage.create({
                senderId: socket.userId,
                receiverId: receiverId,
                senderName: socket.user.fullName,
                message: trimmedMessage
            });

            // Deliver to all active sockets of the receiver
            const receiverSockets = users.getSocketIds(receiverId);

            receiverSockets.forEach((socketId) => {
                io.to(socketId).emit('private message', newMessage);
            });

            // Display message for sender
            socket.emit('private message', newMessage);

            // Update unread counts for the receiver
await sendUnreadCounts(receiverId, receiverSockets);

        } catch (error) {

            console.error('Error saving private message:', error);

            socket.emit(
                'private message error',
                'Message could not be sent. Please try again.'
            );
        }
    });

    // Send private media message
socket.on('private media message', async (data) => {

    if (!data || typeof data !== 'object') return;

    const { receiverId, media } = data;

    if (typeof receiverId !== 'string') return;
    if (!media || typeof media !== 'object') return;

    if (!socket.userId) return;

    // Verify receiver is online
    if (!users.isUserOnline(receiverId)) {
        socket.emit('private message error', 'User is offline');
        return;
    }

    if (receiverId === socket.userId) return;

    try {

        // Verify that the receiver is an accepted contact
if (!(await areContacts(socket.userId, receiverId))) {
    socket.emit(
        'private message error',
        'You can only send media to accepted contacts.'
    );
    return;
}

        // Save media message in MongoDB
        const newMessage = await MediaMessage.create({

            senderId: socket.userId,
            receiverId: receiverId,
            senderName: socket.user.fullName,

            mediaUrl: media.url,
            publicId: media.publicId,
            resourceType: media.resourceType,
            format: media.format,
            size: media.size

        });

        // Deliver to all receiver sockets
        const receiverSockets = users.getSocketIds(receiverId);

        receiverSockets.forEach((socketId) => {
            io.to(socketId).emit('private media message', newMessage);
        });

        // Display media for sender
        socket.emit('private media message', newMessage);

        // Update unread counts
        await sendUnreadCounts(receiverId, receiverSockets);

    } catch (error) {

        console.error('Error saving private media message:', error);

        socket.emit(
            'private message error',
            'Media could not be sent. Please try again.'
        );
    }
});
}



module.exports = handlePrivateChat;