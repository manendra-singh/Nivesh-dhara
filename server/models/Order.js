const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  symbol: { type: String, required: true, uppercase: true },
  side: { type: String, enum: ['BUY', 'SELL'], required: true },
  executionSource: { type: String, enum: ['MANUAL', 'ALGO', 'VOICE'], default: 'MANUAL' },
  quantity: { type: Number, required: true, min: 1 },
  executedPrice: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  status: { type: String, enum: ['EXECUTED', 'FAILED'], default: 'EXECUTED' }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);