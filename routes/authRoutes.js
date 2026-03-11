const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const {auth} = require('../middleware/auth');
const upload = require('../middleware/upload');
const {registerValidation, loginValidation} = require('../validators/authValidator');
const { generateAccessToken, generateRefreshToken } = require('../utils/jwt');

router.post('/register', upload.single('profileImage'), registerValidation, authController.register);
router.post('/verify-email/:token', authController.verifyEmail);
router.post('/login', loginValidation, authController.login);
router.post('/refresh-token', authController.refreshToken);
router.post('/logout', auth, authController.logout);
router.post('/forgot-password', authController.forgetPassword);
router.post('/reset-password/:token', authController.resetPassword);

router.get('/profile', auth, authController.getProfile);
router.put('/profile', auth, upload.single('profileImage'), authController.updateProfile);

module.exports = router;