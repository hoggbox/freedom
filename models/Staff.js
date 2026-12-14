const mongoose = require('mongoose');
const StaffSchema = new mongoose.Schema({
  name: { type: String, required: true },
  title: String,
  bio: String,
  photo: String,
  photoPosition: { type: String, default: 'center center' },
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true }
}, { timestamps: true });
module.exports = mongoose.model('Staff', StaffSchema);