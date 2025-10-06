const express = require('express');
const router = express.Router();
const {
  createRoom,
  getRooms,
  getRoomDetails,
  getRoomMessages,
  sendMessage,
  uploadFile,
  downloadFile,
  markAsRead,
  searchUsers,
} = require('../controllers/chatController');
const { protect } = require('../middleware/auth');
const {
  messageValidation,
  createRoomValidation,
  uuidValidation,
} = require('../middleware/validators');
const upload = require('../config/upload');

// Room routes
router.post('/rooms', protect, createRoomValidation, createRoom);
router.get('/rooms', protect, getRooms);
router.get('/rooms/:roomId', protect, uuidValidation('roomId'), getRoomDetails);
router.get('/rooms/:roomId/messages', protect, uuidValidation('roomId'), getRoomMessages);
router.post('/rooms/:roomId/read', protect, uuidValidation('roomId'), markAsRead);

// Message routes
router.post('/messages', protect, messageValidation, sendMessage);

// File routes
router.post('/upload', protect, upload.single('file'), uploadFile);
router.get('/files/:fileId', protect, uuidValidation('fileId'), downloadFile);

// User search
router.get('/users/search', protect, searchUsers);

module.exports = router;
