require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { connectDB } = require('./config/db');
const User = require('./models/User');
const Product = require('./models/Product');
const Order = require('./models/Order');
const { authMiddleware, adminMiddleware, JWT_SECRET } = require('./middleware/auth');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// ----------------- AUTH ROUTES -----------------

// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide name, email, and password' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role === 'admin' ? 'admin' : 'user' // allow role selection for demo testing
    });

    // Create JWT
    const token = jwt.sign(
      { id: newUser._id, name: newUser.name, email: newUser.email, role: newUser.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error during registration', error: err.message });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user._id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error during login', error: err.message });
  }
});

// GET /api/auth/me
app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ----------------- PRODUCT ROUTES -----------------

// GET /api/products
app.get('/api/products', async (req, res) => {
  try {
    let products = await Product.find({});
    const { category, search, sortBy } = req.query;

    // Filter by category
    if (category) {
      products = products.filter(p => p.category.toLowerCase() === category.toLowerCase());
    }

    // Search query
    if (search) {
      const q = search.toLowerCase();
      products = products.filter(p => 
        p.name.toLowerCase().includes(q) || 
        p.description.toLowerCase().includes(q)
      );
    }

    // Sort by options
    if (sortBy) {
      if (sortBy === 'price-asc') {
        products.sort((a, b) => a.price - b.price);
      } else if (sortBy === 'price-desc') {
        products.sort((a, b) => b.price - a.price);
      } else if (sortBy === 'rating') {
        products.sort((a, b) => b.rating - a.rating);
      }
    }

    res.json(products);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching products', error: err.message });
  }
});

// GET /api/products/:id
app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching product', error: err.message });
  }
});

// POST /api/products (Admin only)
app.post('/api/products', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, description, price, image, category, stock, rating } = req.body;
    if (!name || !description || !price || !category || stock === undefined) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    const newProduct = await Product.create({
      name,
      description,
      price,
      image: image || '',
      category,
      stock,
      rating: rating || 4.5
    });

    res.status(201).json(newProduct);
  } catch (err) {
    res.status(500).json({ message: 'Error creating product', error: err.message });
  }
});

// PUT /api/products/:id (Admin only)
app.put('/api/products/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const updatedProduct = await Product.findByIdAndUpdate(req.params.id, req.body);
    res.json(updatedProduct);
  } catch (err) {
    res.status(500).json({ message: 'Error updating product', error: err.message });
  }
});

// DELETE /api/products/:id (Admin only)
app.delete('/api/products/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting product', error: err.message });
  }
});

// ----------------- ORDER ROUTES -----------------

// POST /api/orders (Authenticated users)
app.post('/api/orders', authMiddleware, async (req, res) => {
  try {
    const { items, shipping, total } = req.body;
    if (!items || items.length === 0 || !shipping || !total) {
      return res.status(400).json({ message: 'Incomplete order information' });
    }

    // Verify stock and update product quantities
    for (let item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ message: `Product ${item.name} not found` });
      }
      if (product.stock < item.qty) {
        return res.status(400).json({ message: `Insufficient stock for product ${product.name}` });
      }
    }

    // Deduct stock
    for (let item of items) {
      const product = await Product.findById(item.productId);
      await Product.findByIdAndUpdate(item.productId, {
        stock: product.stock - item.qty
      });
    }

    // Create order record
    const newOrder = await Order.create({
      user: {
        id: req.user.id,
        name: req.user.name
      },
      items,
      total,
      shipping,
      status: 'pending'
    });

    res.status(201).json(newOrder);
  } catch (err) {
    res.status(500).json({ message: 'Error processing order', error: err.message });
  }
});

// GET /api/orders (Admin gets all, regular user gets their own)
app.get('/api/orders', authMiddleware, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const orders = await Order.find({});
      // Sort orders by date descending
      orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return res.json(orders);
    } else {
      const orders = await Order.find({ 'user.id': req.user.id });
      orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return res.json(orders);
    }
  } catch (err) {
    res.status(500).json({ message: 'Error loading orders', error: err.message });
  }
});

// PUT /api/orders/:id/status (Admin only)
app.put('/api/orders/:id/status', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !['pending', 'shipped', 'delivered'].includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const updatedOrder = await Order.findByIdAndUpdate(req.params.id, { status });
    res.json(updatedOrder);
  } catch (err) {
    res.status(500).json({ message: 'Error updating order status', error: err.message });
  }
});

// Serve frontend routing fallbacks
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ----------------- DATABASE SEEDING -----------------

const seedDatabase = async () => {
  try {
    // 1. Seed users if none exist
    const users = await User.find({});
    if (users.length === 0) {
      console.log('Seeding initial users...');
      const adminSalt = await bcrypt.genSalt(10);
      const adminHash = await bcrypt.hash('adminpassword', adminSalt);
      await User.create({
        name: 'Store Administrator',
        email: 'admin@shop.com',
        password: adminHash,
        role: 'admin'
      });

      const userSalt = await bcrypt.genSalt(10);
      const userHash = await bcrypt.hash('userpassword', userSalt);
      await User.create({
        name: 'Jane Doe',
        email: 'user@shop.com',
        password: userHash,
        role: 'user'
      });
      console.log('Users seeded successfully! (Admin: admin@shop.com, User: user@shop.com)');
    }

    // 2. Seed products if none exist
    const products = await Product.find({});
    if (products.length === 0) {
      console.log('Seeding initial products...');
      const initialProducts = [
        {
          name: 'ZenBuds Pro',
          description: 'Immersive wireless noise cancelling earbuds with spatial audio, 30 hours playtime, and water resistance.',
          price: 129.99,
          image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
          category: 'Electronics',
          stock: 20,
          rating: 4.8
        },
        {
          name: 'Nova Smartwatch',
          description: 'Next-gen fitness tracker and smartwatch with AMOLED screen, custom watchfaces, and 24/7 heart rate monitoring.',
          price: 199.99,
          image: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
          category: 'Wearables',
          stock: 15,
          rating: 4.6
        },
        {
          name: 'HyperCharge Pad',
          description: 'Sleek 3-in-1 magnetic wireless charging pad that powers your phone, smartwatch, and earbuds simultaneously.',
          price: 49.99,
          image: 'https://images.unsplash.com/photo-1622445262465-2481c4574875?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
          category: 'Accessories',
          stock: 50,
          rating: 4.5
        },
        {
          name: 'VibeGlow Smart Lamp',
          description: 'RGB ambient bedside lamp controlled via app or voice. Choose from 16 million colors and customizable dynamic themes.',
          price: 39.99,
          image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
          category: 'Home Decor',
          stock: 30,
          rating: 4.7
        },
        {
          name: 'FlowPack 20L',
          description: 'Ergonomic, waterproof travel backpack with dedicated laptop sleeve, hidden security pocket, and USB charging port.',
          price: 89.99,
          image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
          category: 'Travel',
          stock: 12,
          rating: 4.9
        },
        {
          name: 'AeroPress Slim',
          description: 'Premium portable coffee maker brewing smooth, delicious espresso-style coffee in minutes. Ideal for camping and travel.',
          price: 29.99,
          image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
          category: 'Kitchen',
          stock: 25,
          rating: 4.4
        }
      ];

      for (let p of initialProducts) {
        await Product.create(p);
      }
      console.log('Products seeded successfully!');
    }
  } catch (err) {
    console.error('Error seeding database:', err.message);
  }
};

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  await connectDB();
  await seedDatabase();
  console.log(`Server is running on port ${PORT}`);
});
