const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const Staff = require('../models/Staff');
const { ensureModerator } = require('../middleware/auth');
const router = express.Router();

const upload = multer({ dest: path.join(__dirname, '..', 'uploads') });

async function compress(filePath) {
  const buffer = await sharp(filePath).resize(800, 1000, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer();
  fs.unlinkSync(filePath);
  return 'data:image/jpeg;base64,' + buffer.toString('base64');
}

router.get('/list', async (req, res) => {
  const staff = await Staff.find({ active: true }).sort({ order: 1 });
  res.json(staff);
});

router.get('/manage', ensureModerator, async (req, res) => {
  const staff = await Staff.find().sort({ order: 1 });
  res.render('staff-manage', { staff, user: req.user });
});

router.post('/', ensureModerator, upload.any(), async (req, res) => {
  try {
    let photo = null;
    if (req.files && req.files.length) photo = await compress(req.files[0].path);
    await new Staff({
      name: req.body.name,
      title: req.body.role || req.body.title || '',
      bio: req.body.bio || '',
      order: Number(req.body.order) || 0,
      photo,
      active: true
    }).save();
    res.redirect('/staff/manage');
  } catch (err) {
    console.error('Staff create failed:', err);
    res.status(500).send('Error: ' + err.message);
  }
});

router.post('/edit/:id', ensureModerator, upload.any(), async (req, res) => {
  try {
    const person = await Staff.findById(req.params.id);
    if (!person) return res.redirect('/staff/manage');
    person.name = req.body.name;
    person.title = req.body.role || req.body.title || '';
    person.bio = req.body.bio || '';
    person.order = Number(req.body.order) || 0;
    person.active = req.body.active === 'on';
    if (req.files && req.files.length) person.photo = await compress(req.files[0].path);
    await person.save();
    res.redirect('/staff/manage');
  } catch (err) {
    console.error('Staff edit failed:', err);
    res.status(500).send('Error: ' + err.message);
  }
});

router.post('/position/:id', ensureModerator, async (req, res) => {
  await Staff.findByIdAndUpdate(req.params.id, { photoPosition: req.body.position });
  res.json({ success: true });
});

router.post('/delete/:id', ensureModerator, async (req, res) => {
  await Staff.findByIdAndDelete(req.params.id);
  res.redirect('/staff/manage');
});

module.exports = router;