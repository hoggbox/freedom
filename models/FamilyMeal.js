const mongoose = require('mongoose');
const FamilyMealSchema = new mongoose.Schema({
  menu: String,
  pricePerPerson: { type: Number, default: 4 },
  familyMax: { type: Number, default: 16 },
  description: String,
  updatedAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('FamilyMeal', FamilyMealSchema);