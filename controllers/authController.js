const crypto = require('crypto');
const {sequelize} = require('../config/database');
const {validationResult} = require('express-validator');
const User = require('../models/Users');
const {generateAccessToken, generateRefreshToken, verifyRefreshToken, removeRefreshToken} = require('../utils/jwt');
const {sendEmail, sendVerificationEmail, sendPasswordResetEmail} = require('../utils/email');
const {getCache, setCache, deleteCache, deletePattern} = require('../utils/cache');

exports.register = async (req, res) => {
    const transaction = await sequelize.transaction();
    try{
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { name, email, password } = req.body;
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }
        const emailVerificationToken = crypto.randomBytes(32).toString('hex');
        const emailVerificationExpires = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24 hours

        const profileImage = req.file ? `/uploads/profiles/${req.file.filename}` : null;
        const user = await User.create({
            name,
            email,
            password,
            profileImage,
            emailVerificationToken,
            emailVerificationExpires
        }, { transaction });

        await sendVerificationEmail(user.email, user.emailVerificationToken);

        await transaction.commit();

        res.status(201).json({
            message: 'User registered successfully. Please check your email for verification.',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                profileImage: user.profileImage
            }
        });
    } catch (error) {
        await transaction.rollback();
        console.error('Registration error:', error);
        if(error.message.includes('email')){
            return res.status(400).json({ message: 'Failed to send verification email. Please try again.' });
        }
        res.status(500).json({ message: 'Server error during registration' });
    }
}

exports.verifyEmail = async (req, res) => {
    try {
        const { token } = req.params;
        console.log(token);
        const user = await User.findOne({ where: { emailVerificationToken: token } });
        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired verification token' });
        }
        if (user.emailVerificationExpires < Date.now()) {
            return res.status(400).json({ message: 'Verification token has expired' });
        }
        user.isEmailVerified = true;
        user.emailVerificationToken = null;
        user.emailVerificationExpires = null;
        await user.save();
        res.status(200).json({ message: 'Email verified successfully' });
    } catch (error) {
        console.error('Email verification error:', error);
        res.status(500).json({ message: 'Server error during email verification' });
    }
}

exports.login = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { email, password } = req.body;
        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }
        if (!user.isEmailVerified) {
            return res.status(400).json({ message: 'Please verify your email first' });
        }
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }
        const accessToken = await generateAccessToken(user);
        const refreshToken = await generateRefreshToken(user);
        await user.update({ refreshToken });
        res.status(200).json({
            message: 'Login successful',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                profileImage: user.profileImage
            },
            accessToken,
            refreshToken
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
}

exports.refreshToken = async (req, res) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            return res.status(400).json({ message: 'Refresh token is required' });
        }
        const user = await User.findOne({ where: { refreshToken } });
        if (!user) {
            return res.status(400).json({ message: 'Invalid refresh token' });
        }
        const decoded = verifyRefreshToken(refreshToken);
        if (!decoded) {
            return res.status(400).json({ message: 'Invalid refresh token' });
        }
        const newAccessToken = generateAccessToken(user);
        res.status(200).json({
            message: 'Token refreshed successfully',
            accessToken: newAccessToken
        });
    } catch (error) {
        console.error('Refresh token error:', error);
        res.status(500).json({ message: 'Server error during token refresh' });
    }
}

exports.logout = async (req, res) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            return res.status(400).json({ message: 'Refresh token is required' });
        }
        const user = await User.findOne({ where: { refreshToken } });
        if (!user) {
            return res.status(400).json({ message: 'Invalid refresh token' });
        }
        await user.update({ refreshToken: null });
        res.status(200).json({
            message: 'Logout successful'
        });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ message: 'Server error during logout' });
    }
}

exports.forgetPassword = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ message: 'Email is required' });
        }
        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(400).json({ message: 'User with email does not exist' });
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

        user.passwordResetToken = resetToken;
        user.passwordResetExpires = resetExpires;
        await user.save();

        await sendPasswordResetEmail(email, resetToken);
        
        res.status(200).json({
            message: 'Reset token generated successfully',
        });
    } catch (error) {
        console.error('Forget password error:', error);
        res.status(500).json({ message: 'Server error during forget password' });
    }
}

exports.resetPassword = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { token, password } = req.body;
        if (!token || !password) {
            return res.status(400).json({ message: 'Token and password are required' });
        }
        const user = await User.findOne({ where: { passwordResetToken: token } });
        if (!user) {
            return res.status(400).json({ message: 'Invalid reset token' });
        }
        if (user.passwordResetExpires < new Date()) {
            return res.status(400).json({ message: 'Reset token has expired' });
        }
        user.password = password;
        user.passwordResetToken = null;
        user.passwordResetExpires = null;
        await user.save();
        res.status(200).json({
            message: 'Password reset successful. You can now log in with your new password.'
        });
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({ message: 'Server error during reset password' });
    }
}
exports.getProfile = async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id,{
            attributes: {exclude: ['password', 'emailVerificationToken', 'emailVerificationExpires', 'passwordResetToken', 'passwordResetExpires']}
        });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json(user);
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ message: 'Server error during get profile' });
    }
}
exports.updateProfile = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { name, email } = req.body;
        const user = await User.findByPk(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        if(email && email !== user.email) {
            const existingUser = await User.findOne({ where: { email } });
            if (existingUser) {
                return res.status(400).json({ message: 'Email already exists' });
            }
            user.email = email;
            user.emailVerified = false;
            const emailVerificationToken = crypto.randomBytes(32).toString('hex');
            const emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
            user.emailVerificationToken = emailVerificationToken;
            user.emailVerificationExpires = emailVerificationExpires;
            
            await sendVerificationEmail(email, emailVerificationToken);
        }
        if(name) {
            user.name = name;
        }
        if(req.file) {
            user.profilePicture = `/uploads/profiles/${req.file.filename}`;
        }
        await user.save();
        // Clear user cache
        await deletePattern('users:*');
        res.json({
            message: 'Profile updated successfully',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                profileImage: user.profileImage,
                role: user.role,
                isEmailVerified: user.isEmailVerified
            }
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ message: 'Server error during update profile' });
    }
}