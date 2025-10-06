# Quick Start Guide - Real-time Chat App

## 🚀 Getting Started

Follow these steps to get your chat application running:

### 1. Install Dependencies

```bash
npm install
```

This will install all required packages including:
- Express.js & Socket.io
- PostgreSQL & Sequelize
- Handlebars templating
- Security packages (Helmet, bcrypt, JWT)
- File upload (Multer)
- And more...

### 2. Set Up PostgreSQL Database

Make sure PostgreSQL is installed and running on your system.

Create a new database:

```sql
CREATE DATABASE chatapp;
```

Or use psql command:

```bash
psql -U postgres -c "CREATE DATABASE chatapp;"
```

### 3. Configure Environment Variables

The `.env` file has been created with default values. Update if needed:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=chatapp
DB_USER=postgres
DB_PASSWORD=your_actual_password
```

**Important:** Change the JWT_SECRET and SESSION_SECRET to strong random values in production!

### 4. Seed the Database

Populate the database with demo users and sample data:

```bash
npm run seed
```

This creates 5 demo users:
- alice@example.com / password123
- bob@example.com / password123
- charlie@example.com / password123
- diana@example.com / password123
- eve@example.com / password123

### 5. Start the Application

Development mode (with auto-reload):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

### 6. Access the App

Open your browser and navigate to:
```
http://localhost:3000
```

You'll be redirected to the login page. Use any of the demo accounts listed above.

## 📱 Features to Test

### ✅ Real-time Messaging
1. Login with alice@example.com
2. Open another browser (or incognito window)
3. Login with bob@example.com
4. Send messages and see them appear instantly!

### ✅ User Search
1. Click the search bar at the top
2. Type a username or email
3. Click on a user to start a direct chat

### ✅ Typing Indicators
1. Start typing in the message box
2. The other user will see "is typing..." indicator

### ✅ File Sharing
1. Click the paperclip icon
2. Select an image, PDF, or text file
3. File will be uploaded and shared in the chat

### ✅ Video Calls (WebRTC)
1. Open a direct chat
2. Click the video camera icon
3. Accept permissions for camera/microphone
4. The other user receives a call notification
5. Accept the call to start video chatting

### ✅ Presence Indicators
- Green dot = User is online
- Gray text = User is offline (shows last seen)

## 🏗️ Project Structure

```
Real-time_Chat_App/
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Route handlers
│   ├── middleware/      # Custom middleware
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── utils/           # Utilities & helpers
│   ├── views/           # Handlebars templates
│   └── server.js        # Main application file
├── public/
│   ├── css/             # Stylesheets
│   └── js/              # Client-side JavaScript
├── uploads/             # User uploaded files
├── logs/                # Application logs
└── package.json
```

## 🔧 Available Scripts

- `npm start` - Start the server in production mode
- `npm run dev` - Start with nodemon for development
- `npm run seed` - Seed the database with demo data
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run format` - Format code with Prettier

## 🐛 Troubleshooting

### Database Connection Issues

**Problem:** "Unable to connect to the database"

**Solution:**
1. Make sure PostgreSQL is running
2. Check database credentials in `.env`
3. Ensure the database exists: `psql -U postgres -l`

### Port Already in Use

**Problem:** "Port 3000 is already in use"

**Solution:**
1. Change PORT in `.env` to another number (e.g., 3001)
2. Or kill the process using port 3000:
   ```bash
   lsof -ti:3000 | xargs kill -9
   ```

### Socket.io Connection Failed

**Problem:** Real-time features not working

**Solution:**
1. Check browser console for errors
2. Make sure cookies are enabled
3. Try clearing browser cache and cookies
4. Check that JWT token is being set (in Network tab)

### File Upload Fails

**Problem:** "File upload failed"

**Solution:**
1. Check file size (max 10MB by default)
2. Verify file type is allowed (images, PDF, txt)
3. Ensure `uploads/` directory exists and is writable
4. Check MAX_FILE_SIZE in `.env`

### Video Call Not Working

**Problem:** Camera/microphone not accessible

**Solution:**
1. Grant browser permissions for camera/microphone
2. Use HTTPS in production (WebRTC requirement)
3. Check that both users are on compatible browsers
4. Ensure no other app is using the camera

## 🌐 Browser Compatibility

- ✅ Chrome/Edge 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ⚠️ Video calls require WebRTC support

## 🔒 Security Notes

For production deployment:

1. **Change secrets:** Update JWT_SECRET and SESSION_SECRET
2. **Use HTTPS:** Required for secure cookies and WebRTC
3. **Enable DB SSL:** Set DB_SSL=true in .env
4. **Rate limiting:** Already configured, adjust as needed
5. **File validation:** File types and sizes are validated
6. **Input sanitization:** Already implemented via express-validator

## 📚 Next Steps

1. **Customize the UI:** Edit `public/css/style.css`
2. **Add more features:** Group chat management, reactions, etc.
3. **Deploy:** Use platforms like Heroku, Railway, or AWS
4. **Add tests:** Unit and integration tests
5. **Performance:** Add Redis for session store and caching

## 💡 Tips for Demo/Portfolio

1. Open multiple browser windows to demonstrate real-time features
2. Use screen recording software to capture interactions
3. Take screenshots of key features for your portfolio
4. Prepare a script showing: login → search → chat → file share → video call
5. Highlight the architecture and code quality

## 📞 Support

For issues or questions:
1. Check the logs in `logs/` directory
2. Review the console output
3. Check browser console for client-side errors
4. Ensure all environment variables are set correctly

---

**Ready to chat!** 💬 Login and start exploring the features!
