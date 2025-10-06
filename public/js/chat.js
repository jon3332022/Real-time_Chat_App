// Main Chat Application JavaScript
let currentRoom = null;
let rooms = [];
let typingTimeout = null;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  // Initialize Socket.io
  initializeSocket();

  // Load initial data
  loadRooms();

  // Setup event listeners
  setupEventListeners();
});

function setupEventListeners() {
  // Logout button
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogout);
  }

  // User search
  const searchInput = document.getElementById('search-users');
  if (searchInput) {
    searchInput.addEventListener('input', debounce(handleSearch, 300));
    searchInput.addEventListener('focus', () => {
      const results = document.getElementById('search-results');
      if (results.children.length > 0) {
        results.style.display = 'block';
      }
    });
  }

  // Close search results when clicking outside
  document.addEventListener('click', e => {
    const searchBar = document.querySelector('.search-bar');
    const searchResults = document.getElementById('search-results');
    if (searchBar && !searchBar.contains(e.target)) {
      searchResults.style.display = 'none';
    }
  });

  // Message form
  const messageForm = document.getElementById('message-form');
  if (messageForm) {
    messageForm.addEventListener('submit', handleSendMessage);
  }

  // Message input - typing indicator
  const messageInput = document.getElementById('message-input');
  if (messageInput) {
    messageInput.addEventListener('input', handleTyping);
    messageInput.addEventListener('input', () => {
      const sendBtn = document.getElementById('send-btn');
      sendBtn.disabled = messageInput.value.trim().length === 0;
    });
  }

  // File upload
  const attachBtn = document.getElementById('attach-file-btn');
  const fileInput = document.getElementById('file-input');
  const removeFileBtn = document.getElementById('remove-file-btn');

  if (attachBtn && fileInput) {
    attachBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileSelect);
  }

  if (removeFileBtn) {
    removeFileBtn.addEventListener('click', handleRemoveFile);
  }

  // Video call button
  const videoCallBtn = document.getElementById('video-call-btn');
  if (videoCallBtn) {
    videoCallBtn.addEventListener('click', handleStartVideoCall);
  }
}

