// server/server.js
// require('dotenv').config();
// const express = require('express');
// const http = require('http');
// const cors = require('cors');
// const mongoose = require('mongoose');
// const { Server } = require('socket.io');
// const { startMarketFeed, getAllStocks, toggleSimulator } = require('./services/marketFeed');

// const app = express();
// const server = http.createServer(app);

// const authRoutes = require('./routes/authRoutes');
// const tradeRoutes = require('./routes/tradeRoutes');

// const riskRoutes = require('./routes/riskRoutes');
// app.use('/api/risk', riskRoutes);

// app.use(cors());
// app.use(express.json());

// const algoRoutes = require('./routes/algoRoutes');
// const { startAlgoEngine } = require('./services/algoWorker');

// app.use('/api/algo', algoRoutes);

// startMarketFeed(io);
// startAlgoEngine(io);

// app.use('/api/auth', authRoutes);
// app.use('/api/trades', tradeRoutes);
// const io = new Server(server, {
//   cors: {
//     origin: 'http://localhost:5173', // Default Vite React port
//     methods: ['GET', 'POST']
//   }
// });


// // Connect to MongoDB
// mongoose.connect(process.env.MONGO_URI)
//   .then(() => console.log('✅ MongoDB Connected'))
//   .catch((err) => console.error('❌ MongoDB Connection Error:', err));

// // Basic health & stock snapshot routes
// app.get('/api/stocks', (req, res) => {
//   res.json({ success: true, data: getAllStocks() });
// });

// app.post('/api/admin/simulator', (req, res) => {
//   const { active } = req.body;
//   const currentState = toggleSimulator(active);
//   res.json({ success: true, simulatorActive: currentState });
// });

// // Socket.io connection listener
// io.on('connection', (socket) => {
//   console.log(`🔌 Client connected: ${socket.id}`);
//   // Immediately send current snapshot on connect
//   socket.emit('market:tick', getAllStocks());

//   socket.on('disconnect', () => {
//     console.log(`🔌 Client disconnected: ${socket.id}`);
//   });
// });

// // Start the live/simulated price engine
// startMarketFeed(io);

// const PORT = process.env.PORT || 5000;
// server.listen(PORT, () => {
//   console.log(`🚀 Nivesh Dhara Server running on http://localhost:${PORT}`);
// });

// server/server.js
require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const { startMarketFeed, getAllStocks, toggleSimulator } = require('./services/marketFeed');
const { startAlgoEngine } = require('./services/algoWorker');

const authRoutes = require('./routes/authRoutes');
const tradeRoutes = require('./routes/tradeRoutes');
const riskRoutes = require('./routes/riskRoutes');
const algoRoutes = require('./routes/algoRoutes');

const app = express();
const server = http.createServer(app);

// 1. Initialize Socket.IO before passing `io` to services
const allowedOrigins = [
  'http://localhost:5173',
  process.env.CLIENT_URL?.replace(/\/$/, ''), // removes any trailing slash
].filter(Boolean);

const corsOrigin = (origin, callback) => {
  if (
    !origin ||
    allowedOrigins.includes(origin) ||
    origin.endsWith('.vercel.app')
  ) {
    callback(null, true);
  } else {
    callback(new Error(`Blocked by CORS: ${origin}`));
  }
};

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  },
});

app.use(
  cors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  })
);
// const allowedOrigins = [
//   'http://localhost:5173',
//   process.env.CLIENT_URL, // e.g., https://nivesh-dhara.vercel.app
// ].filter(Boolean);

// const io = new Server(server, {
//   cors: {
//     origin: allowedOrigins,
//     methods: ['GET', 'POST', 'PATCH', 'DELETE'],
//   },
// });

// app.use(cors({ origin: allowedOrigins }));
// const io = new Server(server, {
//   cors: {
//     origin: 'http://localhost:5173',
//     methods: ['GET', 'POST']
//   }
// });

// 2. Middleware (must come before ALL routes so req.body & CORS work)
// app.use(cors());
app.use(express.json());

// 3. API Routes
app.use('/api/auth', authRoutes);
app.use('/api/trades', tradeRoutes);
app.use('/api/risk', riskRoutes);
app.use('/api/algo', algoRoutes);

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch((err) => console.error('❌ MongoDB Connection Error:', err));

// Basic health & stock snapshot routes
app.get('/api/stocks', (req, res) => {
  res.json({ success: true, data: getAllStocks() });
});

app.post('/api/admin/simulator', (req, res) => {
  const { active } = req.body;
  const currentState = toggleSimulator(active);
  res.json({ success: true, simulatorActive: currentState });
});

// Socket.io connection listener
io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);
  socket.emit('market:tick', getAllStocks());

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// 4. Start background engines once after `io` is ready
startMarketFeed(io);
startAlgoEngine(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Nivesh Dhara Server running on http://localhost:${PORT}`);
});
