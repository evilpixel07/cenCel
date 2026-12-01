import { useEffect, useRef, useState } from 'react';
import { COPY, sanitiseNickname, validateNickname } from '@/content/copy';
import { useSessionStore } from '@/state/session';
import { BrainMarkIcon } from '@/shell/icons';
import { Button, Chip, IconButton, Keycap, TextInput } from '@/shell/ui/components';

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
    <div className="shell-centered page-band-soft" style={{ position: 'relative' }}>
      <form
        onSubmit={handleSubmit}
        className="ui-modal-card"
        style={{
          width: 480,
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--sp-xl)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <span className="shell-brand-badge" style={{ width: 40, height: 40 }} aria-hidden="true">
            <BrainMarkIcon size={20} />
          </span>
          <IconButton onClick={onBack} aria-label="Close registration">
            ×
          </IconButton>
        </div>

        <div>
          <h1 className="t-heading-lg">Welcome to Brainiac Arcade</h1>
          <p className="t-body-md" style={{ color: 'var(--mute)', margin: 'var(--sp-xs) 0 0' }}>
            {COPY.s02Register.hint}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label htmlFor="player-name-input" className="t-body-sm-strong">
              {COPY.s02Register.heading}
            </label>
            <span
              className="t-caption-md t-tabular"
              style={{
                color: sanitiseNickname(rawName).length > 12 ? 'var(--error)' : 'var(--mute)',
              }}
            >
              {sanitiseNickname(rawName).length}/12
            </span>
          </div>

          <TextInput
            id="player-name-input"
            ref={inputRef}
            type="text"
            value={rawName}
            onChange={(e) => {
              setRawName(e.target.value);
              if (!touched) setTouched(true);
            }}
            placeholder="e.g. ADITI"
            aria-invalid={showError}
          />

          {showError && (
            <p className="t-body-sm" role="alert" style={{ color: 'var(--error)', margin: 0 }}>
              {validation.error}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-md)' }}>
          <span className="t-body-sm-strong">{COPY.s02Register.subHeading}</span>
          <div style={{ display: 'flex', gap: 'var(--sp-sm)', flexWrap: 'wrap' }}>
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

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-md)' }}>
          <Button type="submit" variant="primary" disabled={!validation.valid} style={{ width: '100%' }}>
            {COPY.s02Register.continueBtn}
          </Button>
          <Button variant="secondary" onClick={onBack} style={{ width: '100%' }}>
            Cancel
          </Button>
        </div>

        <p className="t-caption-sm" style={{ color: 'var(--mute)', textAlign: 'center', margin: 0 }}>
          <Keycap>Enter</Keycap> to continue · <Keycap>Esc</Keycap> to go back
        </p>
      </form>
    </div>
  );
}
