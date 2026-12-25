import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import Shop from './shop/Shop';
if (import.meta.env.PROD && !window.ShopAndroid && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(console.warn));
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Shop />
  </React.StrictMode>
);
