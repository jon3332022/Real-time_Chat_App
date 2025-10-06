const chatService = require('../services/chatService');
const { asyncHandler } = require('../middleware/errorHandler');
const path = require('path');
const fs = require('fs').promises;

// @desc    Create a new room
// @route   POST /api/chat/rooms
// @access  Private
const createRoom = asyncHandler(async (req, res) => {
  const room = await chatService.createRoom(req.body, req.user.id);

  res.status(201).json({
    success: true,
    data: room,
  });
});

// @desc    Get all rooms for current user
// @route   GET /api/chat/rooms
// @access  Private
const getRooms = asyncHandler(async (req, res) => {
  const rooms = await chatService.getUserRooms(req.user.id);

  res.status(200).json({
    success: true,
    data: rooms,
  });
});

// @desc    Get room details
// @route   GET /api/chat/rooms/:roomId
// @access  Private
const getRoomDetails = asyncHandler(async (req, res) => {
  const { roomId } = req.params;
  const room = await chatService.getRoomDetails(roomId, req.user.id);

  res.status(200).json({
    success: true,
    data: room,
  });
});

// @desc    Get messages for a room
// @route   GET /api/chat/rooms/:roomId/messages
// @access  Private
const getRoomMessages = asyncHandler(async (req, res) => {
  const { roomId } = req.params;
  const limit = parseInt(req.query.limit) || 50;
  const offset = parseInt(req.query.offset) || 0;

  const messages = await chatService.getRoomMessages(roomId, req.user.id, limit, offset);

  res.status(200).json({
    success: true,
    data: messages,
  });
});

// @desc    Send a message
// @route   POST /api/chat/messages
// @access  Private
const sendMessage = asyncHandler(async (req, res) => {
  const message = await chatService.sendMessage(req.body, req.user.id);

  res.status(201).json({
    success: true,
    data: message,
  });
});

// @desc    Upload file
// @route   POST /api/chat/upload
// @access  Private
const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('No file uploaded');
  }

  const { roomId } = req.body;

  if (!roomId) {
    // Delete uploaded file if roomId not provided
    await fs.unlink(req.file.path);
    res.status(400);
    throw new Error('Room ID is required');
  }

  // Create a message with file attachment
  const message = await chatService.sendMessage(
    {
      content: `Shared a file: ${req.file.originalname}`,
      roomId,
      type: 'file',
    },
    req.user.id
  );

  // Add file attachment
  const attachment = await chatService.addFileAttachment(message.id, {
    filename: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    path: req.file.path,
  });

  res.status(201).json({
    success: true,
    data: {
      message,
      attachment,
    },
  });
});

// @desc    Download file
// @route   GET /api/chat/files/:fileId
// @access  Private
const downloadFile = asyncHandler(async (req, res) => {
  const { FileAttachment } = require('../models');
  const { fileId } = req.params;

  const file = await FileAttachment.findByPk(fileId);

  if (!file) {
    res.status(404);
    throw new Error('File not found');
  }

  // Check if user has access to this file (member of the room)
  const message = await file.getMessage({
    include: ['room'],
  });

  const room = message.room;
  const { RoomMember } = require('../models');
  const membership = await RoomMember.findOne({
    where: {
      roomId: room.id,
      userId: req.user.id,
    },
  });

  if (!membership) {
    res.status(403);
    throw new Error('You do not have access to this file');
  }

  // Send file
  res.download(file.path, file.originalName);
});

// @desc    Mark messages as read
// @route   POST /api/chat/rooms/:roomId/read
// @access  Private
const markAsRead = asyncHandler(async (req, res) => {
  const { roomId } = req.params;
  await chatService.markAsRead(roomId, req.user.id);

  res.status(200).json({
    success: true,
    message: 'Messages marked as read',
  });
});

// @desc    Search users
// @route   GET /api/chat/users/search
// @access  Private
const searchUsers = asyncHandler(async (req, res) => {
  const { q } = req.query;

  if (!q || q.trim().length < 2) {
    res.status(400);
    throw new Error('Search query must be at least 2 characters');
  }

  const users = await chatService.searchUsers(q, req.user.id);

  res.status(200).json({
    success: true,
    data: users,
  });
});

module.exports = {
  createRoom,
  getRooms,
  getRoomDetails,
  getRoomMessages,
  sendMessage,
  uploadFile,
  downloadFile,
  markAsRead,
  searchUsers,
};
