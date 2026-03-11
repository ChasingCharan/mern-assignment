const {Op} = require("sequelize");
const User = require("../models/Users");
const {validationResult} = require('express-validator');
const {getCache, setCache, deleteCache, deletePattern} = require("../utils/cache");
exports.getAllUsers = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || '';
        const offset = (page - 1) * limit;
        const cacheKey = `users:page:${page}:limit:${limit}:search:${search}`;
        const cachedData = await getCache(cacheKey);

        if (cachedData) {
            return res.status(200).json(cachedData);
        }

        const whereClause = search
            ? {
                [Op.or]: [
                    {name: {[Op.like]: `%${search}%`}},
                    {email: {[Op.like]: `%${search}%`}}
                ]
            }
            : {};
        
        const {count, rows} = await User.findAndCountAll({
            where: whereClause,
            attributes: {exclude: ['password', 'emailVerificationToken', 'emailVerificationExpires', 'passwordResetToken', 'passwordResetExpires']},
            limit,
            offset,
            order: [['createdAt', 'DESC']]
        });

        const totalPages = Math.ceil(count / limit);

        const result = {
            users: rows,
            pagination: {
                current: page,
                totalPages,
                totalUsers: count,
                limit
            }
        };

        await setCache(cacheKey, result, 300);
        res.status(200).json(result);
    } catch (error) {
        console.error('Get all users error:', error);
        res.status(500).json({ message: 'Server error during get all users' });
    }
}

exports.getUserById = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const userId = req.params.id;
        const cacheKey = `user:${userId}`;
        const cachedData = await getCache(cacheKey);

        if (cachedData) {
            return res.status(200).json(cachedData);
        }

        const user = await User.findByPk(userId, {
            attributes: {exclude: ['password', 'emailVerificationToken', 'emailVerificationExpires', 'passwordResetToken', 'passwordResetExpires']}
        });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        await setCache(cacheKey, user, 600);
        res.status(200).json(user);
    } catch (error) {
        console.error('Get user by id error:', error);
        res.status(500).json({ message: 'Server error during get user by id' });
    }
}

exports.deleteUser = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const userId = req.params.id;

        if(parseInt(userId) === req.user.id) {
            return res.status(400).json({ message: 'You cannot delete yourself' });
        }

        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        await user.destroy();

        await deletePattern
        await deleteCache(`user:${userId}`);
        res.status(200).json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ message: 'Server error during delete user' });
    }
}