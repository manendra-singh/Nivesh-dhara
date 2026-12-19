const mongoose = require('mongoose');

const holdingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  symbol: { type: String, required: true, uppercase: true }, // e.g., "RELIANCE.NS" or "AAPL"
  companyName: { type: String, required: true },
  sector: { type: String, default: 'General' }, // Used for diversification pie chart
  quantity: { type: Number, required: true, min: 1 },
  averageBuyPrice: { type: Number, required: true }
}, { timestamps: true });

// Ensure one holding document per stock per user
holdingSchema.index({ userId: 1, symbol: 1 }, { unique: true });

module.exports = mongoose.model('Holding', holdingSchema);