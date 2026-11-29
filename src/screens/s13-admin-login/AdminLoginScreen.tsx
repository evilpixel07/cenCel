import { useEffect, useRef, useState } from 'react';
import { adminLogin, adminStatus } from '@/data/api';
import { KeyIcon } from '@/shell/icons';
import { Button } from '@/shell/ui/components';
import '../s14-control/control.css';

export function AdminLoginScreen({
  onAuthenticated,
  onBack,
}: {
  onAuthenticated: () => void;
  onBack: () => void;
}) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [lockedSec, setLockedSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    adminStatus().then((st) => {
      if (st.authenticated) {
        onAuthenticated();
        return;
      }
      if (st.lockedRemainingSec > 0) {
        setLockedSec(st.lockedRemainingSec);
      }
    });
    inputRef.current?.focus();
  }, [onAuthenticated]);

  useEffect(() => {
    if (lockedSec <= 0) return;
    const id = window.setInterval(() => {
      setLockedSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockedSec]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockedSec > 0 || submitting || !pin.trim()) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await adminLogin(pin.trim());
      if (res.ok) {
        onAuthenticated();
        return;
      }
      setPin('');
      if (res.lockedRemainingSec && res.lockedRemainingSec > 0) {
        setLockedSec(res.lockedRemainingSec);
        setError(null);
      } else {
        setError(res.error ?? 'Invalid PIN');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="ctrl-login-card" onSubmit={handleSubmit}>
      <div className="ctrl-login-head">
        <div className="ctrl-badge-icon" aria-hidden="true">
          <KeyIcon size={24} />
        </div>
        <div>
          <span className="t-micro" style={{ color: 'var(--brand-strong)' }}>
            STAFF ACCESS ONLY
          </span>
          <h1 className="t-h1" style={{ fontSize: 28, lineHeight: '34px' }}>
            CONTROL ROOM
          </h1>
        </div>
      </div>

      <p className="t-caption" style={{ color: 'var(--ink-muted)', margin: 0 }}>
        Enter the stall operator PIN to manage scores, reset boards, and export results. 3 wrong attempts locks this screen for 60s.
      </p>

      <div>
        <label
          className="t-micro"
          htmlFor="admin-pin-input"
          style={{ color: 'var(--ink-muted)', display: 'block', marginBottom: 'var(--sp-2)' }}
        >
          OPERATOR PIN
        </label>
        <input
          id="admin-pin-input"
          ref={inputRef}
          type="password"
          inputMode="numeric"
          value={pin}
          disabled={lockedSec > 0}
          onChange={(e) => setPin(e.target.value)}
          placeholder="••••"
          style={{
            width: '100%',
            height: 56,
            padding: '0 18px',
            borderRadius: 'var(--r-md)',
            border: `2px solid ${error || lockedSec > 0 ? 'var(--danger)' : 'var(--border-strong)'}`,
            background: 'var(--surface-alt)',
            color: 'var(--ink)',
            fontFamily: 'var(--font-mono)',
            fontSize: 24,
            letterSpacing: '0.25em',
          }}
        />
      </div>

      {lockedSec > 0 ? (
        <div
          role="alert"
          style={{
            padding: 'var(--sp-3) var(--sp-4)',
            borderRadius: 'var(--r-sm)',
            background: 'var(--danger-fill)',
            color: 'var(--danger)',
          }}
        >
          <span className="t-body-strong">Locked. Try again in {lockedSec}s.</span>
        </div>
      ) : error ? (
        <div
          role="alert"
          style={{
            padding: 'var(--sp-3) var(--sp-4)',
            borderRadius: 'var(--r-sm)',
            background: 'var(--danger-fill)',
            color: 'var(--danger)',
          }}
        >
          <span className="t-caption">{error}</span>
        </div>
      ) : null}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 'var(--sp-2)' }}>
        <Button variant="ghost" onClick={onBack}>
          ← Back
        </Button>
        <Button type="submit" variant="primary" disabled={lockedSec > 0 || submitting || !pin.trim()}>
          {submitting ? 'VERIFYING…' : 'ENTER →'}
        </Button>
      </div>
    </form>
  );
}
