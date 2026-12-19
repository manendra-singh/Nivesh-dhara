// server/routes/algoRoutes.js
const express = require('express');
const AlgoRule = require('../models/AlgoRule');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Create a new Algo Rule
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { symbol, action, quantity, indicator, thresholdValue } = req.body;
    const rule = await AlgoRule.create({
      userId: req.user.userId,
      symbol,
      action,
      quantity: Number(quantity),
      indicator,
      thresholdValue: Number(thresholdValue)
    });
    res.status(201).json({ success: true, rule });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Get user's Algo Rules
router.get('/', authMiddleware, async (req, res) => {
  try {
    const rules = await AlgoRule.find({ userId: req.user.userId }).sort({ createdAt: -1 });
    res.json({ success: true, rules });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Toggle rule active/paused
router.patch('/:id/toggle', authMiddleware, async (req, res) => {
  try {
    const rule = await AlgoRule.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!rule) return res.status(404).json({ success: false, message: 'Rule not found.' });

    rule.isActive = !rule.isActive;
    await rule.save();
    res.json({ success: true, rule });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete a rule
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await AlgoRule.deleteOne({ _id: req.params.id, userId: req.user.userId });
    res.json({ success: true, message: 'Rule deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;