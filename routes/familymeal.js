const express = require('express');
const FamilyMeal = require('../models/FamilyMeal');
const { ensureModerator } = require('../middleware/auth');
const router = express.Router();

router.get('/info', async (req, res) => {
  let meal = await FamilyMeal.findOne();
  if (!meal) meal = await new FamilyMeal({
    menu: 'Menu coming soon.',
    description: 'Every Wednesday at 6:30 PM. The cost is low at $4/person, with a $16/family max. The quality is high and the fellowship is as sweet as the tea.'
  }).save();
  res.json(meal);
});

router.get('/manage', ensureModerator, async (req, res) => {
  let meal = await FamilyMeal.findOne();
  if (!meal) meal = await new FamilyMeal({ menu: '', description: '' }).save();
  res.render('familymeal-manage', { meal, user: req.user });
});

router.post('/update', ensureModerator, async (req, res) => {
  let meal = await FamilyMeal.findOne();
  if (!meal) meal = new FamilyMeal();
  meal.menu = req.body.menu;
  meal.description = req.body.description;
  meal.pricePerPerson = Number(req.body.pricePerPerson) || 4;
  meal.familyMax = Number(req.body.familyMax) || 16;
  meal.updatedAt = new Date();
  await meal.save();
  res.redirect('/familymeal/manage');
});

module.exports = router;