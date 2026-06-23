'use client';

import { useEffect } from 'react';

// רישום ה-Service Worker להפעלת PWA (התקנה על אנדרואיד).
export function ServiceWorkerRegister() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      const onLoad = () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {
          /* רישום נכשל — לא קריטי */
        });
      };
      window.addEventListener('load', onLoad);
      return () => window.removeEventListener('load', onLoad);
    }
  }, []);
  return null;
}
