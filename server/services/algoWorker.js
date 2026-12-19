// server/services/algoWorker.js
const axios = require('axios');
const AlgoRule = require('../models/AlgoRule');
const { getStockPrice } = require('./marketFeed');
const { executePaperTrade } = require('./tradeExecutor');

const ML_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';

function startAlgoEngine(io) {
  console.log('🤖 Algorithmic Trading Engine Started (Polling every 15s)');

  setInterval(async () => {
    try {
      const activeRules = await AlgoRule.find({ isActive: true });
      if (activeRules.length === 0) return;

      // Cache RSI lookups per cycle so we don't spam Python FastAPI
      const rsiCache = {};

      for (const rule of activeRules) {
        const stock = getStockPrice(rule.symbol);
        if (!stock) continue;

        let conditionMet = false;

        if (rule.indicator === 'PRICE_BELOW') {
          conditionMet = stock.price <= rule.thresholdValue;
        } else if (rule.indicator === 'PRICE_ABOVE') {
          conditionMet = stock.price >= rule.thresholdValue;
        } else if (rule.indicator === 'RSI_BELOW' || rule.indicator === 'RSI_ABOVE') {
          if (rsiCache[rule.symbol] === undefined) {
            try {
              const res = await axios.get(`${ML_URL}/api/ml/risk/${rule.symbol}`);
              rsiCache[rule.symbol] = res.data?.data?.metrics?.rsi14 ?? null;
            } catch {
              rsiCache[rule.symbol] = null;
            }
          }
          const currentRsi = rsiCache[rule.symbol];
          if (currentRsi !== null) {
            conditionMet = rule.indicator === 'RSI_BELOW'
              ? currentRsi <= rule.thresholdValue
              : currentRsi >= rule.thresholdValue;
          }
        }

        if (conditionMet) {
          try {
            const result = await executePaperTrade({
              userId: rule.userId,
              symbol: rule.symbol,
              side: rule.action,
              quantity: rule.quantity,
              executionSource: 'ALGO'
            });

            // Deactivate single-shot rule after execution so it doesn't drain balance repeatedly
            rule.isActive = false;
            rule.lastTriggeredAt = new Date();
            await rule.save();

            console.log(`⚡ Algo Executed: ${result.message}`);
            io.emit('algo:executed', {
              userId: rule.userId.toString(),
              ruleId: rule._id,
              message: result.message,
              order: result.order
            });
          } catch (tradeErr) {
            console.warn(`⚠️ Algo rule ${rule._id} skipped: ${tradeErr.message}`);
          }
        }
      }
    } catch (err) {
      console.error('Algo Engine Error:', err.message);
    }
  }, 15000); // Runs every 15 seconds
}

module.exports = { startAlgoEngine };