const mongoose = require('mongoose');
const FamilyMealSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  menu: String,
  description: String,
  pricePerPerson: { type: Number, default: 4 },
  familyMax: { type: Number, default: 16 }
}, { timestamps: true });
module.exports = mongoose.model('FamilyMeal', FamilyMealSchema);