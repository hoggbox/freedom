const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  start: { type: Date, required: true },
  end: Date,
  allDay: { type: Boolean, default: false },
  location: String,
  color: { type: String, default: '#0c2d4a' },
  image: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });
module.exports = mongoose.model('CalendarEvent', schema);