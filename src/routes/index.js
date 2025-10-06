const express = require('express');
const router = express.Router();
const {
  renderHome,
  renderLogin,
  renderRegister,
  renderChat,
} = require('../controllers/viewController');
const { protect, optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, renderHome);
router.get('/login', optionalAuth, renderLogin);
router.get('/register', optionalAuth, renderRegister);
router.get('/chat', protect, renderChat);

module.exports = router;
