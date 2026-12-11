const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  album: { type: mongoose.Schema.Types.ObjectId, ref: 'GalleryAlbum' },
  title: String,
  type: { type: String, enum: ['image', 'video'], default: 'image' },
  src: { type: String, required: true },
  order: { type: Number, default: 0 }
}, { timestamps: true });
module.exports = mongoose.model('GalleryItem', schema);