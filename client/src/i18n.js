// client/src/i18n.js
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      appName: "Nivesh Dhara",
      virtualBalance: "Virtual Cash",
      beginnerMode: "Beginner Mode",
      liveMarket: "Live Market Watch",
      portfolio: "Smart Portfolio",
      algoTrading: "Algo Rules",
      learnHub: "Learn Basics",
      buy: "Buy",
      sell: "Sell",
      riskScore: "ML Risk Score",
      voiceHint: "Try saying: 'Buy 5 Reliance' or 'Sell 2 TCS'",
      beginnerTipMarket: "Tip: Green means price is higher than yesterday's close. Click any stock to check its AI Risk Score before buying."
    }
  },
  hi: {
    translation: {
      appName: "निवेश धारा",
      virtualBalance: "वर्चुअल बैलेंस",
      beginnerMode: "बिगिनर मोड",
      liveMarket: "लाइव शेयर बाज़ार",
      portfolio: "स्मार्ट पोर्टफोलियो",
      algoTrading: "एल्गो ट्रेडिंग",
      learnHub: "निवेश सीखें",
      buy: "खरीदें (Buy)",
      sell: "बेचें (Sell)",
      riskScore: "AI जोखिम स्कोर",
      voiceHint: "बोलकर ट्रेड करें: 'Buy 5 Reliance' या 'Sell 2 TCS'",
      beginnerTipMarket: "सुझाव: हरा रंग दर्शाता है कि कीमत कल से बढ़ी है। खरीदने से पहले AI जोखिम स्कोर ज़रूर जाँचें।"
    }
  }
};

i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false }
});

export default i18n;