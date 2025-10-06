const { body, param, query, validationResult } = require('express-validator');

// Validation result checker
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array(),
    });
  }
  next();
};

// User registration validation
const registerValidation = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3 and 50 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  validate,
];

// Login validation
const loginValidation = [
  body('email').trim().isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
];

// Message validation
const messageValidation = [
  body('content').trim().notEmpty().withMessage('Message content is required'),
  body('roomId').isUUID().withMessage('Invalid room ID'),
  validate,
];

// Room creation validation
const createRoomValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Room name must be between 1 and 100 characters'),
  body('type')
    .isIn(['direct', 'group'])
    .withMessage('Room type must be either direct or group'),
  body('memberIds')
    .isArray({ min: 1 })
    .withMessage('At least one member is required'),
  body('memberIds.*').isUUID().withMessage('Invalid member ID'),
  validate,
];

// UUID param validation
const uuidValidation = paramName => [
  param(paramName).isUUID().withMessage(`Invalid ${paramName}`),
  validate,
];

module.exports = {
  validate,
  registerValidation,
  loginValidation,
  messageValidation,
  createRoomValidation,
  uuidValidation,
};
