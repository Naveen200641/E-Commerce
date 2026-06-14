# AetherShop | Full-Stack E-Commerce Web Application

A premium, fully featured E-Commerce Web Application built using Node.js/Express, a dynamic database system (JSON & MongoDB), and a responsive glassmorphic storefront styled with Vanilla CSS.

## ✨ Features

- **Product Catalog**: Live product search, category filter chips, and sorting by price/rating.
- **Shopping Cart**: Interactive slide-out cart drawer with real-time quantity adjustments.
- **Secure Mock Checkout**: Confirmation modal collecting shipping info and mock credit card details.
- **Role-Based Authentication**: Secure login/registration powered by JWT (JSON Web Tokens) and bcrypt password hashing.
- **Live Order Tracking**: Visual step tracker (`Placed` ➔ `Shipped` ➔ `Delivered`) showing real-time delivery status updates.
- **Admin Dashboard**: Key analytics metrics, inventory management (Add, Edit, Delete products), and order status manager.

## 🛠️ Tech Stack

- **Frontend**: HTML5, Vanilla JavaScript, CSS3 (Custom properties, grid, flexbox, glassmorphic filters, keyframe animations).
- **Backend**: Node.js, Express.js.
- **Database**: Dual-mode data connector (Local JSON storage for zero-setup development, MongoDB/Mongoose for production staging).
- **Security**: JWT session handling, bcryptjs encryption.

## 🚀 Getting Started

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Naveen200641/E-Commerce.git
   cd E-Commerce
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the application**:
   ```bash
   npm run start
   ```
   Open [http://localhost:5000](http://localhost:5000) in your browser.

4. **Optional MongoDB Integration**:
   Create a `.env` file in the root directory and add your MongoDB Connection URI:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/dbname
   JWT_SECRET=your_custom_jwt_secret
   ```

## 🧑‍💻 Demo Credentials

- **Admin Account**: `admin@shop.com` / `adminpassword`
- **Customer Account**: `user@shop.com` / `userpassword`
