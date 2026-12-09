require('dotenv').config();
const cookieParser = require('cookie-parser');

const express = require('express');
const { createServer } = require('node:http');
const path = require('path');
const { Server } = require('socket.io');
const { connectMongoDB } = require('./connections');
const initializeSocket = require('./sockets');

// Routes
const userRouter = require('./routes/user');
const mediaRouter = require('./routes/media');

// Middlewares
const authenticateUser = require('./middlewares/authentication');


// Server
const app = express();
const server = createServer(app);
const io = new Server(server);
app.set('io', io);




// MiddleWares

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());



// Protect the root route
app.get('/', authenticateUser({ redirect: true }), (req, res) => {
    res.redirect('/chat.html');
});

// Protect the chat page
app.get('/chat.html', authenticateUser({ redirect: true }), (req, res) => {
    res.sendFile(path.join(__dirname, 'private', 'chat.html'));
});

app.use(express.static(path.join(__dirname, 'public')));


// Route
app.use('/user', userRouter);
app.use('/media', mediaRouter);


initializeSocket(io);

// Starting server
const PORT = process.env.PORT || 8000;

async function startServer() {
    try {
        await connectMongoDB(process.env.MONGO_URL);

        console.log('MongoDB connected successfully');

        server.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();