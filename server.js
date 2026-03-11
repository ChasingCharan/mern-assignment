const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: '.env.config' });

const { connectDB } = require('./config/database');
const { connectRedis } = require('./config/redis');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/user');


const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.get('/', (req, res) => {
  res.send('Hello World!');
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

app.use((err,req,res,next) => {
  console.error(err.stack);
  if(err.name === 'MulterError') {
    return res.status(400).json({ error: 'File too large' });
  }
  res.status(500).json({ error: 'Something went wrong!' });
});

const startServer = async () => {
  try {
    await connectDB();
    await connectRedis();
    console.log('Database and Redis connected');
    app.listen(process.env.PORT, () => {
      console.log(`Example app listening on port ${process.env.PORT}`);
    });
  } catch (error) {
    console.error('Failed to connect to database or Redis:', error);
    process.exit(1);
  }
};

startServer();
