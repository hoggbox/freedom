const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const News = require('../models/News');
const Comment = require('../models/Comment');
const CommentLike = require('../models/CommentLike');
const { ensureModerator } = require('../middleware/auth');
const router = express.Router();

const upload = multer({ dest: path.join(__dirname, '..', 'uploads') });

async function compressImage(filePath) {
  const buffer = await sharp(filePath).resize(1200, 800, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 75 }).toBuffer();
  fs.unlinkSync(filePath);
  return 'data:image/jpeg;base64,' + buffer.toString('base64');
}

router.get('/manage', ensureModerator, async (req, res) => {
  const news = await News.find().sort({ createdAt: -1 }).populate('author', 'name profilePic');
  res.render('news-manage', { news, user: req.user });
});

router.get('/', async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = 6;
  const skip = (page - 1) * limit;
  const sort = req.query.sort === 'oldest' ? 1 : -1;
  const [news, total] = await Promise.all([
    News.find({ published: true }).sort({ createdAt: sort }).skip(skip).limit(limit).populate('author', 'name profilePic'),
    News.countDocuments({ published: true })
  ]);
  res.json({ news, page, totalPages: Math.ceil(total / limit), total });
});

router.get('/:id', async (req, res) => {
  const item = await News.findById(req.params.id).populate('author', 'name profilePic');
  if (!item) return res.status(404).json({ error: 'Not found' });
  const comments = await Comment.find({ news: item._id, parent: null }).sort({ createdAt: -1 }).populate('author', 'name profilePic');
  const replies = await Comment.find({ news: item._id, parent: { $ne: null } }).sort({ createdAt: 1 }).populate('author', 'name profilePic');
  const all = [...comments, ...replies];
  const likeCounts = {};
  for (const c of all) likeCounts[c._id] = await CommentLike.countDocuments({ comment: c._id, type: 'news' });
  res.json({ news: item, comments, replies, likeCounts });
});

router.post('/', ensureModerator, upload.single('image'), async (req, res) => {
  let image = null;
  if (req.file) image = await compressImage(req.file.path);
  await new News({ title: req.body.title, content: req.body.content, excerpt: req.body.excerpt, image, author: req.user._id, published: true }).save();
  res.redirect('/news/manage');
});

router.post('/edit/:id', ensureModerator, upload.single('image'), async (req, res) => {
  const item = await News.findById(req.params.id);
  if (!item) return res.redirect('/news/manage');
  item.title = req.body.title;
  item.content = req.body.content;
  item.excerpt = req.body.excerpt;
  if (req.file) item.image = await compressImage(req.file.path);
  await item.save();
  res.redirect('/news/manage');
});

router.post('/delete/:id', ensureModerator, async (req, res) => {
  await News.findByIdAndDelete(req.params.id);
  await Comment.deleteMany({ news: req.params.id });
  res.redirect('/news/manage');
});

router.post('/:id/comment', async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: 'Login required' });
  if (req.user.banned) return res.status(403).json({ error: 'Banned' });
  await new Comment({ news: req.params.id, author: req.user._id, content: req.body.content, parent: req.body.parent || null }).save();
  res.json({ success: true });
});

router.post('/comment/:id/like', async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: 'Login required' });
  const existing = await CommentLike.findOne({ comment: req.params.id, user: req.user._id, type: 'news' });
  if (existing) { await CommentLike.findByIdAndDelete(existing._id); return res.json({ liked: false }); }
  await new CommentLike({ comment: req.params.id, user: req.user._id, type: 'news' }).save();
  res.json({ liked: true });
});

router.post('/comment/delete/:id', async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: 'Login required' });
  const comment = await Comment.findById(req.params.id);
  if (!comment) return res.status(404).json({ error: 'Not found' });
  const canDelete = String(comment.author) === String(req.user._id) || req.user.role === 'moderator' || req.user.email === 'imhoggbox@gmail.com';
  if (!canDelete) return res.status(403).json({ error: 'Not allowed' });
  await Comment.deleteMany({ $or: [{ _id: comment._id }, { parent: comment._id }] });
  res.json({ success: true });
});

module.exports = router;