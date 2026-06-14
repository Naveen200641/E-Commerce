const API_URL = '';
let currentUser = null;
let allProducts = [];
let allOrders = [];

document.addEventListener('DOMContentLoaded', () => {
  checkAdminAuth();
  setupTabListeners();
  loadDashboardData();
  setupModalListeners();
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

// Check admin role security clearance
function checkAdminAuth() {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  
  if (!token || !userStr) {
    alert('Access Denied. Please login.');
    location.href = 'login.html';
    return;
  }
  
  currentUser = JSON.parse(userStr);
  if (currentUser.role !== 'admin') {
    alert('Access Denied. Administrator privileges required.');
    location.href = 'index.html';
    return;
  }
  
  // Render user menu in header
  const authSection = document.getElementById('auth-section');
  authSection.innerHTML = `
    <div class="user-menu">
      <span class="username-display">Admin: ${currentUser.name}</span>
      <button class="btn-header-auth" id="logout-btn">Log Out</button>
    </div>
  `;
  
  document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    location.href = 'index.html';
  });
}

// Load statistics, products inventory, and orders list
async function loadDashboardData() {
  const token = localStorage.getItem('token');
  try {
    // 1. Fetch products
    const prodRes = await fetch(`${API_URL}/api/products`);
    if (!prodRes.ok) throw new Error('Could not load products');
    allProducts = await prodRes.json();
    
    // 2. Fetch orders
    const ordRes = await fetch(`${API_URL}/api/orders`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!ordRes.ok) throw new Error('Could not load orders');
    allOrders = await ordRes.json();
    
    // Update overview numbers
    calculateStats();
    
    // Render tables
    renderProductsTable();
    renderOrdersTable();
    
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Calculate total sales revenue and orders status counts
function calculateStats() {
  document.getElementById('stat-products-count').textContent = allProducts.length;
  document.getElementById('stat-orders-count').textContent = allOrders.length;
  
  const deliveredOrders = allOrders.filter(o => o.status === 'delivered');
  document.getElementById('stat-orders-delivered').textContent = deliveredOrders.length;
  
  const totalRev = allOrders
    .filter(o => o.status === 'delivered')
    .reduce((sum, order) => sum + order.total, 0);
  
  document.getElementById('stat-revenue').textContent = `$${totalRev.toFixed(2)}`;
}

// Render Products list into administrative table
function renderProductsTable() {
  const tbody = document.getElementById('admin-products-table-body');
  tbody.innerHTML = '';
  
  if (allProducts.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted);">No products registered yet.</td></tr>`;
    return;
  }
  
  allProducts.forEach(p => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><img src="${p.image || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=80'}" alt="${p.name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px; border: 1px solid var(--border-color);"></td>
      <td style="font-weight: 700;">${p.name}</td>
      <td>${p.category}</td>
      <td style="text-align: right; font-weight: 600; color: var(--accent-cyan);">$${p.price.toFixed(2)}</td>
      <td style="text-align: right; font-weight: 600; color: ${p.stock <= 5 ? 'var(--danger)' : 'var(--text-primary)'}">${p.stock} units</td>
      <td style="text-align: right; color: var(--warning); font-weight: 700;">★ ${p.rating.toFixed(1)}</td>
      <td style="text-align: center;">
        <div class="action-buttons" style="justify-content: center;">
          <button class="btn-action btn-edit" onclick="openEditProductModal('${p._id}')">Edit</button>
          <button class="btn-action btn-delete" onclick="handleDeleteProduct('${p._id}')">Delete</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Render Global orders list in administrative table
function renderOrdersTable() {
  const tbody = document.getElementById('admin-orders-table-body');
  tbody.innerHTML = '';
  
  if (allOrders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted);">No customer orders placed yet.</td></tr>`;
    return;
  }
  
  allOrders.forEach(o => {
    const dateStr = new Date(o.createdAt).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    
    const itemsStr = o.items.map(item => `${item.name} (${item.qty})`).join(', ');
    
    // Status options selector
    const statusSelect = `
      <select class="select-filter" style="padding: 0.4rem 0.8rem; width: auto; font-size: 0.85rem;" onchange="handleStatusChange('${o._id}', this.value)">
        <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>Pending</option>
        <option value="shipped" ${o.status === 'shipped' ? 'selected' : ''}>Shipped</option>
        <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>Delivered</option>
      </select>
    `;
    
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="font-weight: 700; font-size: 0.85rem; color: var(--text-muted);">${o._id}</td>
      <td>
        <div style="font-weight: 600;">${o.shipping.name}</div>
        <div style="font-size:0.75rem; color: var(--text-muted);">${o.user.name} (${o.user.id})</div>
      </td>
      <td style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${itemsStr}</td>
      <td>${dateStr}</td>
      <td style="text-align: right; font-weight: 700; color: var(--accent-cyan);">$${o.total.toFixed(2)}</td>
      <td><span class="status-pill status-${o.status}">${o.status}</span></td>
      <td style="text-align: center;">${statusSelect}</td>
    `;
    tbody.appendChild(tr);
  });
}

// Navigation Tab switcher
function setupTabListeners() {
  const prodBtn = document.getElementById('tab-products-btn');
  const ordBtn = document.getElementById('tab-orders-btn');
  
  const prodSec = document.getElementById('tab-products-content');
  const ordSec = document.getElementById('tab-orders-content');
  
  prodBtn.addEventListener('click', () => {
    prodBtn.classList.add('active');
    ordBtn.classList.remove('active');
    prodSec.style.display = 'block';
    ordSec.style.display = 'none';
  });
  
  ordBtn.addEventListener('click', () => {
    ordBtn.classList.add('active');
    prodBtn.classList.remove('active');
    ordSec.style.display = 'block';
    prodSec.style.display = 'none';
  });
}

// Modal listener togglers
function setupModalListeners() {
  const modal = document.getElementById('product-modal');
  const addBtn = document.getElementById('btn-open-add-product');
  const closeBtn = document.getElementById('close-product-modal');
  const cancelBtn = document.getElementById('cancel-product-modal');
  
  addBtn.addEventListener('click', () => {
    document.getElementById('product-modal-title').textContent = 'Add New Product';
    document.getElementById('product-form').reset();
    document.getElementById('product-id').value = '';
    modal.classList.add('active');
  });
  
  const closeModal = () => modal.classList.remove('active');
  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  
  document.getElementById('product-form').addEventListener('submit', handleProductSubmit);
}

// Open modal containing existing information
window.openEditProductModal = function(productId) {
  const p = allProducts.find(item => item._id === productId);
  if (!p) return;
  
  document.getElementById('product-modal-title').textContent = 'Edit Product Details';
  document.getElementById('product-id').value = p._id;
  document.getElementById('product-name').value = p.name;
  document.getElementById('product-description').value = p.description;
  document.getElementById('product-price').value = p.price;
  document.getElementById('product-stock').value = p.stock;
  document.getElementById('product-category').value = p.category;
  document.getElementById('product-rating').value = p.rating;
  document.getElementById('product-image').value = p.image;
  
  document.getElementById('product-modal').classList.add('active');
};

// Handle adding or editing product data
async function handleProductSubmit(e) {
  e.preventDefault();
  const token = localStorage.getItem('token');
  
  const productId = document.getElementById('product-id').value;
  const isEditing = !!productId;
  
  const payload = {
    name: document.getElementById('product-name').value.trim(),
    description: document.getElementById('product-description').value.trim(),
    price: parseFloat(document.getElementById('product-price').value),
    stock: parseInt(document.getElementById('product-stock').value),
    category: document.getElementById('product-category').value,
    rating: parseFloat(document.getElementById('product-rating').value || 4.5),
    image: document.getElementById('product-image').value.trim()
  };
  
  const endpoint = isEditing ? `${API_URL}/api/products/${productId}` : `${API_URL}/api/products`;
  const method = isEditing ? 'PUT' : 'POST';
  
  try {
    const res = await fetch(endpoint, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });
    
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || 'Failed to save product');
    }
    
    showToast(isEditing ? 'Product updated!' : 'Product added successfully!', 'success');
    document.getElementById('product-modal').classList.remove('active');
    
    await loadDashboardData();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Delete product execution
window.handleDeleteProduct = async function(productId) {
  if (!confirm('Are you sure you want to delete this product?')) return;
  const token = localStorage.getItem('token');
  
  try {
    const res = await fetch(`${API_URL}/api/products/${productId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || 'Failed to delete product');
    }
    
    showToast('Product deleted.', 'success');
    await loadDashboardData();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Update order status on dropdown change
window.handleStatusChange = async function(orderId, newStatus) {
  const token = localStorage.getItem('token');
  try {
    const res = await fetch(`${API_URL}/api/orders/${orderId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ status: newStatus })
    });
    
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || 'Failed to update order status');
    }
    
    showToast('Order status updated.', 'success');
    await loadDashboardData();
  } catch (err) {
    showToast(err.message, 'error');
  }
};
