const Message = require('../models/message');

function handlePublicChat(io, socket) {

    // Fetch previous messages when user joins
    async function sendChatHistory() {
        try {
            const history = await Message.find()
                .sort({ createdAt: -1 })
                .limit(50)
                .lean();

            socket.emit('chat history', history.reverse());

        } catch (error) {
            console.error('Error fetching chat history:', error);
        }
    }

    // Receive and save public messages
    socket.on('chat message', async (msg) => {

        if (typeof msg !== 'string') return;

        msg = msg.trim();

        if (!msg || msg.length > 1000 || !socket.user) return;

        try {
            const newMessage = await Message.create({
    userId: socket.userId,
    fullName: socket.user.fullName,
    username: socket.user.username,
    message: msg
});

            io.emit('chat message', newMessage);

        } catch (error) {
            console.error('Error saving message:', error);
        }
    });

    return sendChatHistory;
}

module.exports = handlePublicChat;