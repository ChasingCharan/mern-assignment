const jwt = require('jsonwebtoken');
const User = require('../models/Users');
const dotenv = require('dotenv');
dotenv.config({ path: '../.env.config' });

const auth = async (req, res, next) => {
    try {
        // console.log(req.header('Authorization'));
        const token = req.header('Authorization').replace('Bearer ', '');
        if (!token) {
            return res.status(401).send({ message: 'Access denied. No token provided.' });
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET);        
        const user = await User.findByPk(decoded.id);
        if (!user) {
            return res.status(401).send({ message: 'Invalid token. User not found.' });
        }
        if(!user.isEmailVerified) {
            return res.status(401).send({ message: 'Please verify your email first.' });
        }
        req.user = user;
        next();
    } catch (error) {
        if(error.name === 'JsonWebTokenError') {
            return res.status(401).send({ message: 'Token is expired' });
        }
        console.log(error, 'error auth');
        return res.status(401).send({ message: 'Token is invalid.' });
    }
};

const isAdmin = async (req, res, next) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).send({ message: 'Access denied. Admin only.' });
        }
        next();
    } catch (error) {
        return res.status(403).send({ message: 'Access denied. Admin only.' });
    }
};

module.exports = { auth, isAdmin };