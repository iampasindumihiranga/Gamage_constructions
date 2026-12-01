import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';

// Purge any legacy mock / dummy data stored in browser localStorage
(() => {
  try {
    const keys = [
      'gamage_customers_directory',
      'gamage_goods_inventory',
      'gamage_rentals_history',
      'gamage_return_logs'
    ];
    keys.forEach((key) => {
      const raw = localStorage.getItem(key);
      if (raw && (
        raw.includes('EQ-MIX-001') ||
        raw.includes('CUST-1001') ||
        raw.includes('Silva Engineering') ||
        raw.includes('Perera Builders') ||
        raw.includes('Kamal Construction') ||
        raw.includes('RNT-2026-0039')
      )) {
        localStorage.removeItem(key);
      }
    });
  } catch (e) {
    console.warn('Storage purge skipped:', e);
  }
})();

// Import Bootstrap 5 CSS & JS bundle
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';

// Import application custom styles
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register PWA Service Worker
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .catch((err) => {
        console.warn('Service worker registration failed:', err);
      });
  });
}
