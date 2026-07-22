const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Product = require('../models/Product');
const Notification = require('../models/Notification');
const { requireAuth } = require('../middleware/auth');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, uploadsDir); },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: function (req, file, cb) {
    if (!ALLOWED_TYPES.includes(file.mimetype)) return cb(new Error('Only image files are allowed'));
    cb(null, true);
  }
});

// Create listing — requires auth; seller is taken from the verified token, never from the client.
router.post('/', requireAuth, upload.single('image'), async (req, res) => {
  try {
    const { title, description, price, category, condition, campus } = req.body;
    if (!title || price === undefined) return res.status(400).json({ msg: 'Title and price are required' });
    const image = req.file ? '/uploads/' + req.file.filename : '';
    const product = new Product({ title, description, price, category, condition, campus, image, seller: req.userId });
    await product.save();

    // Confirm to the seller
    await Notification.create({
      recipient: req.userId,
      type: 'listing_live',
      title: 'Your listing is live',
      message: `"${product.title}" is now visible to everyone on the ledger.`,
      link: `product.html?id=${product._id}`
    });

    // Broadcast to everyone currently browsing so they see a live toast
    const io = req.app.get('io');
    if (io) {
      io.emit('newListing', {
        id: product._id,
        title: product.title,
        category: product.category,
        campus: product.campus,
        price: product.price
      });
    }

    res.status(201).json(product);
  } catch (e) {
    console.error(e);
    res.status(500).json({ msg: e.message || 'Server error' });
  }
});

router.get('/', async (req, res) => {
  try {
    const q = req.query.q || '';
    const cat = req.query.category;
    const campus = req.query.campus;
    const minPrice = req.query.minPrice;
    const maxPrice = req.query.maxPrice;
    const condition = req.query.condition;
    const sort = req.query.sort || 'newest';

    let filter = { approved: true };
    if (q) filter.title = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (cat) filter.category = cat;
    if (condition) filter.condition = condition;
    if (campus) filter.campus = new RegExp(campus.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 }
    };
    const sortBy = sortMap[sort] || sortMap.newest;

    const products = await Product.find(filter).populate('seller', 'name email campus').sort(sortBy);
    res.json(products);
  } catch (e) {
    console.error(e);
    res.status(500).json({ msg: 'Server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const p = await Product.findById(req.params.id).populate('seller', 'name email campus');
    if (!p) return res.status(404).json({ msg: 'Listing not found' });
    res.json(p);
  } catch (e) {
    res.status(404).json({ msg: 'Listing not found' });
  }
});

// Delete listing — only the original seller can remove it.
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ msg: 'Listing not found' });
    if (String(p.seller) !== String(req.userId)) return res.status(403).json({ msg: 'Not your listing' });
    await p.deleteOne();
    res.json({ msg: 'Deleted' });
  } catch (e) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
