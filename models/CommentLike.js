const mongoose = require('mongoose');
const CommentLikeSchema = new mongoose.Schema({
  comment: { type: mongoose.Schema.Types.ObjectId, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['news', 'gallery'], required: true }
}, { timestamps: true });
CommentLikeSchema.index({ comment: 1, user: 1, type: 1 }, { unique: true });
module.exports = mongoose.model('CommentLike', CommentLikeSchema);