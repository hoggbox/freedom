const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: true },
  role: String,
  bio: String,
  image: String,
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true }
}, { timestamps: true });
module.exports = mongoose.model('Staff', schema);