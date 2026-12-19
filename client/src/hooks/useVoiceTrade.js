// client/src/hooks/useVoiceTrade.js
import { useState } from 'react';

const SYMBOL_MAP = {
  reliance: 'RELIANCE.NS',
  tcs: 'TCS.NS',
  hdfc: 'HDFCBANK.NS',
  infosys: 'INFY.NS',
  tata: 'TATAMOTORS.NS',
  itc: 'ITC.NS'
};

export function useVoiceTrade(onCommandParsed) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice recognition is supported in Chrome or Edge.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);

    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript.toLowerCase();
      setTranscript(spoken);

      // Parse pattern: "(buy|sell) <number> <stock>"
      const side = spoken.includes('sell') ? 'SELL' : spoken.includes('buy') ? 'BUY' : null;
      const qtyMatch = spoken.match(/\d+/);
      const quantity = qtyMatch ? parseInt(qtyMatch[0], 10) : 1;

      let matchedSymbol = null;
      for (const [keyword, ticker] of Object.entries(SYMBOL_MAP)) {
        if (spoken.includes(keyword)) {
          matchedSymbol = ticker;
          break;
        }
      }

      if (side && matchedSymbol) {
        onCommandParsed({ side, quantity, symbol: matchedSymbol, raw: spoken });
      } else {
        alert(`Heard: "${spoken}". Try saying: "Buy 5 Reliance"`);
      }
    };

    recognition.start();
  };

  return { listening, transcript, startListening };
}