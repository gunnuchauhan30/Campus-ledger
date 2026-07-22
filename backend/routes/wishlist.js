const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');

// GET my wishlist (full product docs)
router.get('/', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).populate({
      path: 'wishlist',
      populate: { path: 'seller', select: 'name email campus' }
    });
    res.json(user.wishlist || []);
  } catch (e) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// POST toggle a product in/out of my wishlist -> { added: true|false }
router.post('/:productId/toggle', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const idx = user.wishlist.findIndex(id => String(id) === req.params.productId);
    let added;
    if (idx >= 0) { user.wishlist.splice(idx, 1); added = false; }
    else { user.wishlist.push(req.params.productId); added = true; }
    await user.save();
    res.json({ added, count: user.wishlist.length });
  } catch (e) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
