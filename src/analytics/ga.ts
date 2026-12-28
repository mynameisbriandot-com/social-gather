// Google Analytics, loaded only after the visitor accepts, and only when VITE_GA_ID is set.
// Rule: events carry the event name and simple counts or IDs we define. Never export data,
// file names, usernames, message text or anything read from the user's zip.

type Params = Record<string, string | number | boolean>;
type Consent = 'granted' | 'denied';

const GA_ID = import.meta.env.VITE_GA_ID as string | undefined;
const KEY = 'sg-analytics-consent';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let loaded = false;

export function storedConsent(): Consent | null {
  const v = localStorage.getItem(KEY);
  return v === 'granted' || v === 'denied' ? v : null;
}

export function setConsent(c: Consent) {
  localStorage.setItem(KEY, c);
  if (c === 'granted') load();
}

export const analyticsConfigured = () => Boolean(GA_ID);

function load() {
  if (loaded || !GA_ID) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // gtag expects the arguments object itself
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, { anonymize_ip: true });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(s);
}

export function initAnalytics() {
  if (storedConsent() === 'granted') load();
}

export function track(event: string, params: Params = {}) {
  if (!loaded || !window.gtag) return;
  window.gtag('event', event, params);
}
