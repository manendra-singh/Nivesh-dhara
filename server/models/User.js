const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  
  // Paper trading virtual wallet (Default: ₹10,00,000)
  virtualBalance: { type: Number, default: 1000000, min: 0 },
  
  // UX Preferences from your pitch deck
  preferredLanguage: { type: String, enum: ['en', 'hi'], default: 'en' },
  beginnerMode: { type: Boolean, default: true } // Toggles guided tooltips
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);