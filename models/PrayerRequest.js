const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: String,
  email: String,
  request: { type: String, required: true },
  anonymous: { type: Boolean, default: false },
  status: { type: String, default: 'new' }
}, { timestamps: true });
module.exports = mongoose.model('PrayerRequest', schema);