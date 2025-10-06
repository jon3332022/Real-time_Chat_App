// Authentication Page JavaScript
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const errorMessage = document.getElementById('error-message');

  // Handle login
  if (loginForm) {
    loginForm.addEventListener('submit', async e => {
      e.preventDefault();
      await handleLogin();
    });
  }

  // Handle registration
  if (registerForm) {
    registerForm.addEventListener('submit', async e => {
      e.preventDefault();
      await handleRegister();
    });
  }

  async function handleLogin() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const submitBtn = loginForm.querySelector('button[type="submit"]');

    hideError();
    setLoading(submitBtn, true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      // Redirect to chat
      window.location.href = '/chat';
    } catch (error) {
      showError(error.message);
      setLoading(submitBtn, false);
    }
  }

  async function handleRegister() {
    const username = document.getElementById('username').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const submitBtn = registerForm.querySelector('button[type="submit"]');

    hideError();
    setLoading(submitBtn, true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      // Redirect to chat
      window.location.href = '/chat';
    } catch (error) {
      showError(error.message);
      setLoading(submitBtn, false);
    }
  }

  function showError(message) {
    if (errorMessage) {
      errorMessage.textContent = message;
      errorMessage.style.display = 'block';
    }
  }

  function hideError() {
    if (errorMessage) {
      errorMessage.style.display = 'none';
    }
  }

  function setLoading(button, loading) {
    const btnText = button.querySelector('.btn-text');
    const btnLoader = button.querySelector('.btn-loader');

    if (loading) {
      btnText.style.display = 'none';
      btnLoader.style.display = 'block';
      button.disabled = true;
    } else {
      btnText.style.display = 'block';
      btnLoader.style.display = 'none';
      button.disabled = false;
    }
  }
});
