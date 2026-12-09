const jwt = require('jsonwebtoken');
const User = require('../models/user');

function authenticateUser(options = {}) {

    const { redirect = false } = options;

    return async function (req, res, next) {

        try {

            const token = req.cookies.token;

            if (!token) {
                if (redirect) {
                    return res.redirect('/signin.html');
                }

                return res.status(401).json({
                    message: 'Please sign in first'
                });
            }

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET
            );

            const user = await User.findById(decoded.userId)
                .select('_id fullName username email');

            if (!user) {
                if (redirect) {
                    return res.redirect('/signin.html');
                }

                return res.status(401).json({
                    message: 'User not found'
                });
            }

            req.user = user;
            next();

        } catch (error) {

            if (
                error.name === 'JsonWebTokenError' ||
                error.name === 'TokenExpiredError'
            ) {
                if (redirect) {
                    return res.redirect('/signin.html');
                }

                return res.status(401).json({
                    message: 'Invalid or expired token'
                });
            }

            console.error('Authentication error:', error);

            return res.status(500).json({
                message: 'Authentication failed'
            });
        }
    };
}

module.exports = authenticateUser;