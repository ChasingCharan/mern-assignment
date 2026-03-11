const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { auth, isAdmin } = require('../middleware/auth');

router.get('/', auth, userController.getAllUsers);

router.get('/:id', auth, userController.getUserById);

router.delete('/:id', auth, isAdmin, userController.deleteUser);

module.exports = router;
