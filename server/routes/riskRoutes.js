// server/routes/riskRoutes.js
const express = require('express');
const axios = require('axios');
const Holding = require('../models/Holding');
const authMiddleware = require('../middleware/authMiddleware');
const { getStockPrice } = require('../services/marketFeed');

const router = express.Router();
const ML_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';

// Get ML Risk Analysis for a single stock
router.get('/stock/:symbol', async (req, res) => {
  try {
    const response = await axios.get(`${ML_URL}/api/ml/risk/${req.params.symbol}`);
    res.json(response.data);
  } catch (err) {
    res.status(502).json({ success: false, message: 'ML Risk Service unavailable.' });
  }
});

// Get ML Risk Meter score for the logged-in user's entire portfolio
router.get('/portfolio', authMiddleware, async (req, res) => {
  try {
    const holdings = await Holding.find({ userId: req.user.userId });
    const formattedHoldings = holdings.map((h) => {
      const live = getStockPrice(h.symbol);
      const price = live ? live.price : h.averageBuyPrice;
      return { symbol: h.symbol, currentValue: price * h.quantity };
    });

    const response = await axios.post(`${ML_URL}/api/ml/portfolio-risk`, {
      holdings: formattedHoldings
    });
    res.json(response.data);
  } catch (err) {
    res.status(502).json({ success: false, message: 'ML Risk Service unavailable.' });
  }
});

module.exports = router;