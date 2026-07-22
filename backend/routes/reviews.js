const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const { requireAuth } = require('../middleware/auth');

// GET all reviews for a product + average rating
router.get('/product/:productId', async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.productId })
      .populate('user', 'name')
      .sort({ createdAt: -1 });
    const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
    res.json({ reviews, average: Math.round(avg * 10) / 10, count: reviews.length });
  } catch (e) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// POST create or update my review for a product (one per user per product)
router.post('/product/:productId', requireAuth, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const r = Math.round(Number(rating));
    if (!r || r < 1 || r > 5) return res.status(400).json({ msg: 'Rating must be 1-5' });
    const review = await Review.findOneAndUpdate(
      { product: req.params.productId, user: req.userId },
      { rating: r, comment: (comment || '').slice(0, 500), createdAt: new Date() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json(review);
  } catch (e) {
    console.error(e);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
