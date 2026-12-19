// server/routes/tradeRoutes.js
const express = require('express');
const User = require('../models/User');
const Holding = require('../models/Holding');
const Order = require('../models/Order');
const authMiddleware = require('../middleware/authMiddleware');
const { getStockPrice } = require('../services/marketFeed');

const router = express.Router();

// Execute BUY or SELL Paper Trade
router.post('/execute', authMiddleware, async (req, res) => {
  try {
    const { symbol, side, quantity, executionSource } = req.body;
    const qty = Number(quantity);

    if (!symbol || !['BUY', 'SELL'].includes(side) || qty <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid order parameters.' });
    }

    const stock = getStockPrice(symbol);
    if (!stock) {
      return res.status(404).json({ success: false, message: 'Stock symbol not supported.' });
    }

    const user = await User.findById(req.user.userId);
    const totalAmount = Number((stock.price * qty).toFixed(2));

    if (side === 'BUY') {
      if (user.virtualBalance < totalAmount) {
        return res.status(400).json({ success: false, message: 'Insufficient virtual balance.' });
      }

      // Deduct balance
      user.virtualBalance = Number((user.virtualBalance - totalAmount).toFixed(2));
      await user.save();

      // Update or create holding with weighted average price
      let holding = await Holding.findOne({ userId: user._id, symbol: stock.symbol });
      if (holding) {
        const totalCost = (holding.quantity * holding.averageBuyPrice) + totalAmount;
        const newQuantity = holding.quantity + qty;
        holding.averageBuyPrice = Number((totalCost / newQuantity).toFixed(2));
        holding.quantity = newQuantity;
        await holding.save();
      } else {
        holding = await Holding.create({
          userId: user._id,
          symbol: stock.symbol,
          companyName: stock.name,
          sector: stock.sector,
          quantity: qty,
          averageBuyPrice: stock.price
        });
      }
    } else if (side === 'SELL') {
      const holding = await Holding.findOne({ userId: user._id, symbol: stock.symbol });
      if (!holding || holding.quantity < qty) {
        return res.status(400).json({ success: false, message: 'Insufficient shares to sell.' });
      }

      // Credit balance
      user.virtualBalance = Number((user.virtualBalance + totalAmount).toFixed(2));
      await user.save();

      // Reduce or delete holding
      if (holding.quantity === qty) {
        await Holding.deleteOne({ _id: holding._id });
      } else {
        holding.quantity -= qty;
        await holding.save();
      }
    }

    // Log order in ledger
    const order = await Order.create({
      userId: user._id,
      symbol: stock.symbol,
      side,
      executionSource: executionSource || 'MANUAL',
      quantity: qty,
      executedPrice: stock.price,
      totalAmount
    });

    res.json({
      success: true,
      message: `${side} order executed for ${qty} shares of ${stock.symbol} at ₹${stock.price}`,
      virtualBalance: user.virtualBalance,
      order
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Smart Portfolio Analyzer Endpoint
router.get('/portfolio', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('virtualBalance name');
    const holdings = await Holding.find({ userId: req.user.userId });

    let totalInvested = 0;
    let currentPortfolioValue = 0;
    const sectorMap = {};

    const enrichedHoldings = holdings.map((h) => {
      const liveStock = getStockPrice(h.symbol);
      const currentPrice = liveStock ? liveStock.price : h.averageBuyPrice;
      const invested = h.quantity * h.averageBuyPrice;
      const currentVal = h.quantity * currentPrice;
      const pnl = currentVal - invested;
      const pnlPercent = ((pnl / invested) * 100).toFixed(2);

      totalInvested += invested;
      currentPortfolioValue += currentVal;

      // Track sector diversification
      sectorMap[h.sector] = (sectorMap[h.sector] || 0) + currentVal;

      return {
        symbol: h.symbol,
        companyName: h.companyName,
        sector: h.sector,
        quantity: h.quantity,
        averageBuyPrice: h.averageBuyPrice,
        currentPrice,
        invested: Number(invested.toFixed(2)),
        currentValue: Number(currentVal.toFixed(2)),
        pnl: Number(pnl.toFixed(2)),
        pnlPercent: Number(pnlPercent)
      };
    });

    const totalPnL = Number((currentPortfolioValue - totalInvested).toFixed(2));
    const totalPnLPercent = totalInvested > 0 ? Number(((totalPnL / totalInvested) * 100).toFixed(2)) : 0;

    // Format sector diversification for frontend pie chart
    const diversification = Object.keys(sectorMap).map((sector) => ({
      sector,
      value: Number(sectorMap[sector].toFixed(2)),
      percentage: currentPortfolioValue > 0 ? Number(((sectorMap[sector] / currentPortfolioValue) * 100).toFixed(1)) : 0
    }));

    res.json({
      success: true,
      summary: {
        virtualBalance: user.virtualBalance,
        totalInvested: Number(totalInvested.toFixed(2)),
        currentPortfolioValue: Number(currentPortfolioValue.toFixed(2)),
        totalPnL,
        totalPnLPercent
      },
      holdings: enrichedHoldings,
      diversification
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Order History Ledger
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.userId }).sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;