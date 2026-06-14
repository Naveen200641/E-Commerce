const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

class JSONDatabase {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = { users: [], products: [], orders: [] };
    this.init();
  }

  init() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (fs.existsSync(this.filePath)) {
      try {
        const fileContent = fs.readFileSync(this.filePath, 'utf-8');
        this.data = JSON.parse(fileContent);
      } catch (err) {
        console.error('Error loading local database, resetting...', err);
        this.save();
      }
    } else {
      this.save();
    }
  }

  save() {
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8');
  }

  getCollection(name) {
    if (!this.data[name]) {
      this.data[name] = [];
      this.save();
    }
    return this.data[name];
  }

  find(collectionName, query = {}) {
    const list = this.getCollection(collectionName);
    const getNestedValue = (obj, path) => path.split('.').reduce((acc, part) => acc && acc[part], obj);
    return list.filter(item => {
      for (let key in query) {
        const val = getNestedValue(item, key);
        if (val !== query[key]) return false;
      }
      return true;
    });
  }

  findOne(collectionName, query = {}) {
    const list = this.getCollection(collectionName);
    const getNestedValue = (obj, path) => path.split('.').reduce((acc, part) => acc && acc[part], obj);
    return list.find(item => {
      for (let key in query) {
        const val = getNestedValue(item, key);
        if (val !== query[key]) return false;
      }
      return true;
    });
  }

  findById(collectionName, id) {
    return this.findOne(collectionName, { _id: id });
  }

  insert(collectionName, doc) {
    const list = this.getCollection(collectionName);
    doc._id = doc._id || 'id_' + Math.random().toString(36).substr(2, 9);
    doc.createdAt = doc.createdAt || new Date().toISOString();
    list.push(doc);
    this.save();
    return doc;
  }

  findByIdAndUpdate(collectionName, id, updates) {
    const list = this.getCollection(collectionName);
    const index = list.findIndex(item => item._id === id);
    if (index === -1) return null;
    list[index] = { ...list[index], ...updates };
    this.save();
    return list[index];
  }

  findByIdAndDelete(collectionName, id) {
    const list = this.getCollection(collectionName);
    const index = list.findIndex(item => item._id === id);
    if (index === -1) return null;
    const deleted = list.splice(index, 1)[0];
    this.save();
    return deleted;
  }
}

// Global db instance
let localDb = null;
let isMongo = false;

const connectDB = async () => {
  const mongoURI = process.env.MONGODB_URI;
  if (mongoURI) {
    try {
      await mongoose.connect(mongoURI);
      console.log('MongoDB Connected successfully!');
      isMongo = true;
    } catch (err) {
      console.error('MongoDB connection failed, falling back to local JSON database...', err.message);
      setupLocalDB();
    }
  } else {
    setupLocalDB();
  }
};

const setupLocalDB = () => {
  const dbPath = path.join(__dirname, '..', 'data', 'db.json');
  localDb = new JSONDatabase(dbPath);
  console.log(`Local JSON Database loaded at: ${dbPath}`);
  isMongo = false;
};

const getDB = () => {
  if (!isMongo && !localDb) {
    setupLocalDB();
  }
  return {
    isMongo,
    db: localDb
  };
};

module.exports = { connectDB, getDB };
