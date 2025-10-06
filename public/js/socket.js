// Socket.io Connection Manager
let socket = null;

function initializeSocket() {
  const token = getCookie('token');

  if (!token) {
    console.error('No authentication token found');
    return;
  }

  socket = io({
    auth: {
      token: token,
    },
  });

  // Connection events
  socket.on('connect', () => {
    console.log('Connected to server');
  });

  socket.on('disconnect', () => {
    console.log('Disconnected from server');
  });

  socket.on('connect_error', error => {
    console.error('Connection error:', error);
    if (error.message.includes('Authentication')) {
      window.location.href = '/login';
    }
  });

  // User status events
  socket.on('user_status_changed', data => {
    handleUserStatusChange(data);
  });

  // Message events
  socket.on('new_message', data => {
    handleNewMessage(data);
  });

  // Typing events
  socket.on('user_typing', data => {
    handleUserTyping(data);
  });

  socket.on('user_stopped_typing', data => {
    handleUserStoppedTyping(data);
  });

  // Read receipt events
  socket.on('messages_read', data => {
    handleMessagesRead(data);
  });

  // WebRTC events
  socket.on('incoming_call', data => {
    handleIncomingCall(data);
  });

  socket.on('call_accepted', data => {
    handleCallAccepted(data);
  });

  socket.on('call_rejected', data => {
    handleCallRejected(data);
  });

  socket.on('ice_candidate', data => {
    handleIceCandidate(data);
  });

  socket.on('call_ended', data => {
    handleCallEnded(data);
  });

  return socket;
}

function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
  return null;
}

function emitTypingStart(roomId) {
  if (socket) {
    socket.emit('typing_start', { roomId });
  }
}

function emitTypingStop(roomId) {
  if (socket) {
    socket.emit('typing_stop', { roomId });
  }
}

function emitMarkRead(roomId) {
  if (socket) {
    socket.emit('mark_read', { roomId });
  }
}

function joinRoom(roomId) {
  if (socket) {
    socket.emit('join_room', { roomId });
  }
}

function leaveRoom(roomId) {
  if (socket) {
    socket.emit('leave_room', { roomId });
  }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    initializeSocket,
    emitTypingStart,
    emitTypingStop,
    emitMarkRead,
    joinRoom,
    leaveRoom,
  };
}
