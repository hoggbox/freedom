const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const GalleryAlbum = require('../models/GalleryAlbum');
const GalleryItem = require('../models/GalleryItem');
const GalleryLike = require('../models/GalleryLike');
const GalleryComment = require('../models/GalleryComment');
const CommentLike = require('../models/CommentLike');
const { ensureModerator } = require('../middleware/auth');
const router = express.Router();

const upload = multer({ dest: path.join(__dirname, '..', 'uploads') });

async function compress(filePath) {
  const buffer = await sharp(filePath).resize(1200, 800, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 75 }).toBuffer();
  fs.unlinkSync(filePath);
  return 'data:image/jpeg;base64,' + buffer.toString('base64');
}

router.get('/albums', async (req, res) => {
  const albums = await GalleryAlbum.find({ active: true }).sort({ order: 1 });
  const withCovers = await Promise.all(albums.map(async a => {
    let cover = a.cover;
    if (!cover) {
      const first = await GalleryItem.findOne({ album: a._id }).sort({ order: 1 });
      if (first) cover = first.src;
    }
    return { ...a.toObject(), cover };
  }));
  res.json(withCovers);
});

router.get('/album/:id', async (req, res) => {
  const album = await GalleryAlbum.findById(req.params.id);
  const items = await GalleryItem.find({ album: req.params.id }).sort({ order: 1 });
  res.json({ album, items });
});

router.get('/item/:id', async (req, res) => {
  const item = await GalleryItem.findById(req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  const likes = await GalleryLike.countDocuments({ item: item._id });
  const liked = req.isAuthenticated() ? !!(await GalleryLike.findOne({ item: item._id, user: req.user._id })) : false;
  const comments = await GalleryComment.find({ item: item._id, parent: null }).sort({ createdAt: -1 }).populate('author', 'name profilePic');
  const replies = await GalleryComment.find({ item: item._id, parent: { $ne: null } }).sort({ createdAt: 1 }).populate('author', 'name profilePic');
  const all = [...comments, ...replies];
  const likeCounts = {};
  for (const c of all) likeCounts[c._id] = await CommentLike.countDocuments({ comment: c._id, type: 'gallery' });
  res.json({ item, likes, liked, comments, replies, likeCounts });
});

router.get('/manage', ensureModerator, async (req, res) => {
  const albums = await GalleryAlbum.find().sort({ order: 1 });
  res.render('gallery-manage', { albums, user: req.user });
});

router.get('/manage/:id', ensureModerator, async (req, res) => {
  const album = await GalleryAlbum.findById(req.params.id);
  const items = await GalleryItem.find({ album: req.params.id }).sort({ order: 1 });
  res.render('gallery-album-manage', { album, items, user: req.user });
});

router.post('/album', ensureModerator, upload.single('cover'), async (req, res) => {
  let cover = null;
  if (req.file) cover = await compress(req.file.path);
  await new GalleryAlbum({ title: req.body.title, description: req.body.description, order: Number(req.body.order) || 0, cover }).save();
  res.redirect('/gallery/manage');
});

router.post('/album/edit/:id', ensureModerator, upload.single('cover'), async (req, res) => {
  const album = await GalleryAlbum.findById(req.params.id);
  if (!album) return res.redirect('/gallery/manage');
  album.title = req.body.title;
  album.description = req.body.description;
  album.order = Number(req.body.order) || 0;
  album.active = req.body.active === 'on';
  if (req.file) album.cover = await compress(req.file.path);
  await album.save();
  res.redirect('/gallery/manage');
});

router.post('/album/delete/:id', ensureModerator, async (req, res) => {
  await GalleryItem.deleteMany({ album: req.params.id });
  await GalleryAlbum.findByIdAndDelete(req.params.id);
  res.redirect('/gallery/manage');
});

router.post('/album/:id/reorder', ensureModerator, async (req, res) => {
  const ids = req.body.ids || [];
  for (let i = 0; i < ids.length; i++) await GalleryItem.findByIdAndUpdate(ids[i], { order: i });
  res.json({ success: true });
});

router.post('/item/:albumId', ensureModerator, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  try {
    const src = await compress(req.file.path);
    await new GalleryItem({ album: req.params.albumId, title: req.body.title || '', type: 'image', src, order: Number(req.body.order) || 0 }).save();
    res.json({ success: true, src });
  } catch (err) {
    console.error('Upload failed:', err);
    res.status(500).json({ error: 'Upload failed' });
  }
});

router.post('/item/delete/:id', ensureModerator, async (req, res) => {
  const item = await GalleryItem.findById(req.params.id);
  if (item) await GalleryItem.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

router.post('/item/:id/like', async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: 'Login required' });
  const existing = await GalleryLike.findOne({ item: req.params.id, user: req.user._id });
  if (existing) { await GalleryLike.findByIdAndDelete(existing._id); return res.json({ liked: false }); }
  await new GalleryLike({ item: req.params.id, user: req.user._id }).save();
  res.json({ liked: true });
});

router.post('/item/:id/comment', async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: 'Login required' });
  if (req.user.banned) return res.status(403).json({ error: 'Banned' });
  await new GalleryComment({ item: req.params.id, author: req.user._id, content: req.body.content, parent: req.body.parent || null }).save();
  res.json({ success: true });
});

router.post('/comment/:id/like', async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: 'Login required' });
  const existing = await CommentLike.findOne({ comment: req.params.id, user: req.user._id, type: 'gallery' });
  if (existing) { await CommentLike.findByIdAndDelete(existing._id); return res.json({ liked: false }); }
  await new CommentLike({ comment: req.params.id, user: req.user._id, type: 'gallery' }).save();
  res.json({ liked: true });
});

router.post('/comment/delete/:id', async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: 'Login required' });
  const comment = await GalleryComment.findById(req.params.id);
  if (!comment) return res.status(404).json({ error: 'Not found' });
  const canDelete = String(comment.author) === String(req.user._id) || req.user.role === 'moderator' || req.user.email === 'imhoggbox@gmail.com';
  if (!canDelete) return res.status(403).json({ error: 'Not allowed' });
  await GalleryComment.deleteMany({ $or: [{ _id: comment._id }, { parent: comment._id }] });
  res.json({ success: true });
});

module.exports = router;