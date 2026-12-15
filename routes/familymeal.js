const express = require('express');
const FamilyMeal = require('../models/FamilyMeal');
const { ensureModerator } = require('../middleware/auth');
const router = express.Router();

router.get('/info', async (req, res) => {
  try {
    const now = new Date();
    const current = await FamilyMeal.findOne({ date: { $gte: now } }).sort({ date: 1 });
    const upcoming = await FamilyMeal.find({ date: { $gte: now } }).sort({ date: 1 }).limit(5);
    res.json({ current, upcoming });
  } catch (err) {
    console.error(err);
    res.json({ current: null, upcoming: [] });
  }
});

router.get('/upcoming', async (req, res) => {
  try {
    const now = new Date();
    const meals = await FamilyMeal.find({ date: { $gte: now } }).sort({ date: 1 });
    res.json(meals);
  } catch (err) {
    console.error(err);
    res.json([]);
  }
});

router.get('/manage', ensureModerator, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 5;
    const skip = (page - 1) * limit;
    const filter = {};
    if (req.query.date) {
      const d = new Date(req.query.date);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      filter.date = { $gte: d, $lt: next };
    }
    const [meals, total] = await Promise.all([
      FamilyMeal.find(filter).sort({ date: -1 }).skip(skip).limit(limit),
      FamilyMeal.countDocuments(filter)
    ]);
    res.render('familymeal-manage', { meals, page, totalPages: Math.ceil(total / limit) || 1, saved: req.query.saved, user: req.user });
  } catch (err) {
    console.error('Manage error:', err);
    res.status(500).send('Error: ' + err.message);
  }
});

router.post('/update', ensureModerator, async (req, res) => {
  try {
    if (req.body.id) {
      await FamilyMeal.findByIdAndUpdate(req.body.id, {
        date: req.body.date,
        menu: req.body.menu,
        description: req.body.description,
        pricePerPerson: Number(req.body.pricePerPerson) || 4,
        familyMax: Number(req.body.familyMax) || 16
      });
    } else {
      await new FamilyMeal({
        date: req.body.date,
        menu: req.body.menu,
        description: req.body.description,
        pricePerPerson: Number(req.body.pricePerPerson) || 4,
        familyMax: Number(req.body.familyMax) || 16
      }).save();
    }
    res.redirect('/familymeal/manage?saved=1');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error: ' + err.message);
  }
});

router.post('/delete/:id', ensureModerator, async (req, res) => {
  await FamilyMeal.findByIdAndDelete(req.params.id);
  res.redirect('/familymeal/manage');
});

module.exports = router;