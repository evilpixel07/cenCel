import { useState } from 'react';
import { Button, Card, Chip, Keycap, SearchBar, StatTile, TextInput } from '@/shell/ui/components';

export function KitchenSink({ onBack }: { onBack: () => void }) {
  const [chip, setChip] = useState<'rookie' | 'pro' | 'brainiac'>('pro');
  const [query, setQuery] = useState('');
  const [text, setText] = useState('');

  return (
    <div className="page-band-soft" style={{ flex: 1 }}>
      <div className="page-section-tight" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-xl)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 className="t-heading-xl">Design Kit</h1>
          <Button variant="secondary" onClick={onBack}>
            ← Back
          </Button>
        </div>

        <Card>
          <div style={{ display: 'flex', gap: 'var(--sp-md)', flexWrap: 'wrap', alignItems: 'center' }}>
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            {(['rookie', 'pro', 'brainiac'] as const).map((tier) => (
              <Chip key={tier} selected={chip === tier} onClick={() => setChip(tier)}>
                {tier.toUpperCase()}
              </Chip>
            ))}
            <Keycap>Esc</Keycap>
          </div>
        </Card>

        <Card>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--sp-md)' }}>
            <SearchBar value={query} onChange={setQuery} />
            <TextInput value={text} onChange={(e) => setText(e.target.value)} placeholder="Text input" />
            <StatTile label="Sample Stat" value={42} />
          </div>
        </Card>
      </div>
    </div>
  );
}
