const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RefreshToken = sequelize.define('RefreshToken', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    token: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
        model: 'Users',
        key: 'id',
        },
    },
    expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
    },
},{
    timestamps: true
});

module.exports = RefreshToken;