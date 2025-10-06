const { Op } = require('sequelize');
const { Room, Message, User, RoomMember, FileAttachment } = require('../models');

class ChatService {
  // Create a new room (direct or group)
  async createRoom(roomData, creatorId) {
    const { type, name, memberIds, description } = roomData;

    // For direct chats, check if room already exists
    if (type === 'direct') {
      if (memberIds.length !== 1) {
        throw new Error('Direct chat must have exactly one other member');
      }

      const otherUserId = memberIds[0];

      // Check if direct chat already exists
      const existingRoom = await Room.findOne({
        where: { type: 'direct' },
        include: [
          {
            model: User,
            as: 'members',
            where: {
              id: {
                [Op.in]: [creatorId, otherUserId],
              },
            },
            through: { attributes: [] },
          },
        ],
      });

      if (existingRoom) {
        // Check if both users are members
        const memberCount = await RoomMember.count({
          where: {
            roomId: existingRoom.id,
            userId: {
              [Op.in]: [creatorId, otherUserId],
            },
          },
        });

        if (memberCount === 2) {
          return this.getRoomDetails(existingRoom.id, creatorId);
        }
      }
    }

    // Create the room
    const room = await Room.create({
      name: type === 'group' ? name : null,
      type,
      description,
      createdBy: creatorId,
    });

    // Add creator as admin
    await RoomMember.create({
      roomId: room.id,
      userId: creatorId,
      role: 'admin',
    });

    // Add other members
    const memberPromises = memberIds.map(userId =>
      RoomMember.create({
        roomId: room.id,
        userId,
        role: 'member',
      })
    );

    await Promise.all(memberPromises);

    return this.getRoomDetails(room.id, creatorId);
  }

  // Get room details with members
  async getRoomDetails(roomId, userId) {
    const room = await Room.findByPk(roomId, {
      include: [
        {
          model: User,
          as: 'members',
          attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen'],
          through: { attributes: ['role', 'lastReadAt'] },
        },
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username', 'avatar'],
        },
      ],
    });

    if (!room) {
      throw new Error('Room not found');
    }

    // Check if user is a member
    const isMember = room.members.some(member => member.id === userId);

    if (!isMember) {
      throw new Error('You are not a member of this room');
    }

    // Get unread count
    const membership = await RoomMember.findOne({
      where: { roomId, userId },
    });

    const unreadCount = await Message.count({
      where: {
        roomId,
        createdAt: {
          [Op.gt]: membership.lastReadAt,
        },
        senderId: {
          [Op.ne]: userId,
        },
      },
    });

    // Get last message
    const lastMessage = await Message.findOne({
      where: { roomId },
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'username', 'avatar'],
        },
      ],
    });

    return {
      ...room.toJSON(),
      unreadCount,
      lastMessage,
    };
  }

  // Get all rooms for a user
  async getUserRooms(userId) {
    const roomMemberships = await RoomMember.findAll({
      where: { userId },
      include: [
        {
          model: Room,
          as: 'room',
          include: [
            {
              model: User,
              as: 'members',
              attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen'],
              through: { attributes: [] },
            },
          ],
        },
      ],
      order: [['updatedAt', 'DESC']],
    });

    const roomsWithDetails = await Promise.all(
      roomMemberships.map(async membership => {
        const room = membership.room;
        const unreadCount = await Message.count({
          where: {
            roomId: room.id,
            createdAt: {
              [Op.gt]: membership.lastReadAt,
            },
            senderId: {
              [Op.ne]: userId,
            },
          },
        });

        const lastMessage = await Message.findOne({
          where: { roomId: room.id },
          order: [['createdAt', 'DESC']],
          include: [
            {
              model: User,
              as: 'sender',
              attributes: ['id', 'username', 'avatar'],
            },
          ],
        });

        // For direct chats, get the other user's info
        let displayName = room.name;
        let displayAvatar = room.avatar;

        if (room.type === 'direct') {
          const otherUser = room.members.find(member => member.id !== userId);
          if (otherUser) {
            displayName = otherUser.username;
            displayAvatar = otherUser.avatar;
          }
        }

        return {
          ...room.toJSON(),
          displayName,
          displayAvatar,
          unreadCount,
          lastMessage,
        };
      })
    );

    return roomsWithDetails;
  }

  // Send a message
  async sendMessage(messageData, senderId) {
    const { content, roomId, type = 'text' } = messageData;

    // Verify user is a member of the room
    const membership = await RoomMember.findOne({
      where: { roomId, userId: senderId },
    });

    if (!membership) {
      throw new Error('You are not a member of this room');
    }

    // Create message
    const message = await Message.create({
      content,
      type,
      roomId,
      senderId,
    });

    // Get message with sender info
    const messageWithSender = await Message.findByPk(message.id, {
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'username', 'avatar'],
        },
        {
          model: FileAttachment,
          as: 'attachments',
        },
      ],
    });

    return messageWithSender;
  }

  // Get messages for a room
  async getRoomMessages(roomId, userId, limit = 50, offset = 0) {
    // Verify user is a member
    const membership = await RoomMember.findOne({
      where: { roomId, userId },
    });

    if (!membership) {
      throw new Error('You are not a member of this room');
    }

    const messages = await Message.findAll({
      where: { roomId },
      limit,
      offset,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'username', 'avatar'],
        },
        {
          model: FileAttachment,
          as: 'attachments',
        },
      ],
    });

    return messages.reverse(); // Return in chronological order
  }

  // Mark messages as read
  async markAsRead(roomId, userId) {
    const membership = await RoomMember.findOne({
      where: { roomId, userId },
    });

    if (!membership) {
      throw new Error('You are not a member of this room');
    }

    await membership.update({
      lastReadAt: new Date(),
    });

    return true;
  }

  // Add file attachment to message
  async addFileAttachment(messageId, fileData) {
    const attachment = await FileAttachment.create({
      messageId,
      ...fileData,
    });

    return attachment;
  }

  // Search users
  async searchUsers(query, currentUserId) {
    const users = await User.findAll({
      where: {
        [Op.and]: [
          {
            id: {
              [Op.ne]: currentUserId,
            },
          },
          {
            [Op.or]: [
              {
                username: {
                  [Op.iLike]: `%${query}%`,
                },
              },
              {
                email: {
                  [Op.iLike]: `%${query}%`,
                },
              },
            ],
          },
        ],
      },
      attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen'],
      limit: 10,
    });

    return users;
  }
}

module.exports = new ChatService();
