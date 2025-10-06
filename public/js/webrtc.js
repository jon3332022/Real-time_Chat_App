// WebRTC Manager
let localStream = null;
let remoteStream = null;
let peerConnection = null;
let currentCallUserId = null;

const configuration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

async function startCall(userId, roomId) {
  try {
    currentCallUserId = userId;

    // Get local media stream
    localStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });

    // Display local video
    const localVideo = document.getElementById('local-video');
    localVideo.srcObject = localStream;

    // Show video call modal
    showVideoCallModal();
    updateCallStatus('Calling...', false);

    // Create peer connection
    peerConnection = new RTCPeerConnection(configuration);

    // Add local tracks to peer connection
    localStream.getTracks().forEach(track => {
      peerConnection.addTrack(track, localStream);
    });

    // Handle ICE candidates
    peerConnection.onicecandidate = event => {
      if (event.candidate) {
        socket.emit('ice_candidate', {
          targetUserId: userId,
          candidate: event.candidate,
        });
      }
    };

    // Handle remote stream
    peerConnection.ontrack = event => {
      if (!remoteStream) {
        remoteStream = new MediaStream();
        const remoteVideo = document.getElementById('remote-video');
        remoteVideo.srcObject = remoteStream;
      }
      remoteStream.addTrack(event.track);
      updateCallStatus('', true);
    };

    // Create and send offer
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    socket.emit('call_user', {
      targetUserId: userId,
      offer: offer,
      roomId: roomId,
    });
  } catch (error) {
    console.error('Error starting call:', error);
    alert('Failed to start call. Please check your camera and microphone permissions.');
    endCall();
  }
}

async function acceptCall(callerId, offer) {
  try {
    currentCallUserId = callerId;

    // Get local media stream
    localStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });

    // Display local video
    const localVideo = document.getElementById('local-video');
    localVideo.srcObject = localStream;

    // Show video call modal
    showVideoCallModal();
    updateCallStatus('Connecting...', false);

    // Create peer connection
    peerConnection = new RTCPeerConnection(configuration);

    // Add local tracks
    localStream.getTracks().forEach(track => {
      peerConnection.addTrack(track, localStream);
    });

    // Handle ICE candidates
    peerConnection.onicecandidate = event => {
      if (event.candidate) {
        socket.emit('ice_candidate', {
          targetUserId: callerId,
          candidate: event.candidate,
        });
      }
    };

    // Handle remote stream
    peerConnection.ontrack = event => {
      if (!remoteStream) {
        remoteStream = new MediaStream();
        const remoteVideo = document.getElementById('remote-video');
        remoteVideo.srcObject = remoteStream;
      }
      remoteStream.addTrack(event.track);
      updateCallStatus('', true);
    };

    // Set remote description and create answer
    await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    socket.emit('call_accepted', {
      callerId: callerId,
      answer: answer,
    });

    hideIncomingCallNotification();
  } catch (error) {
    console.error('Error accepting call:', error);
    alert('Failed to accept call. Please check your camera and microphone permissions.');
    endCall();
  }
}

function rejectCall(callerId) {
  socket.emit('call_rejected', { callerId });
  hideIncomingCallNotification();
}

function endCall() {
  // Stop all tracks
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
    localStream = null;
  }

  if (remoteStream) {
    remoteStream.getTracks().forEach(track => track.stop());
    remoteStream = null;
  }

  // Close peer connection
  if (peerConnection) {
    peerConnection.close();
    peerConnection = null;
  }

  // Notify other user
  if (currentCallUserId) {
    socket.emit('end_call', { targetUserId: currentCallUserId });
    currentCallUserId = null;
  }

  // Hide modal
  hideVideoCallModal();
}

function toggleMute() {
  if (localStream) {
    const audioTrack = localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      const muteBtn = document.getElementById('mute-btn');
      if (audioTrack.enabled) {
        muteBtn.classList.remove('muted');
      } else {
        muteBtn.classList.add('muted');
      }
    }
  }
}

function toggleVideo() {
  if (localStream) {
    const videoTrack = localStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      const videoBtn = document.getElementById('toggle-video-btn');
      if (videoTrack.enabled) {
        videoBtn.classList.remove('video-off');
      } else {
        videoBtn.classList.add('video-off');
      }
    }
  }
}

function showVideoCallModal() {
  const modal = document.getElementById('video-call-modal');
  modal.style.display = 'block';
}

function hideVideoCallModal() {
  const modal = document.getElementById('video-call-modal');
  modal.style.display = 'none';

  // Clear video elements
  const localVideo = document.getElementById('local-video');
  const remoteVideo = document.getElementById('remote-video');
  localVideo.srcObject = null;
  remoteVideo.srcObject = null;
}

function updateCallStatus(text, hideStatus) {
  const callStatus = document.getElementById('call-status');
  const callStatusText = document.getElementById('call-status-text');

  if (hideStatus) {
    callStatus.style.display = 'none';
  } else {
    callStatus.style.display = 'flex';
    callStatusText.textContent = text;
  }
}

function showIncomingCallNotification(callerName, callerAvatar) {
  const notification = document.getElementById('incoming-call-notification');
  const callerNameEl = document.getElementById('caller-name');

  callerNameEl.textContent = callerName;
  notification.style.display = 'block';
}

function hideIncomingCallNotification() {
  const notification = document.getElementById('incoming-call-notification');
  notification.style.display = 'none';
}

// Event handlers called from socket.js
function handleIncomingCall(data) {
  const { callerId, callerName, callerAvatar, offer } = data;
  showIncomingCallNotification(callerName, callerAvatar);

  // Store offer for when user accepts
  window.pendingCallOffer = offer;
  window.pendingCallerId = callerId;
}

function handleCallAccepted(data) {
  const { answer } = data;
  if (peerConnection) {
    peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
  }
}

function handleCallRejected() {
  alert('Call was rejected');
  endCall();
}

function handleIceCandidate(data) {
  const { candidate } = data;
  if (peerConnection) {
    peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
  }
}

function handleCallEnded() {
  endCall();
}

// Initialize event listeners
document.addEventListener('DOMContentLoaded', () => {
  // Video call controls
  const muteBtn = document.getElementById('mute-btn');
  const toggleVideoBtn = document.getElementById('toggle-video-btn');
  const endCallBtn = document.getElementById('end-call-btn');
  const closeCallBtn = document.getElementById('close-call-btn');
  const acceptCallBtn = document.getElementById('accept-call-btn');
  const rejectCallBtn = document.getElementById('reject-call-btn');

  if (muteBtn) muteBtn.addEventListener('click', toggleMute);
  if (toggleVideoBtn) toggleVideoBtn.addEventListener('click', toggleVideo);
  if (endCallBtn) endCallBtn.addEventListener('click', endCall);
  if (closeCallBtn) closeCallBtn.addEventListener('click', endCall);

  if (acceptCallBtn) {
    acceptCallBtn.addEventListener('click', () => {
      acceptCall(window.pendingCallerId, window.pendingCallOffer);
    });
  }

  if (rejectCallBtn) {
    rejectCallBtn.addEventListener('click', () => {
      rejectCall(window.pendingCallerId);
    });
  }

  // Close modal on overlay click
  const modalOverlay = document.getElementById('modal-overlay');
  if (modalOverlay) {
    modalOverlay.addEventListener('click', () => {
      // Don't close if in active call
      if (!remoteStream) {
        endCall();
      }
    });
  }
});
