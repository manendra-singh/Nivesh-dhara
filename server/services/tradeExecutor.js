// server/services/tradeExecutor.js
const User = require('../models/User');
const Holding = require('../models/Holding');
const Order = require('../models/Order');
const { getStockPrice } = require('./marketFeed');

async function executePaperTrade({ userId, symbol, side, quantity, executionSource = 'MANUAL' }) {
  const qty = Number(quantity);
  if (!symbol || !['BUY', 'SELL'].includes(side) || qty <= 0) {
    throw new Error('Invalid order parameters.');
  }

  const stock = getStockPrice(symbol);
  if (!stock) {
    throw new Error('Stock symbol not supported.');
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found.');
  }

  const totalAmount = Number((stock.price * qty).toFixed(2));

  if (side === 'BUY') {
    if (user.virtualBalance < totalAmount) {
      throw new Error('Insufficient virtual balance.');
    }

    user.virtualBalance = Number((user.virtualBalance - totalAmount).toFixed(2));
    await user.save();

    let holding = await Holding.findOne({ userId: user._id, symbol: stock.symbol });
    if (holding) {
      const totalCost = (holding.quantity * holding.averageBuyPrice) + totalAmount;
      const newQuantity = holding.quantity + qty;
      holding.averageBuyPrice = Number((totalCost / newQuantity).toFixed(2));
      holding.quantity = newQuantity;
      await holding.save();
    } else {
      await Holding.create({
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
      throw new Error('Insufficient shares to sell.');
    }

    user.virtualBalance = Number((user.virtualBalance + totalAmount).toFixed(2));
    await user.save();

    if (holding.quantity === qty) {
      await Holding.deleteOne({ _id: holding._id });
    } else {
      holding.quantity -= qty;
      await holding.save();
    }
  }

  const order = await Order.create({
    userId: user._id,
    symbol: stock.symbol,
    side,
    executionSource,
    quantity: qty,
    executedPrice: stock.price,
    totalAmount
  });

  return {
    message: `${side} order executed for ${qty} shares of ${stock.symbol} at ₹${stock.price}`,
    virtualBalance: user.virtualBalance,
    order
  };
}

module.exports = { executePaperTrade };