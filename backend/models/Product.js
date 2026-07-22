const mongoose = require('mongoose');
const ProductSchema = new mongoose.Schema({
  title: String,
  description: String,
  price: Number,
  category: String,
  condition: { type: String, enum: ['New', 'Like New', 'Used'], default: 'Used' },
  campus: String,
  image: String,
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approved: {type:Boolean, default:true},
  createdAt: {type: Date, default: Date.now}
});
module.exports = mongoose.model('Product', ProductSchema);
