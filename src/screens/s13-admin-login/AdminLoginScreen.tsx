import { useEffect, useRef, useState } from 'react';
import { adminLogin, adminStatus } from '@/data/api';
import { Button, Card } from '@/shell/ui/components';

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
    <Card>
      <form
        onSubmit={handleSubmit}
        style={{
          width: 440,
          maxWidth: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--sp-5)',
        }}
      >
        <div>
          <span className="t-micro" style={{ color: 'var(--brand-strong)' }}>
            STAFF ACCESS ONLY
          </span>
          <h1 className="t-h1" style={{ marginTop: 'var(--sp-1)' }}>
            CONTROL ROOM
          </h1>
          <p className="t-caption" style={{ color: 'var(--ink-muted)', marginTop: 'var(--sp-1)' }}>
            3 wrong attempts locks this screen for 60 s.
          </p>
        </div>

        <div>
          <label className="t-micro" htmlFor="admin-pin-input" style={{ color: 'var(--ink-muted)', display: 'block', marginBottom: 'var(--sp-2)' }}>
            PIN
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
              border: '2px solid var(--border-strong)',
              background: 'var(--surface)',
              color: 'var(--ink)',
              fontFamily: 'var(--font-mono)',
              fontSize: 24,
              letterSpacing: '0.25em',
            }}
          />
        </div>

        {lockedSec > 0 ? (
          <p className="t-body-strong" role="alert" style={{ color: 'var(--danger)', margin: 0 }}>
            Locked. Try again in {lockedSec}s.
          </p>
        ) : error ? (
          <p className="t-caption" role="alert" style={{ color: 'var(--danger)', margin: 0 }}>
            {error}
          </p>
        ) : null}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Button variant="ghost" onClick={onBack}>
            ← back
          </Button>
          <Button type="submit" variant="primary" disabled={lockedSec > 0 || submitting || !pin.trim()}>
            ENTER
          </Button>
        </div>
      </form>
    </Card>
  );
}
