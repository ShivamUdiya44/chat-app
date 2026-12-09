
const ContactRequest = require('../models/contactRequest');
const User = require('../models/user');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { getSocketIds } = require('../sockets/users');

// Handle user signup
async function handleUserSignup(req, res) {
    try {
        const { fullName, username, email, password, confirmPassword } = req.body;


// Check Pssword = ConfirmPassword
if (password !== confirmPassword) {
    return res.status(400).json({
        message: 'Passwords do not match'
    });
}

        // Validate fields
        if (!fullName || !username || !email || !password) {
            return res.status(400).json({
                message: 'All fields are required'
            });
        }

        // Check existing user
        const existingUser = await User.findOne({
            $or: [
                { email: email.toLowerCase() },
                { username: username.toLowerCase() }
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                message: 'Email or username already exists'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create user
        const newUser = await User.create({
            fullName,
            username,
            email,
            password: hashedPassword
        });

        return res.status(201).json({
            message: 'Account created successfully',
            user: {
                id: newUser._id,
                fullName: newUser.fullName,
                username: newUser.username,
                email: newUser.email
            }
        });

    } catch (error) {
        // Handle duplicate-key race conditions
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Email or username already exists'
            });
        }

        console.error('Signup error:', error);

        return res.status(500).json({
            message: 'Something went wrong during signup'
        });
    }
}

// Handle user signin
async function handleUserSignin(req, res) {
    try {
        const { email, password } = req.body;

        // Validate fields
        if (!email || !password) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        // Find user and include password field
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select('+password');

        // Check whether user exists and password matches
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        // Generate JWT
        const token = jwt.sign(
            { userId: user._id.toString() },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Set authentication cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000,
            path: '/'
        });

        return res.status(200).json({
            message: 'Signin successful',
            user: {
                id: user._id,
                fullName: user.fullName,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error('Signin error:', error);

        return res.status(500).json({
            message: 'Something went wrong during signin'
        });
    }
}

async function handleUserSignout(req, res) {

    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/'
    });

    return res.status(200).json({
        message: 'Signed out successfully'
    });
}



// Search registered users by username
async function handleUserSearch(req, res) {
    try {
        const search = req.query.username?.trim();

        if (!search) {
            return res.status(400).json({
                message: 'Username is required'
            });
        }

        if (search.length > 30) {
            return res.status(400).json({
                message: 'Search query is too long'
            });
        }

        // Escape special regex characters
        const escapedSearch = search.replace(
            /[.*+?^${}()|[\]\\]/g,
            '\\$&'
        );

        const users = await User.find({
            username: {
                $regex: escapedSearch,
                $options: 'i'
            },
            _id: { $ne: req.user._id }
        })
        .select('_id fullName username')
        .limit(10)
        .lean();

        return res.status(200).json({
            users
        });

    } catch (error) {
        console.error('User search error:', error);

        return res.status(500).json({
            message: 'Something went wrong during user search'
        });
    }
}

// Send a contact request
async function handleSendContactRequest(req, res) {
    try {
        const receiverId = req.body.receiverId;
        const senderId = req.user._id;

        if (!receiverId) {
            return res.status(400).json({
                message: 'Receiver ID is required'
            });
        }

        if (senderId.toString() === receiverId) {
            return res.status(400).json({
                message: 'You cannot send a request to yourself'
            });
        }

        const receiver = await User.findById(receiverId);

        if (!receiver) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        const existingRequest = await ContactRequest.findOne({
    $or: [
        { senderId, receiverId },
        { senderId: receiverId, receiverId: senderId }
    ],
    status: { $in: ['pending', 'accepted'] }
});

        if (existingRequest) {
            return res.status(409).json({
                message: 'A contact request already exists between these users'
            });
        }

        const request = await ContactRequest.create({
            senderId,
            receiverId
        });

        const io = req.app.get('io');

const receiverSocketIds = getSocketIds(receiverId);

receiverSocketIds.forEach(socketId => {
    io.to(socketId).emit('new contact request');
});

        return res.status(201).json({
            message: 'Contact request sent successfully',
            request
        });

    } catch (error) {
        console.error('Contact request error:', error);

        return res.status(500).json({
            message: 'Something went wrong'
        });
    }
}

// Get incoming contact requests
async function handleGetContactRequests(req, res) {
    try {
        const requests = await ContactRequest.find({
            receiverId: req.user._id,
            status: 'pending'
        })
        .populate('senderId', 'fullName username')
        .sort({ createdAt: -1 })
        .lean();

        return res.status(200).json({
            requests
        });

    } catch (error) {
        console.error('Get contact requests error:', error);

        return res.status(500).json({
            message: 'Something went wrong'
        });
    }
}

// Accept or reject a contact request
async function handleRespondToContactRequest(req, res) {
    try {
        const { requestId, action } = req.body;

        if (!requestId || !['accepted', 'rejected'].includes(action)) {
            return res.status(400).json({
                message: 'Invalid request'
            });
        }

        const request = await ContactRequest.findOne({
            _id: requestId,
            receiverId: req.user._id,
            status: 'pending'
        });

        if (!request) {
            return res.status(404).json({
                message: 'Contact request not found'
            });
        }

        request.status = action;
        await request.save();

        if (action === 'accepted') {

    const io = req.app.get('io');

    const senderSocketIds = getSocketIds(
        request.senderId.toString()
    );

    senderSocketIds.forEach(socketId => {
        io.to(socketId).emit('contact request accepted');
    });

}

        return res.status(200).json({
            message: `Contact request ${action} successfully`
        });

    } catch (error) {
        console.error('Respond to contact request error:', error);

        return res.status(500).json({
            message: 'Something went wrong'
        });
    }
}

// Get accepted contacts
async function handleGetContacts(req, res) {
    try {
        const contacts = await ContactRequest.find({
            $or: [
                { senderId: req.user._id, status: 'accepted' },
                { receiverId: req.user._id, status: 'accepted' }
            ]
        })
        .populate('senderId', 'fullName username')
        .populate('receiverId', 'fullName username')
        .sort({ updatedAt: -1 })
        .lean();

        const users = contacts.map(contact => {
            return contact.senderId._id.toString() === req.user._id.toString()
                ? contact.receiverId
                : contact.senderId;
        });

        return res.status(200).json({ contacts: users });

    } catch (error) {
        console.error('Get contacts error:', error);

        return res.status(500).json({
            message: 'Something went wrong'
        });
    }
}

module.exports = {
    handleUserSignup,
    handleUserSignin,
    handleUserSignout,
    handleUserSearch,
    handleSendContactRequest,
    handleGetContactRequests,
    handleRespondToContactRequest,
    handleGetContacts,
};
