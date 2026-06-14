// Store state
let products = [];
let cart = [];
let currentUser = null;

// API Base URL
const API_URL = '';

// Load initial state
document.addEventListener('DOMContentLoaded', async () => {
  checkAuth();
  loadCartFromStorage();
  await loadProducts();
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
  
  // Trigger transition
  setTimeout(() => toast.classList.add('active'), 10);
  
  // Auto remove
  setTimeout(() => {
    toast.classList.remove('active');
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

// Check if user is logged in
function checkAuth() {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  
  if (token && userStr) {
    currentUser = JSON.parse(userStr);
    
    // Update header navigation
    const authSection = document.getElementById('auth-section');
    authSection.innerHTML = `
      <div class="user-menu">
        <span class="username-display">Hello, ${currentUser.name}</span>
        <button class="btn-header-auth" id="logout-btn">Log Out</button>
      </div>
    `;
    
    document.getElementById('logout-btn').addEventListener('click', logout);
    
    // Toggle nav links
    document.getElementById('nav-orders').style.display = 'block';
    if (currentUser.role === 'admin') {
      document.getElementById('nav-admin').style.display = 'block';
    }
  } else {
    currentUser = null;
    const authSection = document.getElementById('auth-section');
    authSection.innerHTML = `<button class="btn-header-auth" onclick="location.href='login.html'">Sign In</button>`;
    document.getElementById('nav-orders').style.display = 'none';
    document.getElementById('nav-admin').style.display = 'none';
  }
}

// Log out user
function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  showToast('Logged out successfully!', 'success');
  setTimeout(() => location.reload(), 1000);
}

// Fetch products from backend
async function loadProducts() {
  try {
    const searchVal = document.getElementById('search-bar').value;
    const categoryVal = document.getElementById('category-filter').value;
    const sortVal = document.getElementById('sort-filter').value;
    
    let queryParams = new URLSearchParams();
    if (searchVal) queryParams.append('search', searchVal);
    if (categoryVal) queryParams.append('category', categoryVal);
    if (sortVal) queryParams.append('sortBy', sortVal);
    
    const res = await fetch(`${API_URL}/api/products?${queryParams.toString()}`);
    if (!res.ok) throw new Error('Failed to load products');
    
    products = await res.json();
    renderProducts();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Render products in the storefront grid
function renderProducts() {
  const container = document.getElementById('products-container');
  container.innerHTML = '';
  
  if (products.length === 0) {
    container.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 4rem 0;">No products match your search.</div>`;
    return;
  }
  
  products.forEach(p => {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const isOutOfStock = p.stock <= 0;
    const buyButton = isOutOfStock 
      ? `<span class="out-of-stock-tag">Out of stock</span>`
      : `<button class="btn-add-cart" onclick="addToCart('${p._id}')" aria-label="Add ${p.name} to cart">
          <svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
         </button>`;
         
    card.innerHTML = `
      <div class="product-image-container">
        <img class="product-image" src="${p.image || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=500'}" alt="${p.name}">
        <span class="product-category-tag">${p.category}</span>
        <span class="product-rating">★ ${p.rating.toFixed(1)}</span>
      </div>
      <div class="product-info">
        <h3 class="product-title">${p.name}</h3>
        <p class="product-description">${p.description}</p>
        <div class="product-footer">
          <span class="product-price">$${p.price.toFixed(2)}</span>
          ${buyButton}
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

// Add an item to the shopping cart
function addToCart(productId) {
  const product = products.find(p => p._id === productId);
  if (!product) return;
  
  const existingItemIndex = cart.findIndex(item => item.productId === productId);
  
  if (existingItemIndex > -1) {
    // Check stock limit
    if (cart[existingItemIndex].qty >= product.stock) {
      showToast(`Cannot add more than ${product.stock} units of ${product.name}`, 'warning');
      return;
    }
    cart[existingItemIndex].qty += 1;
  } else {
    cart.push({
      productId: product._id,
      name: product.name,
      price: product.price,
      image: product.image,
      qty: 1
    });
  }
  
  // Make cart badge bounce
  const badge = document.getElementById('cart-count');
  badge.classList.remove('cart-pop');
  void badge.offsetWidth; // Trigger reflow
  badge.classList.add('cart-pop');
  
  saveCartToStorage();
  updateCartUI();
  showToast(`Added ${product.name} to cart!`);
}

// Remove or subtract quantities
function changeQty(productId, delta) {
  const itemIndex = cart.findIndex(item => item.productId === productId);
  if (itemIndex === -1) return;
  
  const product = products.find(p => p._id === productId);
  
  if (delta > 0 && product && cart[itemIndex].qty >= product.stock) {
    showToast(`Sorry, only ${product.stock} items in stock`, 'warning');
    return;
  }
  
  cart[itemIndex].qty += delta;
  
  if (cart[itemIndex].qty <= 0) {
    cart.splice(itemIndex, 1);
  }
  
  saveCartToStorage();
  updateCartUI();
}

function removeFromCart(productId) {
  cart = cart.filter(item => item.productId !== productId);
  saveCartToStorage();
  updateCartUI();
  showToast('Item removed from cart.');
}

// Sync cart with LocalStorage
function saveCartToStorage() {
  localStorage.setItem('cart', JSON.stringify(cart));
}

function loadCartFromStorage() {
  const stored = localStorage.getItem('cart');
  if (stored) {
    try {
      cart = JSON.parse(stored);
    } catch (e) {
      cart = [];
    }
  }
  updateCartUI();
}

// Update Cart counts and display list
function updateCartUI() {
  const countBadge = document.getElementById('cart-count');
  const itemsContainer = document.getElementById('cart-items-container');
  const totalDisplay = document.getElementById('cart-total');
  
  // Total quantity calculation
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  countBadge.textContent = totalQty;
  
  // Render list
  itemsContainer.innerHTML = '';
  if (cart.length === 0) {
    itemsContainer.innerHTML = `<div class="empty-cart-message">Your cart is empty. Add items from the catalog.</div>`;
    totalDisplay.textContent = '$0.00';
    return;
  }
  
  let totalPrice = 0;
  cart.forEach(item => {
    const itemTotal = item.price * item.qty;
    totalPrice += itemTotal;
    
    const row = document.createElement('div');
    row.className = 'cart-item';
    row.innerHTML = `
      <img src="${item.image}" alt="${item.name}" class="cart-item-image">
      <div class="cart-item-info">
        <div>
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">$${item.price.toFixed(2)}</div>
        </div>
        <div class="cart-item-qty-control">
          <button class="qty-btn" onclick="changeQty('${item.productId}', -1)">-</button>
          <span class="qty-display">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty('${item.productId}', 1)">+</button>
          <span class="btn-remove-item" onclick="removeFromCart('${item.productId}')">Remove</span>
        </div>
      </div>
    `;
    itemsContainer.appendChild(row);
  });
  
  totalDisplay.textContent = `$${totalPrice.toFixed(2)}`;
}

// Event handlers
function setupEventListeners() {
  // Search bar input typing
  let searchTimeout;
  document.getElementById('search-bar').addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(loadProducts, 300);
  });
  
  // Select filter changes
  document.getElementById('category-filter').addEventListener('change', loadProducts);
  document.getElementById('sort-filter').addEventListener('change', loadProducts);
  
  // Category quick chip click listeners
  const chips = document.querySelectorAll('#category-chips .category-chip');
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      chips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      
      const category = chip.getAttribute('data-category');
      const categorySelect = document.getElementById('category-filter');
      categorySelect.value = category === 'all' ? '' : category;
      loadProducts();
    });
  });
  
  // Drawer slider toggle buttons
  const overlay = document.getElementById('cart-overlay');
  document.getElementById('cart-toggle-btn').addEventListener('click', () => {
    overlay.classList.add('active');
  });
  document.getElementById('cart-close-btn').addEventListener('click', () => {
    overlay.classList.remove('active');
  });
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.classList.remove('active');
  });
  
  // Checkout Modal triggers
  const checkoutModal = document.getElementById('checkout-modal');
  document.getElementById('checkout-btn').addEventListener('click', () => {
    if (cart.length === 0) {
      showToast('Your cart is empty', 'warning');
      return;
    }
    if (!currentUser) {
      showToast('Please sign in to place an order.', 'warning');
      setTimeout(() => location.href = 'login.html', 1500);
      return;
    }
    overlay.classList.remove('active'); // Close cart drawer
    checkoutModal.classList.add('active');
  });
  
  document.getElementById('close-checkout-modal').addEventListener('click', () => {
    checkoutModal.classList.remove('active');
  });
  document.getElementById('cancel-checkout').addEventListener('click', () => {
    checkoutModal.classList.remove('active');
  });
  
  // Order checkout submission
  document.getElementById('checkout-form').addEventListener('submit', handleCheckoutSubmit);
}

// Send checkout data to backend API
async function handleCheckoutSubmit(e) {
  e.preventDefault();
  
  const token = localStorage.getItem('token');
  if (!token) {
    showToast('Session expired, please sign in again.', 'error');
    return;
  }
  
  const shipping = {
    name: document.getElementById('shipping-name').value,
    address: document.getElementById('shipping-address').value,
    city: document.getElementById('shipping-city').value,
    zip: document.getElementById('shipping-zip').value
  };
  
  const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  
  try {
    const res = await fetch(`${API_URL}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        items: cart,
        shipping,
        total
      })
    });
    
    const data = await res.json();
    
    if (!res.ok) {
      throw new Error(data.message || 'Error processing order');
    }
    
    showToast('Order placed successfully!', 'success');
    cart = [];
    saveCartToStorage();
    updateCartUI();
    document.getElementById('checkout-modal').classList.remove('active');
    document.getElementById('checkout-form').reset();
    
    // Redirect to orders tracking list after a slight delay
    setTimeout(() => {
      location.href = 'orders.html';
    }, 1500);
  } catch (err) {
    showToast(err.message, 'error');
  }
}
