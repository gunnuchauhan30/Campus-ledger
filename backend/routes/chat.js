const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const Product = require('../models/Product');
const Notification = require('../models/Notification');
const User = require('../models/User');

const GUIDE_TEXT = `👋 Tip from Campus Ledger: chat here to agree on price and a safe on-campus pickup spot, then confirm payment in person before handing the item over. Sellers can mark items as sold from their Dashboard once done.`;

router.post('/message', async (req,res)=>{
  try{
    const {room,sender,text} = req.body;
    const m = new Message({room,sender,text});
    await m.save();

    // room convention: room === productId for listing chats
    const product = await Product.findById(room).catch(()=>null);
    if (product && product.seller && String(product.seller) !== String(sender)) {
      // Buyer messaged the seller — notify the seller
      const buyer = await User.findById(sender).select('name').catch(()=>null);
      await Notification.create({
        recipient: product.seller,
        type: 'new_message',
        title: 'New message about your listing',
        message: `${buyer?.name || 'Someone'} messaged you about "${product.title}".`,
        link: `chat.html?room=${room}`
      });

      // First-ever message in this room from a buyer — drop a one-time guidance
      // message into the room so both sides know how the handoff usually works.
      const priorCount = await Message.countDocuments({ room });
      if (priorCount === 1) {
        const guide = new Message({ room, sender: null, text: GUIDE_TEXT });
        await guide.save();
        const io = req.app.get('io');
        if (io) io.to(room).emit('chatMessage', { room, text: GUIDE_TEXT, senderName: 'Campus Ledger' });
        await Notification.create({
          recipient: product.seller,
          type: 'sale_guide',
          title: 'Someone is interested in your item',
          message: `Here's how to close the sale for "${product.title}": agree on pickup, confirm payment, then mark it sold from your Dashboard.`,
          link: `chat.html?room=${room}`
        });
      }
    }

    res.json(m);
  }catch(e){ console.error(e); res.status(500).json({msg:'err'}); }
});

router.get('/room/:room', async (req,res)=>{
  try{
    const list = await Message.find({room}).populate('sender','name email').sort({createdAt:1});
    res.json(list);
  }catch(e){ res.status(500).json({msg:'err'}); }
});

module.exports = router;
