const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Render login page
// @route   GET /login
// @access  Public
const renderLogin = asyncHandler(async (req, res) => {
  // Redirect to chat if already logged in
  if (req.user) {
    return res.redirect('/chat');
  }

  res.render('login', {
    title: 'Login - ChatApp',
    layout: false,
  });
});

// @desc    Render register page
// @route   GET /register
// @access  Public
const renderRegister = asyncHandler(async (req, res) => {
  // Redirect to chat if already logged in
  if (req.user) {
    return res.redirect('/chat');
  }

  res.render('register', {
    title: 'Register - ChatApp',
    layout: false,
  });
});

// @desc    Render chat page
// @route   GET /chat
// @access  Private
const renderChat = asyncHandler(async (req, res) => {
  res.render('chat', {
    title: 'Chat - ChatApp',
    user: req.user,
  });
});

// @desc    Render home page
// @route   GET /
// @access  Public
const renderHome = asyncHandler(async (req, res) => {
  if (req.user) {
    return res.redirect('/chat');
  }

  res.redirect('/login');
});

module.exports = {
  renderLogin,
  renderRegister,
  renderChat,
  renderHome,
};
