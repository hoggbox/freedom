const mongoose = require('mongoose');
const GalleryCommentSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'GalleryItem', required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  parent: { type: mongoose.Schema.Types.ObjectId, ref: 'GalleryComment', default: null }
}, { timestamps: true });
module.exports = mongoose.model('GalleryComment', GalleryCommentSchema);