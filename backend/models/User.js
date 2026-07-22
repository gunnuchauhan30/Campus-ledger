const mongoose = require('mongoose');
const UserSchema = new mongoose.Schema({
  name: {type:String, required:true},
  email: {type:String, required:true, unique:true},
  password: {type:String, required:true},
  campus: {type:String},
  universityId: {type:String},
  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  role: {type:String, default:'student'},
  createdAt: {type: Date, default: Date.now}
});
module.exports = mongoose.model('User', UserSchema);
