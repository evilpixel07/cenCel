import { useEffect, useRef, useState } from 'react';
import { adminLogin, adminStatus } from '@/data/api';
import { KeyIcon } from '@/shell/icons';
import { Button, IconButton, TextInput } from '@/shell/ui/components';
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
  const [serverUnreachable, setServerUnreachable] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const onAuthedRef = useRef(onAuthenticated);
  onAuthedRef.current = onAuthenticated;

  useEffect(() => {
    let active = true;
    adminStatus().then((st) => {
      if (!active) return;
      if (st.unreachable) {
        setServerUnreachable(true);
        return;
      }
      setServerUnreachable(false);
      if (st.authenticated) {
        onAuthedRef.current();
        return;
      }
      if (st.lockedRemainingSec > 0) {
        setLockedSec(st.lockedRemainingSec);
      }
    });
    inputRef.current?.focus();
    return () => {
      active = false;
    };
  }, []);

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
        setServerUnreachable(false);
        onAuthedRef.current();
        return;
      }
      setPin('');
      if (res.lockedRemainingSec && res.lockedRemainingSec > 0) {
        setLockedSec(res.lockedRemainingSec);
        setError(null);
      } else {
        setError(res.error ?? 'Invalid PIN');
      }
    } catch {
      setError('Unable to verify PIN. Check that the backend server is running.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="shell-centered page-band-soft">
      <form
        className="ui-modal-card"
        style={{ width: 460, display: 'flex', flexDirection: 'column', gap: 'var(--sp-xl)' }}
        onSubmit={handleSubmit}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-md)' }}>
            <div className="ui-pin-avatar" style={{ width: 44, height: 44, background: 'var(--surface-card)', color: 'var(--primary)' }} aria-hidden="true">
              <KeyIcon size={20} />
            </div>
            <div>
              <span className="t-caption-md" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                Staff access only
              </span>
              <h1 className="t-heading-lg">Control Room</h1>
            </div>
          </div>
          <IconButton onClick={onBack} aria-label="Close staff login">
            ×
          </IconButton>
        </div>

        <p className="t-body-sm" style={{ color: 'var(--mute)', margin: 0 }}>
          Enter the stall operator PIN to manage scores, reset boards, and export results. Three wrong attempts lock this screen for 60s.
        </p>

        {serverUnreachable && (
          <div
            role="alert"
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--r-md)',
              background: 'var(--danger-fill)',
              color: 'var(--error)',
            }}
          >
            <span className="t-body-sm">
              Backend API server is not responding on port 4173. Run <strong>npm run dev</strong> or <strong>npm run start</strong> so staff login is available.
            </span>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-sm)' }}>
          <label className="t-body-sm-strong" htmlFor="admin-pin-input">
            Operator PIN
          </label>
          <TextInput
            id="admin-pin-input"
            ref={inputRef}
            type="password"
            inputMode="numeric"
            value={pin}
            disabled={lockedSec > 0}
            onChange={(e) => setPin(e.target.value)}
            placeholder="••••"
            aria-invalid={Boolean(error || lockedSec > 0)}
            style={{ letterSpacing: '0.2em' }}
          />
        </div>

        {lockedSec > 0 ? (
          <div
            role="alert"
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--r-md)',
              background: 'var(--danger-fill)',
              color: 'var(--error)',
            }}
          >
            <span className="t-body-sm-strong">Locked. Try again in {lockedSec}s.</span>
          </div>
        ) : error ? (
          <div
            role="alert"
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--r-md)',
              background: 'var(--danger-fill)',
              color: 'var(--error)',
            }}
          >
            <span className="t-body-sm">{error}</span>
          </div>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-md)' }}>
          <Button type="submit" variant="primary" disabled={lockedSec > 0 || submitting || !pin.trim()} style={{ width: '100%' }}>
            {submitting ? 'Verifying…' : 'Enter Control Room →'}
          </Button>
          <Button variant="secondary" onClick={onBack} style={{ width: '100%' }}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
