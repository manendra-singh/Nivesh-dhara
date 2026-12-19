// client/src/App.jsx
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useTranslation } from 'react-i18next';
// import { Mic, ShieldAlert, TrendingUp, BookOpen, Globe, Sparkles } from 'lucide-react';
import API from './services/api';
import { useVoiceTrade } from './hooks/useVoiceTrade';
import LiveStockChart from './components/LiveStockChart';
import { AlgoBuilderPanel, LearningHubPanel } from './components/SecondaryTabs';
import { Mic, ShieldAlert, TrendingUp, BookOpen, Globe, Sparkles, LogOut } from 'lucide-react';
import AuthScreen from './components/AuthScreen';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const socket = io(SOCKET_URL);
// const socket = io('http://localhost:5000');

export default function App() {
  const { t, i18n } = useTranslation();
  const [stocks, setStocks] = useState([]);
  const [selectedStock, setSelectedStock] = useState(null);
  const [riskData, setRiskData] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [beginnerMode, setBeginnerMode] = useState(true);
  const [qty, setQty] = useState(1);
  const [statusMsg, setStatusMsg] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'algo' | 'learn'
  const [priceHistory, setPriceHistory] = useState({});
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('nivesh_user');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    if (currentUser) {
      fetchPortfolio();
    }
  }, [currentUser]);

  const handleLogout = () => {
    localStorage.removeItem('nivesh_token');
    localStorage.removeItem('nivesh_user');
    setCurrentUser(null);
    setPortfolio(null);
    setSelectedStock(null);
  };

  // Auto-login demo user if no token exists yet
  useEffect(() => {
    async function initSession() {
      if (!localStorage.getItem('nivesh_token')) {
        try {
          const res = await API.post('/auth/login', {
            email: 'utsav@test.com',
            password: 'password123'
          });
          localStorage.setItem('nivesh_token', res.data.token);
        } catch {
          console.warn('Register utsav@test.com or log in to trade.');
        }
      }
      fetchPortfolio();
    }
    initSession();
  }, []);

  // Listen for live 2-second price ticks & Algo execution alerts
  useEffect(() => {
    socket.on('market:tick', (liveList) => {
      setStocks(liveList);
      const now = new Date().toLocaleTimeString();
      setPriceHistory((prev) => {
        const updated = { ...prev };
        liveList.forEach((s) => {
          const series = updated[s.symbol] || [];
          updated[s.symbol] = [...series.slice(-24), { time: now, price: s.price }];
        });
        return updated;
      });
    });

    socket.on('algo:executed', (payload) => {
      setStatusMsg(`🤖 Algo Triggered: ${payload.message}`);
      fetchPortfolio();
    });

    return () => {
      socket.off('market:tick');
      socket.off('algo:executed');
    };
  }, []);

  const fetchPortfolio = async () => {
    try {
      const res = await API.get('/trades/portfolio');
      setPortfolio(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch ML Risk Analysis from Python FastAPI when a stock is clicked
  const handleSelectStock = async (stock) => {
    setSelectedStock(stock);
    setRiskData(null);
    try {
      const res = await API.get(`/risk/stock/${stock.symbol}`);
      setRiskData(res.data.data);
    } catch {
      setRiskData(null);
    }
  };

  // Execute Paper Trade (Manual or Voice)
  const executeTrade = async (side, symbolOverride, qtyOverride, source = 'MANUAL') => {
    const targetSymbol = symbolOverride || selectedStock?.symbol;
    const targetQty = qtyOverride || qty;
    if (!targetSymbol) return;

    try {
      const res = await API.post('/trades/execute', {
        symbol: targetSymbol,
        side,
        quantity: Number(targetQty),
        executionSource: source
      });
      setStatusMsg(`✅ ${res.data.message}`);
      fetchPortfolio();
    } catch (err) {
      setStatusMsg(`❌ ${err.response?.data?.message || 'Trade failed'}`);
    }
  };

  // Voice Command Handler
  const { listening, startListening } = useVoiceTrade(({ side, quantity, symbol }) => {
    executeTrade(side, symbol, quantity, 'VOICE');
  });

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'en' ? 'hi' : 'en';
    i18n.changeLanguage(nextLang);
  };

  if (!currentUser) {
    return <AuthScreen onAuthSuccess={(user) => setCurrentUser(user)} />;
  }
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      {/* Top Navigation Bar */}
      <header className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <TrendingUp className="w-8 h-8 text-emerald-400" />
          <h1 className="text-2xl font-bold tracking-tight text-white">{t('appName')}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Virtual Balance Pill */}
          <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-lg">
            <span className="text-xs text-slate-400 block">{t('virtualBalance')}</span>
            <span className="text-emerald-400 font-bold">
              ₹{portfolio?.summary?.virtualBalance?.toLocaleString('en-IN') || '10,00,000'}
            </span>
          </div>

          {/* Voice Trade Button */}
          <button
            onClick={startListening}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${listening ? 'bg-rose-600 animate-pulse' : 'bg-indigo-600 hover:bg-indigo-500'
              }`}
          >
            <Mic className="w-4 h-4" />
            {listening ? 'Listening...' : 'Voice Trade'}
          </button>

          {/* Beginner Mode Toggle */}
          <button
            onClick={() => setBeginnerMode(!beginnerMode)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm border ${beginnerMode
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
              : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
          >
            <Sparkles className="w-4 h-4" />
            {t('beginnerMode')}: {beginnerMode ? 'ON' : 'OFF'}
          </button>

          {/* English / Hindi Switch */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 px-3 py-2 rounded-lg text-sm hover:border-slate-500"
          >
            <Globe className="w-4 h-4 text-sky-400" />
            {i18n.language === 'en' ? 'हिंदी' : 'English'}
          </button>

          <button
            onClick={handleLogout}
            title="Logout"
            className="flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 px-3 py-2 rounded-lg text-sm"
          >
            <LogOut className="w-4 h-4" />
            <span>{currentUser.name.split(' ')[0]}</span>
          </button>
        </div>
      </header>

      {/* Live Status / Trade Toast */}
      {statusMsg && (
        <div className="max-w-7xl mx-auto mt-4 bg-slate-900 border border-emerald-500/40 text-emerald-300 px-4 py-2.5 rounded-lg flex justify-between">
          <span>{statusMsg}</span>
          <button onClick={() => setStatusMsg('')} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Beginner Guided Tip Banner */}
      {beginnerMode && (
        <div className="max-w-7xl mx-auto mt-4 bg-amber-500/10 border border-amber-500/30 text-amber-200 px-4 py-3 rounded-lg flex items-center gap-3 text-sm">
          <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <p>{t('beginnerTipMarket')}</p>
            <p className="text-xs text-amber-300/80 mt-0.5">{t('voiceHint')}</p>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="max-w-7xl mx-auto mt-6 flex gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'dashboard', label: t('liveMarket') },
          { id: 'algo', label: t('algoTrading') },
          { id: 'learn', label: t('learnHub') }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${activeTab === tab.id
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'algo' && <AlgoBuilderPanel stocks={stocks} />}
      {activeTab === 'learn' && <LearningHubPanel />}
      {activeTab === 'dashboard' && (
        <main className="max-w-7xl mx-auto mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Inside Column 2, right below the stock header flex div: */}
          {/* <LiveStockChart data={priceHistory[selectedStock.symbol] || []} isUp={selectedStock.change >= 0} /> */}
          {/* ...keep existing Column 1, 2, 3 code... */}
        </main>
      )}

      {/* Main 3-Column Workspace */}
      <main className="max-w-7xl mx-auto mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Live Watchlist */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-4">{t('liveMarket')}</h2>
          <div className="space-y-2.5">
            {stocks.map((s) => {
              const isUp = s.change >= 0;
              return (
                <div
                  key={s.symbol}
                  onClick={() => handleSelectStock(s)}
                  className={`p-3 rounded-lg border cursor-pointer transition flex justify-between items-center ${selectedStock?.symbol === s.symbol
                    ? 'bg-slate-800 border-emerald-500'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                >
                  <div>
                    <div className="font-semibold text-white">{s.symbol.replace('.NS', '')}</div>
                    <div className="text-xs text-slate-400">{s.name}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-bold">₹{s.price.toFixed(2)}</div>
                    <div className={`text-xs font-medium ${isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isUp ? '+' : ''}{s.changePercent}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Column 2: Trade Execution + Python ML Risk Meter */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          {selectedStock ? (
            <>
              <div className="flex justify-between items-start border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-bold">{selectedStock.name}</h2>
                  <span className="text-xs text-slate-400">{selectedStock.sector} • {selectedStock.symbol}</span>
                </div>
                <div className="text-2xl font-mono font-bold text-emerald-400">
                  ₹{stocks.find((x) => x.symbol === selectedStock.symbol)?.price.toFixed(2)}
                </div>
              </div>

              {/* Paper Trade Order Box */}
              <div className="mt-5">
                <label className="text-sm text-slate-400 block mb-1">Quantity (Shares)</label>
                <input
                  type="number"
                  min="1"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white mb-4"
                />
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => executeTrade('BUY')}
                    className="bg-emerald-600 hover:bg-emerald-500 py-2.5 rounded-lg font-semibold"
                  >
                    {t('buy')}
                  </button>
                  <button
                    onClick={() => executeTrade('SELL')}
                    className="bg-rose-600 hover:bg-rose-500 py-2.5 rounded-lg font-semibold"
                  >
                    {t('sell')}
                  </button>
                </div>
              </div>

              {/* Python ML Risk Meter Card */}
              <div className="mt-6 bg-slate-950 border border-slate-800 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                    {t('riskScore')} (Random Forest ML)
                  </span>
                  {riskData && (
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${riskData.riskLevel === 'High' ? 'bg-rose-500/20 text-rose-400' :
                      riskData.riskLevel === 'Moderate' ? 'bg-amber-500/20 text-amber-400' :
                        'bg-emerald-500/20 text-emerald-400'
                      }`}>
                      {riskData.riskLevel} ({riskData.riskScore}/100)
                    </span>
                  )}
                </div>

                {riskData ? (
                  <div className="space-y-2 text-xs text-slate-300 mt-3">
                    <div className="grid grid-cols-3 gap-2 bg-slate-900 p-2 rounded">
                      <div>Volatility: <b>{riskData.metrics.annualizedVolatility}%</b></div>
                      <div>Beta: <b>{riskData.metrics.beta}</b></div>
                      <div>RSI (14): <b>{riskData.metrics.rsi14}</b></div>
                    </div>
                    <p className="text-amber-300/90 leading-relaxed">{riskData.alert}</p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Analyzing historical volatility & Beta...</p>
                )}
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500 text-sm text-center">
              Select any stock on the left to inspect its ML Risk Score and execute paper trades.
            </div>
          )}
        </section>

        {/* Column 3: Smart Portfolio & Live P&L */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-4">{t('portfolio')}</h2>

          {portfolio && (
            <>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <span className="text-xs text-slate-400 block">Invested</span>
                  <span className="font-bold">₹{portfolio.summary.totalInvested.toLocaleString('en-IN')}</span>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <span className="text-xs text-slate-400 block">Total P&L</span>
                  <span className={`font-bold ${portfolio.summary.totalPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {portfolio.summary.totalPnL >= 0 ? '+' : ''}₹{portfolio.summary.totalPnL} ({portfolio.summary.totalPnLPercent}%)
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {portfolio.holdings.length === 0 ? (
                  <p className="text-xs text-slate-500">No holdings yet. Buy your first stock to track live P&L!</p>
                ) : (
                  portfolio.holdings.map((h) => (
                    <div key={h.symbol} className="bg-slate-950/70 border border-slate-800 p-3 rounded-lg flex justify-between text-sm">
                      <div>
                        <div className="font-semibold">{h.symbol.replace('.NS', '')} <span className="text-xs text-slate-400">× {h.quantity}</span></div>
                        <div className="text-xs text-slate-500">Avg: ₹{h.averageBuyPrice}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">₹{h.currentValue.toFixed(2)}</div>
                        <div className={`text-xs ${h.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {h.pnl >= 0 ? '+' : ''}₹{h.pnl.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}