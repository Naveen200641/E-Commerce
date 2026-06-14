const mongoose = require('mongoose');
const { getDB } = require('../config/db');

// Define Mongoose Schema in case MongoDB is used
const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  image: { type: String },
  category: { type: String, required: true },
  stock: { type: Number, required: true, default: 0 },
  rating: { type: Number, default: 4.5 },
  createdAt: { type: Date, default: Date.now }
});

const MongoProduct = mongoose.model('Product', ProductSchema);

class ProductModel {
  static async find(query = {}) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      return await MongoProduct.find(query);
    }
    // Filter locally
    return db.find('products', query);
  }

  static async findById(id) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      return await MongoProduct.findById(id);
    }
    return db.findById('products', id);
  }

  static async create(data) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      const newProduct = new MongoProduct(data);
      return await newProduct.save();
    }
    const doc = {
      name: data.name,
      description: data.description,
      price: Number(data.price),
      image: data.image || '',
      category: data.category,
      stock: Number(data.stock) || 0,
      rating: Number(data.rating) || 4.5,
      createdAt: new Date().toISOString()
    };
    return db.insert('products', doc);
  }

  static async findByIdAndUpdate(id, updates) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      return await MongoProduct.findByIdAndUpdate(id, updates, { new: true });
    }
    // Convert numerical values if needed
    if (updates.price !== undefined) updates.price = Number(updates.price);
    if (updates.stock !== undefined) updates.stock = Number(updates.stock);
    if (updates.rating !== undefined) updates.rating = Number(updates.rating);
    return db.findByIdAndUpdate('products', id, updates);
  }

  static async findByIdAndDelete(id) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      return await MongoProduct.findByIdAndDelete(id);
    }
    return db.findByIdAndDelete('products', id);
  }
}

module.exports = ProductModel;
