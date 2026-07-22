const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { requireAuth } = require('../middleware/auth');

// My notifications, most recent first
router.get('/', requireAuth, async (req, res) => {
  try {
    const list = await Notification.find({ recipient: req.userId }).sort({ createdAt: -1 }).limit(30);
    const unread = await Notification.countDocuments({ recipient: req.userId, read: false });
    res.json({ notifications: list, unread });
  } catch (e) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// Mark one as read
router.post('/:id/read', requireAuth, async (req, res) => {
  try {
    const n = await Notification.findOne({ _id: req.params.id, recipient: req.userId });
    if (!n) return res.status(404).json({ msg: 'Not found' });
    n.read = true;
    await n.save();
    res.json(n);
  } catch (e) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// Mark all as read
router.post('/read-all', requireAuth, async (req, res) => {
  try {
    await Notification.updateMany({ recipient: req.userId, read: false }, { $set: { read: true } });
    res.json({ msg: 'ok' });
  } catch (e) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
