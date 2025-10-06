const jwt = require('jsonwebtoken');
const { User } = require('../models');
const logger = require('../utils/logger');
const chatService = require('./chatService');

// Store active socket connections
const userSockets = new Map(); // userId -> Set of socket IDs
const typingUsers = new Map(); // roomId -> Set of userIds

class SocketService {
  constructor() {
    this.io = null;
  }

  initialize(io) {
    this.io = io;

    // Socket.io middleware for authentication
    io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.cookie?.split('token=')[1]?.split(';')[0];

        if (!token) {
          return next(new Error('Authentication error: No token provided'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id, {
          attributes: { exclude: ['password'] },
        });

        if (!user) {
          return next(new Error('Authentication error: User not found'));
        }

        socket.userId = user.id;
        socket.user = user;
        next();
      } catch (error) {
        next(new Error('Authentication error: Invalid token'));
      }
    });

    io.on('connection', socket => {
      this.handleConnection(socket);
    });

    logger.info('Socket.io service initialized');
  }

  handleConnection(socket) {
    const userId = socket.userId;
    logger.info(`User connected: ${userId} (Socket: ${socket.id})`);

    // Add socket to user's socket set
    if (!userSockets.has(userId)) {
      userSockets.set(userId, new Set());
    }
    userSockets.get(userId).add(socket.id);

    // Update user's online status
    this.updateUserOnlineStatus(userId, true);

    // Join user's rooms
    this.joinUserRooms(socket, userId);

    // Socket event handlers
    socket.on('join_room', data => this.handleJoinRoom(socket, data));
    socket.on('leave_room', data => this.handleLeaveRoom(socket, data));
    socket.on('send_message', data => this.handleSendMessage(socket, data));
    socket.on('typing_start', data => this.handleTypingStart(socket, data));
    socket.on('typing_stop', data => this.handleTypingStop(socket, data));
    socket.on('mark_read', data => this.handleMarkRead(socket, data));
    
    // WebRTC signaling
    socket.on('call_user', data => this.handleCallUser(socket, data));
    socket.on('call_accepted', data => this.handleCallAccepted(socket, data));
    socket.on('call_rejected', data => this.handleCallRejected(socket, data));
    socket.on('ice_candidate', data => this.handleIceCandidate(socket, data));
    socket.on('end_call', data => this.handleEndCall(socket, data));

    socket.on('disconnect', () => this.handleDisconnect(socket));
  }

  async joinUserRooms(socket, userId) {
    try {
      const rooms = await chatService.getUserRooms(userId);
      rooms.forEach(room => {
        socket.join(`room_${room.id}`);
      });
      logger.info(`User ${userId} joined ${rooms.length} rooms`);
    } catch (error) {
      logger.error('Error joining user rooms:', error);
    }
  }

  handleJoinRoom(socket, data) {
    const { roomId } = data;
    socket.join(`room_${roomId}`);
    logger.info(`User ${socket.userId} joined room ${roomId}`);
  }

  handleLeaveRoom(socket, data) {
    const { roomId } = data;
    socket.leave(`room_${roomId}`);
    logger.info(`User ${socket.userId} left room ${roomId}`);
  }

  async handleSendMessage(socket, data) {
    try {
      const { content, roomId, type } = data;
      
      const message = await chatService.sendMessage(
        { content, roomId, type },
        socket.userId
      );

      // Broadcast message to room
      this.io.to(`room_${roomId}`).emit('new_message', {
        message,
        roomId,
      });

      logger.info(`Message sent in room ${roomId} by user ${socket.userId}`);
    } catch (error) {
      logger.error('Error sending message:', error);
      socket.emit('error', { message: error.message });
    }
  }

  handleTypingStart(socket, data) {
    const { roomId } = data;
    
    if (!typingUsers.has(roomId)) {
      typingUsers.set(roomId, new Set());
    }
    typingUsers.get(roomId).add(socket.userId);

    // Broadcast to others in the room
    socket.to(`room_${roomId}`).emit('user_typing', {
      roomId,
      userId: socket.userId,
      username: socket.user.username,
    });
  }

  handleTypingStop(socket, data) {
    const { roomId } = data;
    
    if (typingUsers.has(roomId)) {
      typingUsers.get(roomId).delete(socket.userId);
      
      if (typingUsers.get(roomId).size === 0) {
        typingUsers.delete(roomId);
      }
    }

    // Broadcast to others in the room
    socket.to(`room_${roomId}`).emit('user_stopped_typing', {
      roomId,
      userId: socket.userId,
    });
  }

  async handleMarkRead(socket, data) {
    try {
      const { roomId } = data;
      await chatService.markAsRead(roomId, socket.userId);

      // Notify others in the room
      socket.to(`room_${roomId}`).emit('messages_read', {
        roomId,
        userId: socket.userId,
      });
    } catch (error) {
      logger.error('Error marking messages as read:', error);
    }
  }

  // WebRTC signaling handlers
  handleCallUser(socket, data) {
    const { targetUserId, offer, roomId } = data;
    
    // Send call offer to target user
    this.emitToUser(targetUserId, 'incoming_call', {
      callerId: socket.userId,
      callerName: socket.user.username,
      callerAvatar: socket.user.avatar,
      offer,
      roomId,
    });

    logger.info(`Call initiated from ${socket.userId} to ${targetUserId}`);
  }

  handleCallAccepted(socket, data) {
    const { callerId, answer } = data;
    
    // Send answer back to caller
    this.emitToUser(callerId, 'call_accepted', {
      userId: socket.userId,
      answer,
    });

    logger.info(`Call accepted by ${socket.userId} from ${callerId}`);
  }

  handleCallRejected(socket, data) {
    const { callerId } = data;
    
    // Notify caller that call was rejected
    this.emitToUser(callerId, 'call_rejected', {
      userId: socket.userId,
    });

    logger.info(`Call rejected by ${socket.userId} from ${callerId}`);
  }

  handleIceCandidate(socket, data) {
    const { targetUserId, candidate } = data;
    
    // Forward ICE candidate to target user
    this.emitToUser(targetUserId, 'ice_candidate', {
      userId: socket.userId,
      candidate,
    });
  }

  handleEndCall(socket, data) {
    const { targetUserId } = data;
    
    // Notify other user that call ended
    this.emitToUser(targetUserId, 'call_ended', {
      userId: socket.userId,
    });

    logger.info(`Call ended between ${socket.userId} and ${targetUserId}`);
  }

  async handleDisconnect(socket) {
    const userId = socket.userId;
    logger.info(`User disconnected: ${userId} (Socket: ${socket.id})`);

    // Remove socket from user's socket set
    if (userSockets.has(userId)) {
      userSockets.get(userId).delete(socket.id);
      
      // If user has no more active sockets, update online status
      if (userSockets.get(userId).size === 0) {
        userSockets.delete(userId);
        await this.updateUserOnlineStatus(userId, false);
      }
    }

    // Clean up typing status
    typingUsers.forEach((users, roomId) => {
      if (users.has(userId)) {
        users.delete(userId);
        this.io.to(`room_${roomId}`).emit('user_stopped_typing', {
          roomId,
          userId,
        });
      }
    });
  }

  async updateUserOnlineStatus(userId, isOnline) {
    try {
      await User.update(
        {
          isOnline,
          lastSeen: new Date(),
        },
        {
          where: { id: userId },
        }
      );

      // Broadcast user status to all users
      this.io.emit('user_status_changed', {
        userId,
        isOnline,
        lastSeen: new Date(),
      });

      logger.info(`User ${userId} status updated: ${isOnline ? 'online' : 'offline'}`);
    } catch (error) {
      logger.error('Error updating user online status:', error);
    }
  }

  // Emit event to specific user (all their sockets)
  emitToUser(userId, event, data) {
    if (userSockets.has(userId)) {
      userSockets.get(userId).forEach(socketId => {
        this.io.to(socketId).emit(event, data);
      });
    }
  }

  // Emit to a specific room
  emitToRoom(roomId, event, data) {
    this.io.to(`room_${roomId}`).emit(event, data);
  }
}

module.exports = new SocketService();
