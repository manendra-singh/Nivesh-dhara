// client/src/components/SecondaryTabs.jsx
import { useEffect, useState } from 'react';
import { Bot, Trash2, BookOpen } from 'lucide-react';
import API from '../services/api';

const LESSONS = [
  {
    title: "What is RSI (Relative Strength Index)?",
    tag: "Technical Indicator",
    summary: "RSI measures price momentum from 0 to 100. Above 70 means a stock may be overbought (expensive); below 30 means oversold (potential discount)."
  },
  {
    title: "Understanding Beta & Volatility",
    tag: "Risk Management",
    summary: "A Beta of 1.0 moves in sync with NIFTY 50. Beta > 1.2 means sharper swings (higher risk & reward), while Beta < 0.8 indicates defensive stability."
  },
  {
    title: "Why Sector Diversification Matters",
    tag: "Portfolio Strategy",
    summary: "Never put 100% of your capital into one sector like IT or Banking. Spreading funds across 3–4 sectors cushions your portfolio against industry downturns."
  },
  {
    title: "How Algorithmic Rules Protect Capital",
    tag: "Automation",
    summary: "Instead of watching screens all day, set automated rules like 'Sell if price drops 5%' or 'Buy when RSI < 30' to remove emotional trading."
  }
];

export function AlgoBuilderPanel({ stocks }) {
  const [rules, setRules] = useState([]);
  const [symbol, setSymbol] = useState('RELIANCE.NS');
  const [action, setAction] = useState('BUY');
  const [quantity, setQuantity] = useState(2);
  const [indicator, setIndicator] = useState('PRICE_BELOW');
  const [thresholdValue, setThresholdValue] = useState('');

  const fetchRules = async () => {
    try {
      const res = await API.get('/algo');
      setRules(res.data.rules || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleCreateRule = async (e) => {
    e.preventDefault();
    if (!thresholdValue) return;
    try {
      await API.post('/algo', {
        symbol,
        action,
        quantity: Number(quantity),
        indicator,
        thresholdValue: Number(thresholdValue)
      });
      setThresholdValue('');
      fetchRules();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create rule');
    }
  };

  const handleDelete = async (id) => {
    await API.delete(`/algo/${id}`);
    fetchRules();
  };

  return (
    <div className="max-w-7xl mx-auto mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Create Rule Form */}
      <form onSubmit={handleCreateRule} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Bot className="w-5 h-5 text-indigo-400" /> Create Automated Algo Rule
        </h2>

        <div>
          <label className="text-xs text-slate-400 block mb-1">Stock</label>
          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
          >
            {stocks.map((s) => (
              <option key={s.symbol} value={s.symbol}>
                {s.symbol.replace('.NS', '')} (Live: ₹{s.price})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Action</label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            >
              <option value="BUY">BUY</option>
              <option value="SELL">SELL</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Quantity</label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Condition</label>
            <select
              value={indicator}
              onChange={(e) => setIndicator(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            >
              <option value="PRICE_BELOW">Price Drops Below (₹)</option>
              <option value="PRICE_ABOVE">Price Rises Above (₹)</option>
              <option value="RSI_BELOW">RSI (14) Below</option>
              <option value="RSI_ABOVE">RSI (14) Above</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Target Value</label>
            <input
              type="number"
              step="any"
              placeholder="e.g. 3150 or 30"
              value={thresholdValue}
              onChange={(e) => setThresholdValue(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              required
            />
          </div>
        </div>

        <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-500 py-2.5 rounded-lg font-semibold text-sm">
          Activate Algo Rule
        </button>
      </form>

      {/* Active & Executed Rules List */}
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-4">Your Automated Strategies</h2>
        {rules.length === 0 ? (
          <p className="text-sm text-slate-500">No algo rules yet. Create one on the left—our background worker checks conditions every 15 seconds!</p>
        ) : (
          <div className="space-y-3">
            {rules.map((r) => (
              <div key={r._id} className="bg-slate-950 border border-slate-800 p-4 rounded-lg flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${r.action === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                      {r.action} {r.quantity}
                    </span>
                    <span className="font-bold text-white">{r.symbol.replace('.NS', '')}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${r.isActive ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-800 text-slate-400'}`}>
                      {r.isActive ? 'ACTIVE (Watching)' : 'EXECUTED'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Trigger when <b>{r.indicator.replace('_', ' ')}</b> hits <b>{r.thresholdValue}</b>
                  </p>
                </div>
                <button onClick={() => handleDelete(r._id)} className="text-slate-500 hover:text-rose-400 p-2">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function LearningHubPanel() {
  return (
    <div className="max-w-7xl mx-auto mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
      {LESSONS.map((lesson, idx) => (
        <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <span className="text-xs font-semibold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full">
            {lesson.tag}
          </span>
          <h3 className="text-lg font-bold text-white mt-3 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
            {lesson.title}
          </h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">{lesson.summary}</p>
        </div>
      ))}
    </div>
  );
}