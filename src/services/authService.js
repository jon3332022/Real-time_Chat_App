const jwt = require('jsonwebtoken');
const { User } = require('../models');

class AuthService {
  // Generate JWT token
  generateToken(userId) {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });
  }

  // Register a new user
  async register(userData) {
    const { username, email, password } = userData;

    // Check if user already exists
    const existingUser = await User.findOne({
      where: {
        email,
      },
    });

    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Check if username is taken
    const existingUsername = await User.findOne({
      where: {
        username,
      },
    });

    if (existingUsername) {
      throw new Error('Username is already taken');
    }

    // Create user
    const user = await User.create({
      username,
      email,
      password,
    });

    // Generate token
    const token = this.generateToken(user.id);

    return {
      user: user.toJSON(),
      token,
    };
  }

  // Login user
  async login(email, password) {
    // Find user by email
    const user = await User.findOne({
      where: { email },
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    // Update user's online status
    await user.update({
      isOnline: true,
      lastSeen: new Date(),
    });

    // Generate token
    const token = this.generateToken(user.id);

    return {
      user: user.toJSON(),
      token,
    };
  }

  // Logout user
  async logout(userId) {
    const user = await User.findByPk(userId);

    if (user) {
      await user.update({
        isOnline: false,
        lastSeen: new Date(),
      });
    }

    return true;
  }

  // Get user profile
  async getProfile(userId) {
    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password'] },
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  // Update user profile
  async updateProfile(userId, updates) {
    const user = await User.findByPk(userId);

    if (!user) {
      throw new Error('User not found');
    }

    const allowedUpdates = ['username', 'bio', 'avatar'];
    const filteredUpdates = {};

    Object.keys(updates).forEach(key => {
      if (allowedUpdates.includes(key)) {
        filteredUpdates[key] = updates[key];
      }
    });

    await user.update(filteredUpdates);

    return user.toJSON();
  }
}

module.exports = new AuthService();
