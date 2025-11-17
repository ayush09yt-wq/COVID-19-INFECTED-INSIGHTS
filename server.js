const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const bcrypt = require('bcrypt');
const session = require('express-session'); // Add session support

const app = express();
const port = 5500;

// ---------------- Middleware ----------------
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

// Session middleware configuration
app.use(session({
  secret: 'your-secret-key',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false }  // Use `true` in production with HTTPS
}));

// ---------------- MongoDB Connection ----------------
const mongoURI = 'mongodb+srv://ayush09yt_db_user:Ayush2186@cluster0.usykijo.mongodb.net/Covidapp?retryWrites=true&w=majority';

mongoose.connect(mongoURI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(port, () => {
      console.log(`🚀 Server running at http://localhost:${port}`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1); // exit if DB cannot connect
  });

mongoose.connection.once('open', () => console.log("MongoDB connection open ✅"));
mongoose.connection.on('error', err => console.error("MongoDB connection error ❌:", err));

// ---------------- User Schema ----------------
const userSchema = new mongoose.Schema({
  username: String,
  email: { type: String, unique: true },
  password: String
});
const User = mongoose.model('User', userSchema);

// ---------------- Routes ----------------

// Register page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

// Register POST
app.post('/register', async (req, res) => {
  try {
    console.log("Form Data Received:", req.body);

    const { username, email, password, confirmPassword } = req.body;

    if (!username || !email || !password || !confirmPassword) {
      return res.send("❌ All fields are required.");
    }

    if (password !== confirmPassword) {
      return res.send("❌ Passwords do not match. <a href='/register.html'>Try again</a>");
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.send("⚠️ Email already registered. <a href='/login.html'>Login</a>");
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ username, email, password: hashedPassword });
    await user.save();

    console.log("✅ Registered:", user.email);
    res.redirect('/login.html');
  } catch (err) {
    console.error("Registration Error:", err);
    if (err.code === 11000) {
      return res.send("⚠️ Email already registered. <a href='/login.html'>Login</a>");
    }
    res.status(500).send("❌ Something went wrong.");
  }
});

// Login page
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Login POST
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.send("❌ User not found. <a href='/login.html'>Try again</a>");

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.send("❌ Invalid password. <a href='/login.html'>Try again</a>");

    // Store user info in session after login
    req.session.user = { username: user.username, email: user.email };

    console.log("✅ Logged in:", user.email);
    res.redirect('/index');
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).send("❌ Something went wrong.");
  }
});

// Main page
app.get('/index', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/login.html');
  }

  // Pass username to the frontend
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Logout route
app.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).send("❌ Something went wrong during logout.");
    }
    res.redirect('/login.html');
  });
});
