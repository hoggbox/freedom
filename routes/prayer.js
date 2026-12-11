const express = require('express');
const PrayerRequest = require('../models/PrayerRequest');
const { ensureModerator } = require('../middleware/auth');
const router = express.Router();

router.post('/', async (req, res) => {
  await new PrayerRequest({
    name: req.body.name,
    email: req.body.email,
    request: req.body.request,
    anonymous: req.body.anonymous === 'on'
  }).save();
  res.redirect('/prayer?sent=1');
});

router.get('/manage', ensureModerator, async (req, res) => {
  const requests = await PrayerRequest.find().sort({ createdAt: -1 });
  res.render('prayer-manage', { requests, user: req.user });
});

router.post('/status/:id', ensureModerator, async (req, res) => {
  await PrayerRequest.findByIdAndUpdate(req.params.id, { status: req.body.status });
  res.redirect('/prayer/manage');
});

router.post('/delete/:id', ensureModerator, async (req, res) => {
  await PrayerRequest.findByIdAndDelete(req.params.id);
  res.redirect('/prayer/manage');
});

module.exports = router;