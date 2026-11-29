import { useEffect, useRef, useState } from 'react';
import { COPY, sanitiseNickname, validateNickname } from '@/content/copy';
import { useSessionStore } from '@/state/session';
import { Button, Card, Chip, Keycap } from '@/shell/ui/components';

export function RegisterScreen({
  onNext,
  onBack,
}: {
  onNext: () => void;
  onBack: () => void;
}) {
  const nickname = useSessionStore((s) => s.nickname);
  const category = useSessionStore((s) => s.category);
  const setCategory = useSessionStore((s) => s.setCategory);
  const setNickname = useSessionStore((s) => s.setNickname);

  const [rawName, setRawName] = useState(nickname);
  const [touched, setTouched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  const validation = validateNickname(rawName);
  const showError = touched && !validation.valid;

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setTouched(true);
    if (!validation.valid) return;
    setNickname(validation.value);
    onNext();
  };

  return (
    <Card>
      <form
        onSubmit={handleSubmit}
        style={{
          width: 560,
          maxWidth: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--sp-5)',
        }}
      >
        <div>
          <h1 className="t-h1">{COPY.s02Register.heading}</h1>
          <p className="t-caption" style={{ color: 'var(--ink-muted)', marginTop: 'var(--sp-1)' }}>
            {COPY.s02Register.hint}
          </p>
        </div>

        <div>
          <div style={{ position: 'relative' }}>
            <input
              ref={inputRef}
              type="text"
              value={rawName}
              onChange={(e) => {
                setRawName(e.target.value);
                if (!touched) setTouched(true);
              }}
              placeholder="ADITI"
              aria-label={COPY.s02Register.heading}
              aria-invalid={showError}
              style={{
                width: '100%',
                height: 56,
                padding: '0 72px 0 18px',
                borderRadius: 'var(--r-md)',
                border: `2px solid ${showError ? 'var(--danger)' : 'var(--border-strong)'}`,
                background: 'var(--surface)',
                color: 'var(--ink)',
                fontFamily: 'var(--font-mono)',
                fontSize: 22,
                fontWeight: 700,
              }}
            />
            <span
              className="t-mono"
              style={{
                position: 'absolute',
                right: 16,
                top: '50%',
                transform: 'translateY(-50%)',
                color: sanitiseNickname(rawName).length > 12 ? 'var(--danger)' : 'var(--ink-muted)',
                fontSize: 14,
              }}
            >
              {sanitiseNickname(rawName).length}/12
            </span>
          </div>
          {showError && (
            <p className="t-caption" role="alert" style={{ color: 'var(--danger)', marginTop: 'var(--sp-2)' }}>
              {validation.error}
            </p>
          )}
        </div>

        <div>
          <p className="t-micro" style={{ color: 'var(--ink-muted)', marginBottom: 'var(--sp-3)' }}>
            {COPY.s02Register.subHeading}
          </p>
          <div style={{ display: 'flex', gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
            {COPY.categories.map((cat) => (
              <Chip
                key={cat.id}
                selected={category === cat.id}
                onClick={() => setCategory(cat.id)}
              >
                {cat.label}
              </Chip>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'var(--sp-2)' }}>
          <Button variant="ghost" onClick={onBack}>
            {COPY.s03Mode.back}
          </Button>
          <Button type="submit" variant="primary" disabled={!validation.valid}>
            {COPY.s02Register.continueBtn}
          </Button>
        </div>

        <p className="t-caption" style={{ color: 'var(--ink-muted)', textAlign: 'center', margin: 0 }}>
          <Keycap>ENTER</Keycap> to continue · <Keycap>ESC</Keycap> to go back
        </p>
      </form>
    </Card>
  );
}
