let isLoginMode = true;
const API_URL = '';

document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
});

// Toast notification helper
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span>${message}</span>
    <span style="cursor:pointer; margin-left: 10px;" onclick="this.parentElement.remove()">&times;</span>
  `;
  container.appendChild(toast);
  
  setTimeout(() => toast.classList.add('active'), 10);
  
  setTimeout(() => {
    toast.classList.remove('active');
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

function setupEventListeners() {
  const toggleLink = document.getElementById('toggle-auth-link');
  toggleLink.addEventListener('click', toggleAuthMode);
  
  const form = document.getElementById('auth-form');
  form.addEventListener('submit', handleFormSubmit);
}

// Toggle UI between Login and Registration
function toggleAuthMode() {
  isLoginMode = !isLoginMode;
  
  const formTitle = document.getElementById('form-title');
  const formSubtitle = document.getElementById('form-subtitle');
  const nameGroup = document.getElementById('name-group');
  const roleGroup = document.getElementById('role-group');
  const submitBtnText = document.getElementById('submit-btn-text');
  const demoBox = document.getElementById('demo-credentials-box');
  
  const authNameInput = document.getElementById('auth-name');
  
  if (isLoginMode) {
    formTitle.textContent = 'Welcome Back';
    formSubtitle.innerHTML = `Don't have an account? <span class="auth-toggle-link" id="toggle-auth-link">Sign Up</span>`;
    nameGroup.style.display = 'none';
    authNameInput.removeAttribute('required');
    roleGroup.style.display = 'none';
    submitBtnText.textContent = 'Sign In';
    demoBox.style.display = 'block';
  } else {
    formTitle.textContent = 'Create Account';
    formSubtitle.innerHTML = `Already have an account? <span class="auth-toggle-link" id="toggle-auth-link">Sign In</span>`;
    nameGroup.style.display = 'block';
    authNameInput.setAttribute('required', 'true');
    roleGroup.style.display = 'block';
    submitBtnText.textContent = 'Register';
    demoBox.style.display = 'none';
  }
  
  // Re-attach listener to the newly generated link
  document.getElementById('toggle-auth-link').addEventListener('click', toggleAuthMode);
}

// Submit values to backend authentication endpoints
async function handleFormSubmit(e) {
  e.preventDefault();
  
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;
  
  let endpoint = `${API_URL}/api/auth/login`;
  let bodyData = { email, password };
  
  if (!isLoginMode) {
    endpoint = `${API_URL}/api/auth/register`;
    const name = document.getElementById('auth-name').value.trim();
    const role = document.getElementById('auth-role').value;
    bodyData = { name, email, password, role };
  }
  
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(bodyData)
    });
    
    const data = await res.json();
    
    if (!res.ok) {
      throw new Error(data.message || 'Authentication failed');
    }
    
    // Save Token & User in localStorage
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    
    showToast(isLoginMode ? 'Login successful!' : 'Account registered successfully!', 'success');
    
    // Redirect based on role
    setTimeout(() => {
      if (data.user.role === 'admin') {
        location.href = 'admin.html';
      } else {
        location.href = 'index.html';
      }
    }, 1000);
    
  } catch (err) {
    showToast(err.message, 'error');
  }
}
