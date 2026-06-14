const mongoose = require('mongoose');
const { getDB } = require('../config/db');

// Define Mongoose Schema in case MongoDB is used
const OrderSchema = new mongoose.Schema({
  user: {
    id: { type: String, required: true },
    name: { type: String, required: true }
  },
  items: [
    {
      productId: { type: String, required: true },
      name: { type: String, required: true },
      qty: { type: Number, required: true },
      price: { type: Number, required: true }
    }
  ],
  total: { type: Number, required: true },
  shipping: {
    name: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    zip: { type: String, required: true }
  },
  status: { type: String, default: 'pending', enum: ['pending', 'shipped', 'delivered'] },
  createdAt: { type: Date, default: Date.now }
});

const MongoOrder = mongoose.model('Order', OrderSchema);

class OrderModel {
  static async find(query = {}) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      return await MongoOrder.find(query);
    }
    // Filter locally
    return db.find('orders', query);
  }

  static async findById(id) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      return await MongoOrder.findById(id);
    }
    return db.findById('orders', id);
  }

  static async create(data) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      const newOrder = new MongoOrder(data);
      return await newOrder.save();
    }
    const doc = {
      user: data.user,
      items: data.items,
      total: Number(data.total),
      shipping: data.shipping,
      status: data.status || 'pending',
      createdAt: new Date().toISOString()
    };
    return db.insert('orders', doc);
  }

  static async findByIdAndUpdate(id, updates) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      return await MongoOrder.findByIdAndUpdate(id, updates, { new: true });
    }
    return db.findByIdAndUpdate('orders', id, updates);
  }
}

module.exports = OrderModel;
