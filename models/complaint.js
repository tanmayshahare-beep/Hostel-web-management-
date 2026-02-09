const mongoose = require('mongoose');

const ComplaintSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  hostel: String,
  room: String,
  type: String,
  details: String,
  status: String,
  createdAt: { type: Date, default: Date.now },
  upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }] // Add this field
});

module.exports = mongoose.model('Complaint', ComplaintSchema);
