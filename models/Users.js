const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const bcrypt = require('bcrypt');

const User = sequelize.define('User', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true,
        },
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    profileImage: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    role:{
        type:DataTypes.ENUM('user','admin'),
        defaultValue:'user'
    },
    isEmailVerified:{
        type:DataTypes.BOOLEAN,
        defaultValue:false
    },
    emailVerificationToken:{
        type:DataTypes.STRING,
        allowNull: true
    },
    emailVerificationTokenExpiry:{
        type:DataTypes.DATE,
        allowNull: true
    },
    passwordResetToken:{
        type:DataTypes.STRING,
        allowNull: true
    },
    passwordResetTokenExpiry:{
        type:DataTypes.DATE,
        allowNull: true
    },
    refreshToken:{
        type:DataTypes.STRING,
        allowNull: true
    }
}, {
    timestamps: true,
    hooks: {
        beforeCreate: async (user) => {
            const salt = await bcrypt.genSalt(parseInt(process.env.SALT_ROUNDS));
            user.password = await bcrypt.hash(user.password, salt);
        },
        beforeUpdate: async (user) => {
            if (user.changed('password')) {
                const salt = await bcrypt.genSalt(parseInt(process.env.SALT_ROUNDS));
                user.password = await bcrypt.hash(user.password, salt);
            }
        }
    }
});

User.prototype.comparePassword = async function (password) {
    return await bcrypt.compare(password, this.password);
};

module.exports = User;