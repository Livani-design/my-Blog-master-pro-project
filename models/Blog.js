const mongoose = require('mongoose');

const BlogSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  approveStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  dateCreated: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Blog', BlogSchema);