import { useState } from 'react';
import { analyticsConfigured, setConsent, storedConsent } from '../analytics/ga';
import './ConsentBanner.css';

export function ConsentBanner() {
  const [open, setOpen] = useState(() => analyticsConfigured() && storedConsent() === null);
  if (!open) return null;
  const choose = (c: 'granted' | 'denied') => {
    setConsent(c);
    setOpen(false);
  };
  return (
    <div className="consent" role="dialog" aria-label="Cookie choice">
      <p>
        We use Google Analytics to count visits. It never sees your Instagram data, which stays on
        your device.
      </p>
      <div className="consent-actions">
        <button className="btn-ghost" onClick={() => choose('denied')}>No thanks</button>
        <button className="btn-primary" onClick={() => choose('granted')}>OK</button>
      </div>
    </div>
  );
}
