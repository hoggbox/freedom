const mongoose = require('mongoose');
const GalleryLikeSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'GalleryItem', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
GalleryLikeSchema.index({ item: 1, user: 1 }, { unique: true });
module.exports = mongoose.model('GalleryLike', GalleryLikeSchema);