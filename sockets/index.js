const users = require('./users');

const {
    addUser,
    removeUser,
    getUser,
    broadcastUsers
} = users;
const handlePublicChat = require('./publicChat');
const handlePrivateChat = require('./privateChat');
const User = require('../models/user');

const jwt = require('jsonwebtoken');
const cookie = require('cookie');

function initializeSocket(io) {

    io.use(async (socket, next) => {
    try {
        // Read cookies from handshake headers
        const cookies = cookie.parse(
            socket.handshake.headers.cookie || ''
        );

        const token = cookies.token;

        if (!token) {
            return next(new Error('Authentication required'));
        }

        // Verify JWT
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Attach permanent user ID to socket
        const user = await User.findById(decoded.userId)
    .select('_id fullName username email');

if (!user) {
    return next(new Error('User not found'));
}

socket.userId = user._id.toString();
socket.user = user;

next();

    } catch (error) {
        next(new Error('Authentication failed'));
    }
});

    io.on('connection', (socket) => {

        socket.emit('current user', {
    userId: socket.userId,
    fullName: socket.user.fullName,
    username: socket.user.username
});

        

        const sendChatHistory = handlePublicChat(io, socket);
        handlePrivateChat(io, socket, users);

        // Register authenticated user
socket.username = socket.user.username;

addUser(socket.id, socket.user);

broadcastUsers(io);

io.emit('user joined', socket.user.fullName);

sendChatHistory();

        // Handle disconnection
        socket.on('disconnect', () => {

    const user = getUser(socket.id);

    removeUser(socket.id);

    broadcastUsers(io);

    if (user) {
        io.emit('user left', user.fullName);
    }
});

    });
}

module.exports = initializeSocket;