require('dotenv').config();
const { sequelize, User, Room, Message, RoomMember } = require('../models');
const logger = require('./logger');

const seedData = async () => {
  try {
    logger.info('Starting database seed...');

    // Sync database
    await sequelize.sync({ force: true });
    logger.info('Database synchronized');

    // Create demo users
    const users = await Promise.all([
      User.create({
        username: 'alice',
        email: 'alice@example.com',
        password: 'password123',
        bio: 'Hey there! I am using ChatApp 👋',
        isOnline: false,
      }),
      User.create({
        username: 'bob',
        email: 'bob@example.com',
        password: 'password123',
        bio: 'Available for chat',
        isOnline: false,
      }),
      User.create({
        username: 'charlie',
        email: 'charlie@example.com',
        password: 'password123',
        bio: 'Software developer | Coffee enthusiast ☕',
        isOnline: false,
      }),
      User.create({
        username: 'diana',
        email: 'diana@example.com',
        password: 'password123',
        bio: 'Designer & Creative',
        isOnline: false,
      }),
      User.create({
        username: 'eve',
        email: 'eve@example.com',
        password: 'password123',
        bio: 'Product Manager',
        isOnline: false,
      }),
    ]);

    logger.info(`Created ${users.length} users`);

    // Create direct chat rooms
    const directRoom1 = await Room.create({
      type: 'direct',
      createdBy: users[0].id,
    });

    await RoomMember.create({
      roomId: directRoom1.id,
      userId: users[0].id,
      role: 'admin',
    });

    await RoomMember.create({
      roomId: directRoom1.id,
      userId: users[1].id,
      role: 'member',
    });

    const directRoom2 = await Room.create({
      type: 'direct',
      createdBy: users[0].id,
    });

    await RoomMember.create({
      roomId: directRoom2.id,
      userId: users[0].id,
      role: 'admin',
    });

    await RoomMember.create({
      roomId: directRoom2.id,
      userId: users[2].id,
      role: 'member',
    });

    // Create a group chat
    const groupRoom = await Room.create({
      name: 'Team Chat',
      type: 'group',
      description: 'General team discussion',
      createdBy: users[0].id,
    });

    await Promise.all([
      RoomMember.create({
        roomId: groupRoom.id,
        userId: users[0].id,
        role: 'admin',
      }),
      RoomMember.create({
        roomId: groupRoom.id,
        userId: users[1].id,
        role: 'member',
      }),
      RoomMember.create({
        roomId: groupRoom.id,
        userId: users[2].id,
        role: 'member',
      }),
      RoomMember.create({
        roomId: groupRoom.id,
        userId: users[3].id,
        role: 'member',
      }),
    ]);

    logger.info('Created chat rooms');

    // Create sample messages
    await Promise.all([
      Message.create({
        content: 'Hey Bob! How are you doing?',
        type: 'text',
        roomId: directRoom1.id,
        senderId: users[0].id,
      }),
      Message.create({
        content: "Hi Alice! I'm doing great, thanks for asking. How about you?",
        type: 'text',
        roomId: directRoom1.id,
        senderId: users[1].id,
      }),
      Message.create({
        content: "I'm good too! Working on some exciting projects.",
        type: 'text',
        roomId: directRoom1.id,
        senderId: users[0].id,
      }),
      Message.create({
        content: 'Hi Charlie! Welcome to the chat app!',
        type: 'text',
        roomId: directRoom2.id,
        senderId: users[0].id,
      }),
      Message.create({
        content: 'Thanks Alice! This looks really nice 🎉',
        type: 'text',
        roomId: directRoom2.id,
        senderId: users[2].id,
      }),
      Message.create({
        content: 'Welcome everyone to the team chat!',
        type: 'text',
        roomId: groupRoom.id,
        senderId: users[0].id,
      }),
      Message.create({
        content: 'Thanks for setting this up, Alice!',
        type: 'text',
        roomId: groupRoom.id,
        senderId: users[1].id,
      }),
      Message.create({
        content: 'Great to be here! 👍',
        type: 'text',
        roomId: groupRoom.id,
        senderId: users[2].id,
      }),
      Message.create({
        content: 'Looking forward to collaborating with everyone!',
        type: 'text',
        roomId: groupRoom.id,
        senderId: users[3].id,
      }),
    ]);

    logger.info('Created sample messages');

    logger.info('✅ Database seeding completed successfully!');
    logger.info('\nDemo user accounts:');
    logger.info('==========================================');
    users.forEach(user => {
      logger.info(`Email: ${user.email} | Password: password123`);
    });
    logger.info('==========================================\n');

    process.exit(0);
  } catch (error) {
    logger.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedData();
