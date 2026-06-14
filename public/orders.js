const API_URL = '';
let currentUser = null;

document.addEventListener('DOMContentLoaded', () => {
  checkUserAuth();
  loadUserOrders();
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

// Clear user authorization status guard
function checkUserAuth() {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  
  if (!token || !userStr) {
    alert('Access Denied. Please sign in.');
    location.href = 'login.html';
    return;
  }
  
  currentUser = JSON.parse(userStr);
  
  // Custom welcome
  document.getElementById('welcome-message').textContent = `Track your purchases and view live order updates for ${currentUser.name}.`;
  
  // Render user info in header
  const authSection = document.getElementById('auth-section');
  authSection.innerHTML = `
    <div class="user-menu">
      <span class="username-display">Hello, ${currentUser.name}</span>
      <button class="btn-header-auth" id="logout-btn">Log Out</button>
    </div>
  `;
  
  document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    location.href = 'index.html';
  });
  
  if (currentUser.role === 'admin') {
    document.getElementById('nav-admin').style.display = 'block';
  }
}

// Fetch user orders list from backend API
async function loadUserOrders() {
  const token = localStorage.getItem('token');
  const container = document.getElementById('orders-list-container');
  
  try {
    const res = await fetch(`${API_URL}/api/orders`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!res.ok) throw new Error('Failed to load orders');
    
    const orders = await res.json();
    container.innerHTML = '';
    
    if (orders.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 4rem 0;">
          <p style="color: var(--text-muted); font-size: 1.15rem; margin-bottom: 1.5rem;">You have not placed any orders yet.</p>
          <button class="btn-primary" onclick="location.href='index.html'">Browse Catalog</button>
        </div>
      `;
      return;
    }
    
    orders.forEach(order => {
      container.appendChild(createOrderCard(order));
    });
    
  } catch (err) {
    container.innerHTML = `<div style="text-align: center; color: var(--danger); padding: 4rem 0;">${err.message}</div>`;
    showToast(err.message, 'error');
  }
}

// Build an order card with stepper nodes
function createOrderCard(order) {
  const card = document.createElement('div');
  card.className = 'order-tracking-card';
  
  const dateStr = new Date(order.createdAt).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
  
  // Stepper calculations
  let step1Class = 'completed'; // Order Placed is always completed
  let step2Class = '';
  let step3Class = '';
  let activeLinePercent = '0%';
  
  if (order.status === 'pending') {
    step2Class = 'active';
    activeLinePercent = '10%';
  } else if (order.status === 'shipped') {
    step1Class = 'completed';
    step2Class = 'completed';
    step3Class = 'active';
    activeLinePercent = '50%';
  } else if (order.status === 'delivered') {
    step1Class = 'completed';
    step2Class = 'completed';
    step3Class = 'completed';
    activeLinePercent = '100%';
  }
  
  // Create product items breakdown
  const itemsBreakdownHTML = order.items.map(item => `
    <div style="display:flex; justify-content:space-between; margin-bottom: 0.5rem; font-size: 0.95rem;">
      <span style="color: var(--text-secondary);">${item.name} <strong style="color:var(--text-primary);">x${item.qty}</strong></span>
      <span style="font-weight: 600;">$${(item.price * item.qty).toFixed(2)}</span>
    </div>
  `).join('');
  
  card.innerHTML = `
    <div class="tracking-header">
      <div>
        <div style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-muted); margin-bottom: 0.25rem;">Order Number</div>
        <div class="tracking-id">${order._id}</div>
      </div>
      <div style="text-align: right;">
        <div style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-muted); margin-bottom: 0.25rem;">Date Placed</div>
        <div class="tracking-date">${dateStr}</div>
      </div>
    </div>
    
    <!-- Visual Stepper Progress Bar -->
    <div class="stepper-container">
      <div class="stepper-line"></div>
      <div class="stepper-line-active" style="width: ${activeLinePercent}"></div>
      
      <div class="stepper-step ${step1Class}">
        <div class="step-indicator">✓</div>
        <span class="step-label">Order Placed</span>
      </div>
      
      <div class="stepper-step ${step2Class}">
        <div class="step-indicator">${order.status === 'pending' ? '•' : '✓'}</div>
        <span class="step-label">Shipped</span>
      </div>
      
      <div class="stepper-step ${step3Class}">
        <div class="step-indicator">${order.status === 'shipped' ? '•' : '✓'}</div>
        <span class="step-label">Delivered</span>
      </div>
    </div>

    <!-- Details and summary -->
    <div style="display: grid; grid-template-columns: 1.2fr 1fr; gap: 2rem; margin-top: 2rem; border-top: 1px solid var(--border-color); padding-top: 1.5rem;">
      <div>
        <h3 style="font-size: 1rem; font-weight: 700; margin-bottom: 0.75rem; color: var(--text-primary)">Shipping Address</h3>
        <p style="font-size: 0.95rem; color: var(--text-secondary); line-height: 1.5;">
          <strong>${order.shipping.name}</strong><br>
          ${order.shipping.address}<br>
          ${order.shipping.city}, ${order.shipping.zip}
        </p>
      </div>
      
      <div>
        <h3 style="font-size: 1rem; font-weight: 700; margin-bottom: 0.75rem; color: var(--text-primary)">Order Summary</h3>
        <div class="order-items-breakdown" style="background: var(--bg-surface-elevated); border-radius: 12px; padding: 1rem; border: 1px solid var(--border-color);">
          ${itemsBreakdownHTML}
          <div style="display:flex; justify-content:space-between; margin-top:0.75rem; border-top: 1px solid var(--border-color); padding-top:0.75rem; font-weight: 800; font-size:1.05rem;">
            <span>Total Price</span>
            <span style="color: var(--accent-cyan);">$${order.total.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  `;
  
  return card;
}
