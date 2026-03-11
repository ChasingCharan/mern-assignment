const { client } = require('../config/redis');

const DEFAULT_EXPIRY = 3600; // 1 hour

const getCache = async (key) => {
  try {
    const data = await client.get(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Cache get error:', error);
    return null;
  }
};

const setCache = async (key, data, expiry = DEFAULT_EXPIRY) => {
  try {
    await client.setEx(key, expiry, JSON.stringify(data));
  } catch (error) {
    console.error('Cache set error:', error);
  }
};

const deleteCache = async (key) => {
  try {
    await client.del(key);
  } catch (error) {
    console.error('Cache delete error:', error);
  }
};

const deletePattern = async (pattern) => {
  try {
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(keys);
    }
  } catch (error) {
    console.error('Cache delete pattern error:', error);
  }
};

module.exports = {
  getCache,
  setCache,
  deleteCache,
  deletePattern
};