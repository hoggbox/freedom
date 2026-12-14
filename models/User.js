const mongoose = require('mongoose');
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'moderator', 'admin'], default: 'user' },
  banned: { type: Boolean, default: false },
  profilePic: { type: String, default: '' },
  birthdate: Date,
  location: String,
  bio: String
}, { timestamps: true });
module.exports = mongoose.model('User', UserSchema);