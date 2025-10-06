const sequelize = require('../config/sequelize');
const User = require('./User');
const Room = require('./Room');
const Message = require('./Message');
const FileAttachment = require('./FileAttachment');
const RoomMember = require('./RoomMember');

// User and Room relationships (creator)
User.hasMany(Room, { foreignKey: 'createdBy', as: 'createdRooms' });
Room.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// User and Message relationships
User.hasMany(Message, { foreignKey: 'senderId', as: 'messages' });
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });

// Room and Message relationships
Room.hasMany(Message, { foreignKey: 'roomId', as: 'messages' });
Message.belongsTo(Room, { foreignKey: 'roomId', as: 'room' });

// Message and FileAttachment relationships
Message.hasMany(FileAttachment, { foreignKey: 'messageId', as: 'attachments' });
FileAttachment.belongsTo(Message, { foreignKey: 'messageId', as: 'message' });

// Many-to-Many: User and Room through RoomMember
User.belongsToMany(Room, {
  through: RoomMember,
  foreignKey: 'userId',
  otherKey: 'roomId',
  as: 'rooms',
});

Room.belongsToMany(User, {
  through: RoomMember,
  foreignKey: 'roomId',
  otherKey: 'userId',
  as: 'members',
});

// Direct access to RoomMember
User.hasMany(RoomMember, { foreignKey: 'userId', as: 'roomMemberships' });
RoomMember.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Room.hasMany(RoomMember, { foreignKey: 'roomId', as: 'roomMemberships' });
RoomMember.belongsTo(Room, { foreignKey: 'roomId', as: 'room' });

module.exports = {
  sequelize,
  User,
  Room,
  Message,
  FileAttachment,
  RoomMember,
};
