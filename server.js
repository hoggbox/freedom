require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const passport = require('passport');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

async function startServer() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected successfully');

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));
  app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));

  app.use(session({
    secret: process.env.SESSION_SECRET || 'freedom-church-secret',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI }),
    cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }
  }));

  require('./config/passport')(passport);
  app.use(passport.initialize());
  app.use(passport.session());

  app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
  app.get('/calendar', (req, res) => res.sendFile(path.join(__dirname, 'public', 'calendar.html')));
  app.get('/staff', (req, res) => res.sendFile(path.join(__dirname, 'public', 'staff.html')));
  app.get('/gallery', (req, res) => res.sendFile(path.join(__dirname, 'public', 'gallery.html')));
  app.get('/prayer', (req, res) => res.sendFile(path.join(__dirname, 'public', 'prayer.html')));

  app.use('/auth', require('./routes/auth'));
  app.use('/events', require('./routes/events'));
  app.use('/content', require('./routes/content'));
  app.use('/news', require('./routes/news'));
  app.use('/calendar', require('./routes/calendar'));
  app.use('/staff', require('./routes/staff'));
  app.use('/prayer', require('./routes/prayer'));
  app.use('/gallery', require('./routes/gallery'));
  app.use('/profile', require('./routes/profile'));

  app.get('/dashboard', (req, res) => {
    if (!req.isAuthenticated()) return res.redirect('/auth/login');
    if (req.user.role !== 'moderator' && req.user.email !== 'imhoggbox@gmail.com') return res.redirect('/');
    res.render('dashboard', { user: req.user });
  });

  app.listen(PORT, () => console.log(`Freedom Church server running on port ${PORT}`));
}

startServer().catch(err => {
  console.error('Failed to connect to MongoDB:', err);
  process.exit(1);
});