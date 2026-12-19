// server/services/marketFeed.js
const axios = require('axios');

// Initial watchlist with realistic base prices (in INR)
const stockCatalog = {
  'RELIANCE.NS': { symbol: 'RELIANCE.NS', name: 'Reliance Industries', sector: 'Energy', price: 2945.50, prevClose: 2920.00 },
  'TCS.NS':      { symbol: 'TCS.NS',      name: 'Tata Consultancy Services', sector: 'IT', price: 4120.75, prevClose: 4150.00 },
  'HDFCBANK.NS': { symbol: 'HDFCBANK.NS', name: 'HDFC Bank Ltd', sector: 'Banking', price: 1685.20, prevClose: 1670.00 },
  'INFY.NS':     { symbol: 'INFY.NS',     name: 'Infosys Ltd', sector: 'IT', price: 1840.00, prevClose: 1825.50 },
  'TATAMOTORS.NS':{ symbol: 'TATAMOTORS.NS', name: 'Tata Motors Ltd', sector: 'Automobile', price: 965.40, prevClose: 980.00 },
  'ITC.NS':      { symbol: 'ITC.NS',      name: 'ITC Ltd', sector: 'FMCG', price: 492.15, prevClose: 488.00 }
};

let isSimulatorActive = process.env.SIMULATOR_MODE === 'true';

// Generates a realistic micro-tick (-0.35% to +0.35%)
function generateSimulatedTick(currentPrice) {
  const volatility = 0.0035; 
  const changePercent = (Math.random() * 2 - 1) * volatility;
  const newPrice = currentPrice * (1 + changePercent);
  return Number(newPrice.toFixed(2));
}

function startMarketFeed(io) {
  console.log(`📈 Market Feed Started | Simulator Mode: ${isSimulatorActive ? 'ON' : 'OFF'}`);

  setInterval(() => {
    if (isSimulatorActive) {
      Object.keys(stockCatalog).forEach((symbol) => {
        const stock = stockCatalog[symbol];
        stock.price = generateSimulatedTick(stock.price);
        stock.change = Number((stock.price - stock.prevClose).toFixed(2));
        stock.changePercent = Number(((stock.change / stock.prevClose) * 100).toFixed(2));
        stock.timestamp = new Date().toISOString();
      });

      // Broadcast live prices to all connected React clients
      io.emit('market:tick', Object.values(stockCatalog));
    }
  }, 2000); // Updates every 2 seconds
}

function getStockPrice(symbol) {
  return stockCatalog[symbol.toUpperCase()] || null;
}

function getAllStocks() {
  return Object.values(stockCatalog);
}

function toggleSimulator(status) {
  isSimulatorActive = Boolean(status);
  return isSimulatorActive;
}

module.exports = {
  startMarketFeed,
  getStockPrice,
  getAllStocks,
  toggleSimulator
};