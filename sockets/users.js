const users = new Map();

function addUser(socketId, user) {
    users.set(socketId, {
        userId: user._id.toString(),
        fullName: user.fullName,
        username: user.username
    });
}

function removeUser(socketId) {
    users.delete(socketId);
}

function getUser(socketId) {
    return users.get(socketId);
}

function getAllUsers() {
    const uniqueUsers = new Map();

    for (const [socketId, user] of users) {
        if (!uniqueUsers.has(user.userId)) {
            uniqueUsers.set(user.userId, {
                userId: user.userId,
                socketId,
                fullName: user.fullName,
                username: user.username
            });
        }
    }

    return Array.from(uniqueUsers.values());
}

function isUserOnline(userId) {
    return Array.from(users.values())
        .some(user => user.userId === userId);
}

function getSocketIds(userId) {
    return Array.from(users.entries())
        .filter(([socketId, user]) => user.userId === userId)
        .map(([socketId]) => socketId);
}

function broadcastUsers(io) {
    io.emit('update users', getAllUsers());
}

module.exports = {
    addUser,
    removeUser,
    getUser,
    getAllUsers,
    isUserOnline,
    getSocketIds,
    broadcastUsers
};