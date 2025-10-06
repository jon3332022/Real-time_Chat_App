# Real-time Chat Application 💬

<div align="center">

![Node.js](https://img.shields.io/badge/Backend-Node.js-339933?logo=node.js)
![Express](https://img.shields.io/badge/Framework-Express-000000?logo=express)
![Socket.io](https://img.shields.io/badge/Real--time-Socket.io-010101?logo=socket.io)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1?logo=postgresql)
![Handlebars](https://img.shields.io/badge/Template-Handlebars-orange)
![WebRTC](https://img.shields.io/badge/Video-WebRTC-333333)

</div>

A production-grade real-time chat platform built with Node.js, Socket.io, PostgreSQL, and Handlebars. Features instant messaging, file sharing, video calls, and user presence indicators.

![Chat App Demo](./screenshots/demo.png)

## ✨ Features

- **Real-time Messaging**: Instant message delivery using Socket.io
- **User Presence**: See who's online/offline in real-time
- **Typing Indicators**: Know when someone is typing
- **File Sharing**: Upload and share images, PDFs, and documents
- **Video Calls**: WebRTC-based peer-to-peer video calling
- **Group Chats**: Create and manage group conversations
- **Message History**: Persistent chat history with PostgreSQL
- **Secure Authentication**: JWT-based authentication with bcrypt
- **Responsive Design**: Modern, mobile-friendly UI

## 🛠️ Tech Stack

- **Frontend**: Handlebars, CSS3, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Real-time**: Socket.io
- **Database**: PostgreSQL with Sequelize ORM
- **Video**: WebRTC
- **Security**: Helmet, express-validator, rate limiting

## 📋 Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## 🚀 Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/jon3332022/Real-time_Chat_App.git
cd Real-time_Chat_App
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up PostgreSQL database

Create a new PostgreSQL database:

```sql
CREATE DATABASE chatapp;
```

### 4. Configure environment variables

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

Edit `.env` with your database credentials and secrets.

### 5. Run database migrations

```bash
npm run db:migrate
```

### 6. Seed the database (optional)

Populate the database with demo users and messages:

```bash
npm run seed
```

Demo accounts:
- **User 1**: alice@example.com / password123
- **User 2**: bob@example.com / password123
- **User 3**: charlie@example.com / password123

### 7. Start the application

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

Visit `http://localhost:3000` in your browser.

## 📁 Project Structure

```
Real-time_Chat_App/
├── src/
│   ├── config/           # Configuration files
│   │   ├── database.js
│   │   └── socket.js
│   ├── controllers/      # Route controllers
│   │   ├── authController.js
│   │   ├── chatController.js
│   │   └── userController.js
│   ├── middleware/       # Custom middleware
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── validators.js
│   ├── models/           # Sequelize models
│   │   ├── index.js
│   │   ├── User.js
│   │   ├── Room.js
│   │   ├── Message.js
│   │   └── FileAttachment.js
│   ├── routes/           # Express routes
│   │   ├── index.js
│   │   ├── auth.js
│   │   └── chat.js
│   ├── services/         # Business logic
│   │   ├── authService.js
│   │   ├── chatService.js
│   │   └── socketService.js
│   ├── utils/            # Utility functions
│   │   ├── logger.js
│   │   └── seedDatabase.js
│   ├── views/            # Handlebars templates
│   │   ├── layouts/
│   │   │   └── main.hbs
│   │   ├── partials/
│   │   │   ├── header.hbs
│   │   │   ├── chatList.hbs
│   │   │   ├── messageArea.hbs
│   │   │   ├── userCard.hbs
│   │   │   ├── typingIndicator.hbs
│   │   │   └── videoCallModal.hbs
│   │   ├── login.hbs
│   │   ├── register.hbs
│   │   └── chat.hbs
│   ├── public/           # Static files
│   │   ├── css/
│   │   │   └── style.css
│   │   ├── js/
│   │   │   ├── chat.js
│   │   │   ├── socket.js
│   │   │   └── webrtc.js
│   │   └── images/
│   ├── uploads/          # User uploaded files
│   └── server.js         # Application entry point
├── .env.example
├── .eslintrc.json
├── .prettierrc.json
├── .gitignore
├── package.json
└── README.md
```

## 🏗️ Architecture

The application follows **MVC architecture** with clear separation of concerns:

- **Models**: Database schema and relationships (Sequelize ORM)
- **Views**: Handlebars templates with layouts and partials
- **Controllers**: Request handling and response formatting
- **Services**: Business logic and database operations
- **Middleware**: Authentication, validation, error handling

## 🔒 Security Features

- Password hashing with bcrypt
- JWT-based authentication
- HTTP security headers (Helmet)
- Rate limiting on authentication routes
- Input validation and sanitization
- XSS protection
- SQL injection prevention
- CORS configuration

## 📸 Screenshots

*Add your screenshots here after building the app*

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

##  Author

**Jonathan Reyes**

- 📧 Email: esferasmxn@gmail.com
- 🔗 GitHub: [jon3332022](https://github.com/jon3332022)
- 💼 Project: [Real-time Chat App](https://github.com/jon3332022/Real-time_Chat_App)

---

Built with ❤️ using Node.js and Socket.io
