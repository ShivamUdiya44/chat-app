
# ChatRoom – Real-Time Chat Application

ChatRoom is a full-stack real-time chat application built using Node.js, Express.js, Socket.IO, and MongoDB. It supports public conversations, private one-to-one messaging, user authentication, contact management, and media sharing.

## Features

- **User Authentication:** Secure signup and signin using bcrypt password hashing and JWT-based authentication.
- **Public Chat:** Real-time messaging between users.
- **Private Messaging:** One-to-one conversations between accepted contacts.
- **Online Users:** View users who are currently online.
- **Contact Requests:** Search for users, send contact requests, and accept or reject incoming requests.
- **Access Control:** Private conversations are restricted to accepted contacts.
- **Unread Message Notifications:** Track unread private messages.
- **Read Receipts:** Show whether each private message has been sent or seen.
- **Media Sharing:** Send images and videos using Cloudinary.
- **Message Persistence:** Store chat messages and user data in MongoDB.
- **Timestamps:** Display message timestamps.

## Tech Stack

### Frontend
- HTML
- CSS
- JavaScript
- Bootstrap Icons

### Backend
- Node.js
- Express.js
- Socket.IO
- MongoDB
- Mongoose

### Authentication & Media
- JSON Web Tokens (JWT)
- bcrypt
- Cloudinary
- Multer

## Project Structure

```text
chat-app/
├── controllers/
├── middlewares/
├── models/
├── routes/
├── sockets/
├── utils/
├── public/
│   ├── CSS/
│   └── Frontend/
├── private/
├── cloudinary.js
├── connections.js
├── server.js
├── package.json
└── .env.example
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/ShivamUdiya44/chat-app.git
```

### 2. Navigate to the project directory

```bash
cd chat-app
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the root directory and add the following variables:

```env
PORT=8000
MONGO_URL=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Replace the placeholder values with your own credentials.

You will need:
- A MongoDB connection string.
- A secret key for JWT authentication.
- Cloudinary credentials for image and video uploads.

### 5. Start the application

For development:

```bash
npm run dev
```

Alternatively, run:

```bash
npm start
```

### 6. Open the application

Visit:

```text
http://localhost:8000
```

## Important Notes

- MongoDB must be accessible using the configured connection string.
- Cloudinary credentials are required for media uploads.
- Private messaging is available between accepted contacts. Messages sent to an offline contact are saved and shown as unread when they next sign in.
- Never commit your `.env` file or expose your credentials publicly.

## Author

**Shivam Udiya**

GitHub: [ShivamUdiya44](https://github.com/ShivamUdiya44)
