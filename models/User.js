const mongoose = require('mongoose');
const { getDB } = require('../config/db');

// Define Mongoose Schema in case MongoDB is used
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, default: 'user', enum: ['user', 'admin'] },
  createdAt: { type: Date, default: Date.now }
});

const MongoUser = mongoose.model('User', UserSchema);

class UserModel {
  static async find(query = {}) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      return await MongoUser.find(query);
    }
    return db.find('users', query);
  }

  static async findOne(query = {}) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      return await MongoUser.findOne(query);
    }
    return db.findOne('users', query);
  }

  static async findById(id) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      return await MongoUser.findById(id);
    }
    return db.findById('users', id);
  }

  static async create(data) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      const newUser = new MongoUser(data);
      return await newUser.save();
    }
    const doc = {
      name: data.name,
      email: data.email,
      password: data.password,
      role: data.role || 'user',
      createdAt: new Date().toISOString()
    };
    return db.insert('users', doc);
  }

  static async findByIdAndUpdate(id, updates) {
    const { isMongo, db } = getDB();
    if (isMongo) {
      return await MongoUser.findByIdAndUpdate(id, updates, { new: true });
    }
    return db.findByIdAndUpdate('users', id, updates);
  }
}

module.exports = UserModel;
