const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const GalleryAlbum = require('../models/GalleryAlbum');
const GalleryItem = require('../models/GalleryItem');
const { ensureModerator } = require('../middleware/auth');
const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: path.join(__dirname, '..', 'uploads') });

async function compress(filePath) {
  const out = path.join(uploadDir, path.basename(filePath) + '.jpg');
  await sharp(filePath).resize(1200, 800, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 75 }).toFile(out);
  fs.unlinkSync(filePath);
  return '/uploads/' + path.basename(out);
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
  await new GalleryAlbum({
    title: req.body.title,
    description: req.body.description,
    order: Number(req.body.order) || 0,
    cover
  }).save();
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

router.post('/item/:albumId', ensureModerator, upload.single('file'), async (req, res) => {
  if (!req.file) return res.redirect('/gallery/manage/' + req.params.albumId);
  const src = await compress(req.file.path);
  await new GalleryItem({
    album: req.params.albumId,
    title: req.body.title,
    type: 'image',
    src,
    order: Number(req.body.order) || 0
  }).save();
  res.redirect('/gallery/manage/' + req.params.albumId);
});

router.post('/item/delete/:id', ensureModerator, async (req, res) => {
  const item = await GalleryItem.findById(req.params.id);
  if (item) await GalleryItem.findByIdAndDelete(req.params.id);
  res.redirect('/gallery/manage/' + (item ? item.album : ''));
});

module.exports = router;