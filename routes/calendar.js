const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const CalendarEvent = require('../models/CalendarEvent');
const { ensureModerator } = require('../middleware/auth');
const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({ dest: path.join(__dirname, '..', 'uploads') });

async function compressImage(filePath) {
  const output = path.join(uploadDir, path.basename(filePath) + '.jpg');
  await sharp(filePath)
    .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 75 })
    .toFile(output);
  fs.unlinkSync(filePath);
  return '/uploads/' + path.basename(output);
}

function deleteImageFile(imagePath) {
  if (!imagePath) return;
  const full = path.join(__dirname, '..', 'public', imagePath);
  if (fs.existsSync(full)) fs.unlinkSync(full);
}

router.get('/events', async (req, res) => {
  const events = await CalendarEvent.find().sort({ start: 1 });
  res.json(events);
});

router.get('/manage', ensureModerator, async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = 10;
  const skip = (page - 1) * limit;
  const filter = req.query.filter || 'upcoming';
  const search = req.query.q || '';
  const dateFrom = req.query.from || '';
  const dateTo = req.query.to || '';

  let query = {};
  const now = new Date();

  if (filter === 'upcoming') query.start = { $gte: now };
  else if (filter === 'past') query.start = { $lt: now };
  else if (filter === 'today') {
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 86400000);
    query.start = { $gte: startOfDay, $lt: endOfDay };
  }

  if (dateFrom) query.start = { ...query.start, $gte: new Date(dateFrom) };
  if (dateTo) query.start = { ...query.start, $lte: new Date(dateTo) };
  if (search) query.title = { $regex: search, $options: 'i' };

  const sort = filter === 'past' ? { start: -1 } : { start: 1 };
  const [events, total] = await Promise.all([
    CalendarEvent.find(query).sort(sort).skip(skip).limit(limit),
    CalendarEvent.countDocuments(query)
  ]);

  res.render('calendar-manage', {
    events, user: req.user, page,
    totalPages: Math.ceil(total / limit),
    total, filter, search, dateFrom, dateTo
  });
});

router.post('/', ensureModerator, upload.single('image'), async (req, res) => {
  try {
    let imagePath = null;
    if (req.file) {
      imagePath = await compressImage(req.file.path);
    }
    const event = new CalendarEvent({
      title: req.body.title,
      description: req.body.description,
      start: req.body.start,
      end: req.body.end || req.body.start,
      allDay: req.body.allDay === 'on',
      location: req.body.location,
      color: req.body.color || '#0c2d4a',
      image: imagePath,
      createdBy: req.user._id
    });
    await event.save();
  } catch (err) {
    console.error('Calendar create error:', err);
  }
  res.redirect('/calendar/manage');
});

router.post('/edit/:id', ensureModerator, upload.single('image'), async (req, res) => {
  try {
    const event = await CalendarEvent.findById(req.params.id);
    if (!event) return res.redirect('/calendar/manage');
    event.title = req.body.title;
    event.description = req.body.description;
    event.start = req.body.start;
    event.end = req.body.end || req.body.start;
    event.allDay = req.body.allDay === 'on';
    event.location = req.body.location;
    event.color = req.body.color || '#0c2d4a';
    if (req.body.removeImage === '1') {
      deleteImageFile(event.image);
      event.image = null;
    } else if (req.file) {
      deleteImageFile(event.image);
      event.image = await compressImage(req.file.path);
    }
    await event.save();
  } catch (err) {
    console.error('Calendar edit error:', err);
  }
  res.redirect('/calendar/manage');
});

router.post('/delete/:id', ensureModerator, async (req, res) => {
  const event = await CalendarEvent.findById(req.params.id);
  if (event) deleteImageFile(event.image);
  await CalendarEvent.findByIdAndDelete(req.params.id);
  res.redirect('/calendar/manage');
});

module.exports = router;