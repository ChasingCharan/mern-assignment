const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');

dotenv.config({ path: '../.env.config' });

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: 'mysql',
    logging: false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ force: false })
    .then(() => {
      console.log('Database synchronized');
    })
    .catch((error) => {
      console.error('Database synchronization failed:', error);
    });
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
  }
};



module.exports = { sequelize, connectDB };