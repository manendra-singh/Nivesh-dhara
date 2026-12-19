// server/models/AlgoRule.js
const mongoose = require('mongoose');

const algoRuleSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  symbol: { type: String, required: true, uppercase: true },
  action: { type: String, enum: ['BUY', 'SELL'], required: true },
  quantity: { type: Number, required: true, min: 1 },
  indicator: {
    type: String,
    enum: ['PRICE_BELOW', 'PRICE_ABOVE', 'RSI_BELOW', 'RSI_ABOVE'],
    required: true
  },
  thresholdValue: { type: Number, required: true },
  isActive: { type: Boolean, default: true },
  lastTriggeredAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('AlgoRule', algoRuleSchema);