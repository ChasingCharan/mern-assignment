const jwt = require('jsonwebtoken');
const RefreshToken = require('../models/RefreshTocken');

const generateAccessToken = async (user) => {
    try{
        const accessToken = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
        return accessToken;
    } catch (error) {
        console.error('Error generating access token:', error);
        throw error;
    }
};

const generateRefreshToken = async (user) => {
    const refreshToken = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN });
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + parseInt(process.env.JWT_REFRESH_EXPIRES_IN));

    try{
        await RefreshToken.create({
            token: refreshToken,
            expiresAt: expiresAt,
            userId: user.id
        }, { where: { userId: user.id } });
    } catch (error) {
        console.error('Error saving refresh token:', error);
        throw error;
    }
    
    return refreshToken;
};

const verifyRefreshToken = async (token) => {
    try{
        const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
        const refreshToken = await RefreshToken.findOne({ where: { token: token, userId: decoded.id } });
        if (!refreshToken) {
            throw new Error('Refresh token not found');
        }
        if (refreshToken.expiresAt < new Date()) {
            await refreshToken.destroy();
            throw new Error('Refresh token expired');
        }
        return decoded;
    } catch (error) {
        console.error('Error verifying refresh token:', error);
        throw error;
    }
};


const removeRefreshToken = async (token) => {
    try{
        const refreshToken = await RefreshToken.findOne({ where: { token: token } });
        if (refreshToken) {
            await refreshToken.destroy();
        }
    } catch (error) {
        console.error('Error revoking refresh token:', error);
        throw error;
    }
};  

module.exports = {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
    removeRefreshToken
};