async function loadRooms() {
  try {
    const response = await fetch('/api/chat/rooms', {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to load rooms');
    }

    const data = await response.json();
    rooms = data.data;

    renderChatList(rooms);
  } catch (error) {
    console.error('Error loading rooms:', error);
    showError('Failed to load chats');
  }
}

function renderChatList(roomList) {
  const chatListEl = document.getElementById('chat-list');
  
  if (roomList.length === 0) {
    chatListEl.innerHTML = '<div class="loading">No chats yet. Search for users to start chatting!</div>';
    return;
  }

  chatListEl.innerHTML = roomList
    .map(room => {
      const isOnline = room.type === 'direct' && 
        room.members?.some(m => m.id !== window.currentUser.id && m.isOnline);
      
      const lastMessageText = room.lastMessage 
        ? (room.lastMessage.type === 'file' 
          ? '📎 File' 
          : room.lastMessage.content)
        : 'No messages yet';
      
      const lastMessageTime = room.lastMessage 
        ? formatTime(room.lastMessage.createdAt) 
        : '';

      return `
        <div class="chat-item" data-room-id="${room.id}" onclick="selectRoom('${room.id}')">
          <div class="chat-avatar">
            ${room.displayAvatar 
              ? `<img src="${room.displayAvatar}" alt="${room.displayName}">` 
              : `<div class="avatar-placeholder">${room.displayName.charAt(0).toUpperCase()}</div>`
            }
            ${isOnline ? '<div class="online-indicator"></div>' : ''}
          </div>
          <div class="chat-info">
            <div class="chat-header-row">
              <span class="chat-name">${escapeHtml(room.displayName || room.name)}</span>
              <span class="chat-time">${lastMessageTime}</span>
            </div>
            <div class="chat-last-message">
              <span>${escapeHtml(lastMessageText)}</span>
              ${room.unreadCount > 0 ? `<span class="unread-badge">${room.unreadCount}</span>` : ''}
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

async function selectRoom(roomId) {
  try {
    // Leave previous room
    if (currentRoom) {
      leaveRoom(currentRoom.id);
    }

    // Mark as active in UI
    document.querySelectorAll('.chat-item').forEach(item => {
      item.classList.remove('active');
    });
    const chatItem = document.querySelector(`[data-room-id="${roomId}"]`);
    if (chatItem) {
      chatItem.classList.add('active');
    }

    // Fetch room details
    const response = await fetch(`/api/chat/rooms/${roomId}`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to load room');
    }

    const data = await response.json();
    currentRoom = data.data;

    // Join room via socket
    joinRoom(roomId);

    // Load messages
    await loadMessages(roomId);

    // Update UI
    showChatWindow();
    updateChatHeader(currentRoom);

    // Mark as read
    emitMarkRead(roomId);
    await markAsRead(roomId);
  } catch (error) {
    console.error('Error selecting room:', error);
    showError('Failed to load chat');
  }
}

async function loadMessages(roomId) {
  try {
    const response = await fetch(`/api/chat/rooms/${roomId}/messages?limit=50`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to load messages');
    }

    const data = await response.json();
    const messages = data.data;

    renderMessages(messages);
    scrollToBottom();
  } catch (error) {
    console.error('Error loading messages:', error);
  }
}

function renderMessages(messages) {
  const messagesEl = document.getElementById('messages');
  
  if (messages.length === 0) {
    messagesEl.innerHTML = '<div class="loading">No messages yet. Start the conversation!</div>';
    return;
  }

  messagesEl.innerHTML = messages.map(msg => createMessageHTML(msg)).join('');
}

function createMessageHTML(message) {
  const isOwn = message.senderId === window.currentUser.id;
  const senderName = message.sender?.username || 'Unknown';
  const avatar = message.sender?.avatar;

  return `
    <div class="message ${isOwn ? 'own-message' : ''}" data-message-id="${message.id}">
      <div class="message-avatar">
        ${avatar 
          ? `<img src="${avatar}" alt="${senderName}">` 
          : `<div class="avatar-placeholder">${senderName.charAt(0).toUpperCase()}</div>`
        }
      </div>
      <div class="message-content">
        ${!isOwn ? `<div class="message-sender">${escapeHtml(senderName)}</div>` : ''}
        <div class="message-bubble">
          ${escapeHtml(message.content)}
          ${message.attachments && message.attachments.length > 0 
            ? message.attachments.map(att => createAttachmentHTML(att)).join('') 
            : ''
          }
        </div>
        <div class="message-time">${formatTime(message.createdAt)}</div>
      </div>
    </div>
  `;
}

function createAttachmentHTML(attachment) {
  const isImage = attachment.mimeType.startsWith('image/');
  
  if (isImage) {
    return `
      <div class="message-file">
        <img src="/api/chat/files/${attachment.id}" alt="${attachment.originalName}">
      </div>
    `;
  }
  
  return `
    <div class="message-file">
      <a href="/api/chat/files/${attachment.id}" download="${attachment.originalName}">
        📎 ${attachment.originalName}
      </a>
    </div>
  `;
}

function updateChatHeader(room) {
  const chatName = document.getElementById('chat-name');
  const chatStatus = document.getElementById('chat-status');
  const chatAvatar = document.getElementById('chat-avatar');

  chatName.textContent = room.displayName || room.name;

  if (room.type === 'direct') {
    const otherUser = room.members.find(m => m.id !== window.currentUser.id);
    if (otherUser) {
      chatStatus.textContent = otherUser.isOnline ? 'Online' : `Last seen ${formatTime(otherUser.lastSeen)}`;
      chatStatus.style.color = otherUser.isOnline ? 'var(--success-color)' : 'var(--text-secondary)';
      
      if (otherUser.avatar) {
        chatAvatar.innerHTML = `<img src="${otherUser.avatar}" alt="${otherUser.username}">`;
      } else {
        chatAvatar.innerHTML = `<div class="avatar-placeholder">${otherUser.username.charAt(0).toUpperCase()}</div>`;
      }
    }
  } else {
    chatStatus.textContent = `${room.members.length} members`;
    chatAvatar.innerHTML = `<div class="avatar-placeholder">${room.name.charAt(0).toUpperCase()}</div>`;
  }
}

function showChatWindow() {
  document.getElementById('empty-state').style.display = 'none';
  document.getElementById('chat-window').style.display = 'flex';
}

async function handleSendMessage(e) {
  e.preventDefault();

  if (!currentRoom) return;

  const messageInput = document.getElementById('message-input');
  const content = messageInput.value.trim();

  if (!content) return;

  try {
    const response = await fetch('/api/chat/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        content,
        roomId: currentRoom.id,
        type: 'text',
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to send message');
    }

    // Clear input
    messageInput.value = '';
    document.getElementById('send-btn').disabled = true;

    // Stop typing indicator
    emitTypingStop(currentRoom.id);
  } catch (error) {
    console.error('Error sending message:', error);
    showError('Failed to send message');
  }
}

function handleTyping() {
  if (!currentRoom) return;

  emitTypingStart(currentRoom.id);

  // Clear previous timeout
  if (typingTimeout) {
    clearTimeout(typingTimeout);
  }

  // Set timeout to stop typing
  typingTimeout = setTimeout(() => {
    emitTypingStop(currentRoom.id);
  }, 2000);
}

async function handleSearch(e) {
  const query = e.target.value.trim();
  const searchResults = document.getElementById('search-results');

  if (query.length < 2) {
    searchResults.style.display = 'none';
    return;
  }

  try {
    const response = await fetch(`/api/chat/users/search?q=${encodeURIComponent(query)}`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Search failed');
    }

    const data = await response.json();
    const users = data.data;

    if (users.length === 0) {
      searchResults.innerHTML = '<div class="search-result-item">No users found</div>';
    } else {
      searchResults.innerHTML = users
        .map(user => `
          <div class="search-result-item" onclick="startDirectChat('${user.id}')">
            <div class="search-result-avatar">
              ${user.avatar 
                ? `<img src="${user.avatar}" alt="${user.username}">` 
                : `<div class="avatar-placeholder">${user.username.charAt(0).toUpperCase()}</div>`
              }
            </div>
            <div class="search-result-info">
              <h4>${escapeHtml(user.username)}</h4>
              <p>${escapeHtml(user.email)}</p>
            </div>
          </div>
        `)
        .join('');
    }

    searchResults.style.display = 'block';
  } catch (error) {
    console.error('Search error:', error);
  }
}

async function startDirectChat(userId) {
  try {
    const response = await fetch('/api/chat/rooms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        type: 'direct',
        memberIds: [userId],
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to create chat');
    }

    const data = await response.json();
    const room = data.data;

    // Clear search
    document.getElementById('search-users').value = '';
    document.getElementById('search-results').style.display = 'none';

    // Reload rooms and select new room
    await loadRooms();
    await selectRoom(room.id);
  } catch (error) {
    console.error('Error starting chat:', error);
    showError('Failed to start chat');
  }
}

async function handleFileSelect(e) {
  const file = e.target.files[0];
  
  if (!file) return;

  if (!currentRoom) {
    showError('Please select a chat first');
    return;
  }

  // Show file preview
  const filePreview = document.getElementById('file-preview');
  const fileName = filePreview.querySelector('.file-name');
  fileName.textContent = file.name;
  filePreview.style.display = 'block';

  // Upload file
  await uploadFile(file);
}

function handleRemoveFile() {
  const fileInput = document.getElementById('file-input');
  const filePreview = document.getElementById('file-preview');
  
  fileInput.value = '';
  filePreview.style.display = 'none';
}

async function uploadFile(file) {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('roomId', currentRoom.id);

    const response = await fetch('/api/chat/upload', {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('File upload failed');
    }

    // Clear file input
    handleRemoveFile();
  } catch (error) {
    console.error('Error uploading file:', error);
    showError('Failed to upload file');
  }
}

async function handleStartVideoCall() {
  if (!currentRoom) return;

  if (currentRoom.type !== 'direct') {
    showError('Video calls are only available in direct chats');
    return;
  }

  const otherUser = currentRoom.members.find(m => m.id !== window.currentUser.id);
  if (otherUser) {
    startCall(otherUser.id, currentRoom.id);
  }
}

async function handleLogout() {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });

    window.location.href = '/login';
  } catch (error) {
    console.error('Logout error:', error);
    window.location.href = '/login';
  }
}

async function markAsRead(roomId) {
  try {
    await fetch(`/api/chat/rooms/${roomId}/read`, {
      method: 'POST',
      credentials: 'include',
    });
  } catch (error) {
    console.error('Error marking as read:', error);
  }
}

// Socket event handlers
function handleNewMessage(data) {
  const { message, roomId } = data;

  // Add message to UI if in current room
  if (currentRoom && currentRoom.id === roomId) {
    const messagesEl = document.getElementById('messages');
    const loadingMsg = messagesEl.querySelector('.loading');
    if (loadingMsg) {
      messagesEl.innerHTML = '';
    }
    
    messagesEl.insertAdjacentHTML('beforeend', createMessageHTML(message));
    scrollToBottom();

    // Mark as read
    if (message.senderId !== window.currentUser.id) {
      emitMarkRead(roomId);
      markAsRead(roomId);
    }
  }

  // Update room list
  loadRooms();
}

function handleUserStatusChange(data) {
  const { userId, isOnline } = data;

  // Update chat header if viewing this user's chat
  if (currentRoom && currentRoom.type === 'direct') {
    const otherUser = currentRoom.members.find(m => m.id === userId);
    if (otherUser) {
      otherUser.isOnline = isOnline;
      updateChatHeader(currentRoom);
    }
  }

  // Update room list
  loadRooms();
}

function handleUserTyping(data) {
  const { roomId, username } = data;

  if (currentRoom && currentRoom.id === roomId) {
    const typingIndicator = document.getElementById('typing-indicator');
    const typingText = typingIndicator.querySelector('.typing-text');
    typingText.textContent = `${username} is typing...`;
    typingIndicator.style.display = 'flex';
  }
}

function handleUserStoppedTyping(data) {
  const { roomId } = data;

  if (currentRoom && currentRoom.id === roomId) {
    const typingIndicator = document.getElementById('typing-indicator');
    typingIndicator.style.display = 'none';
  }
}

function handleMessagesRead(data) {
  // Update read receipts if needed
  console.log('Messages read:', data);
}

// Utility functions
function formatTime(timestamp) {
  if (!timestamp) return '';
  
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString();
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

function scrollToBottom() {
  const container = document.getElementById('messages-container');
  container.scrollTop = container.scrollHeight;
}

function showError(message) {
  // Simple alert for now - could be replaced with a toast notification
  alert(message);
}
