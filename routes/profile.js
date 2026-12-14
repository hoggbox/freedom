const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'public', 'uploads', 'profiles');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: path.join(__dirname, '..', 'uploads') });

async function compressProfile(filePath) {
  const out = path.join(uploadDir, path.basename(filePath) + '.jpg');
  await sharp(filePath).resize(300, 300, { fit: 'cover' }).jpeg({ quality: 80 }).toFile(out);
  fs.unlinkSync(filePath);
  return '/uploads/profiles/' + path.basename(out);
}

router.get('/me', (req, res) => {
  if (!req.isAuthenticated()) return res.redirect('/auth/login');
  res.render('profile', { user: req.user });
});

router.get('/:id', async (req, res) => {
  const user = await User.findById(req.params.id).select('name profilePic bio location birthdate');
  if (!user) return res.status(404).json({ error: 'Not found' });
  res.json(user);
});

router.post('/update', upload.single('profilePic'), async (req, res) => {
  if (!req.isAuthenticated()) return res.redirect('/auth/login');
  const user = await User.findById(req.user._id);
  user.name = req.body.name || user.name;
  user.bio = req.body.bio || '';
  user.location = req.body.location || '';
  if (req.body.birthdate) user.birthdate = new Date(req.body.birthdate);
  if (req.file) user.profilePic = await compressProfile(req.file.path);
  await user.save();
  res.redirect('/profile/me');
});

router.post('/password', async (req, res) => {
  if (!req.isAuthenticated()) return res.redirect('/auth/login');
  const user = await User.findById(req.user._id);
  const match = await bcrypt.compare(req.body.current, user.password);
  if (!match) return res.render('profile', { user, error: 'Current password is wrong' });
  user.password = await bcrypt.hash(req.body.new, 10);
  await user.save();
  res.redirect('/profile/me?saved=1');
});

router.post('/delete', async (req, res) => {
  if (!req.isAuthenticated()) return res.redirect('/auth/login');
  await User.findByIdAndDelete(req.user._id);
  req.logout(() => res.redirect('/'));
});

module.exports = router;