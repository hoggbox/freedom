const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const Staff = require('../models/Staff');
const { ensureModerator } = require('../middleware/auth');
const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: path.join(__dirname, '..', 'uploads') });

async function compress(filePath) {
  const out = path.join(uploadDir, path.basename(filePath) + '.jpg');
  await sharp(filePath).resize(600, 600, { fit: 'cover' }).jpeg({ quality: 80 }).toFile(out);
  fs.unlinkSync(filePath);
  return '/uploads/' + path.basename(out);
}

router.get('/', async (req, res) => {
  const staff = await Staff.find({ active: true }).sort({ order: 1 });
  res.json(staff);
});

router.get('/manage', ensureModerator, async (req, res) => {
  const staff = await Staff.find().sort({ order: 1 });
  res.render('staff-manage', { staff, user: req.user });
});

router.post('/', ensureModerator, upload.single('image'), async (req, res) => {
  let image = null;
  if (req.file) image = await compress(req.file.path);
  await new Staff({
    name: req.body.name,
    role: req.body.role,
    bio: req.body.bio,
    order: Number(req.body.order) || 0,
    image
  }).save();
  res.redirect('/staff/manage');
});

router.post('/edit/:id', ensureModerator, upload.single('image'), async (req, res) => {
  const s = await Staff.findById(req.params.id);
  if (!s) return res.redirect('/staff/manage');
  s.name = req.body.name;
  s.role = req.body.role;
  s.bio = req.body.bio;
  s.order = Number(req.body.order) || 0;
  s.active = req.body.active === 'on';
  if (req.file) s.image = await compress(req.file.path);
  await s.save();
  res.redirect('/staff/manage');
});

router.post('/delete/:id', ensureModerator, async (req, res) => {
  await Staff.findByIdAndDelete(req.params.id);
  res.redirect('/staff/manage');
});

module.exports = router;