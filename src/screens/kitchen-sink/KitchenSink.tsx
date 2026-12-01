import { useState } from 'react';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  GameCard,
  IconButton,
  Keycap,
  PillButton,
  PinOverlayPill,
  ScoreBar,
  SearchBar,
  StatTile,
  Table,
  Terminal,
  TextInput,
  Timer,
} from '@/shell/ui/components';
import { PinArtwork } from '@/shell/ui/PinArtwork';
import { BrainMarkIcon, MazeIcon } from '@/shell/icons';
import { Window } from '@/shell/Window';
import { useToastStore } from '@/shell/Toast';

export function KitchenSink({ onBack }: { onBack: () => void }) {
  const [selectedChip, setSelectedChip] = useState<'rookie' | 'pro' | 'brainiac'>('pro');
  const [searchValue, setSearchValue] = useState('');
  const [textValue, setTextValue] = useState('');
  const [showWindow, setShowWindow] = useState(false);
  const [terminalKey, setTerminalKey] = useState(0);
  const pushToast = useToastStore((s) => s.push);

  return (
    <div className="page-band-soft" style={{ flex: 1 }}>
      <div className="page-section-tight" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-xxl)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--sp-lg)' }}>
          <div>
            <h1 className="t-display-lg">Design Kit · Kitchen Sink</h1>
            <p className="t-body-md" style={{ color: 'var(--mute)', margin: 'var(--sp-xs) 0 0' }}>
              Component &amp; token verification against planning/design.md
            </p>
          </div>
          <Button variant="secondary" onClick={onBack}>
            ← Back to Home
          </Button>
        </div>

        {/* Typography Hierarchy */}
        <Card>
          <h2 className="t-heading-lg" style={{ marginBottom: 'var(--sp-lg)' }}>
            Typography Scale (Pin Sans)
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-md)' }}>
            <div className="t-display-xl">Display XL · 70px</div>
            <div className="t-display-lg">Display LG · 44px</div>
            <div className="t-heading-xl">Heading XL · 28px</div>
            <div className="t-heading-lg">Heading LG · 22px</div>
            <div className="t-heading-md">Heading MD · 18px</div>
            <div className="t-body-md">Body MD · 16px — Warm cream editorial chrome that gets out of the imagery&apos;s way.</div>
            <div className="t-body-sm" style={{ color: 'var(--mute)' }}>Body SM · 14px — Metadata, captions, and secondary descriptions.</div>
          </div>
        </Card>

        {/* Buttons */}
        <Card>
          <h2 className="t-heading-lg" style={{ marginBottom: 'var(--sp-lg)' }}>
            Buttons &amp; Pills (16px radius &amp; 9999px)
          </h2>
          <div style={{ display: 'flex', gap: 'var(--sp-md)', flexWrap: 'wrap', alignItems: 'center' }}>
            <Button variant="primary" onClick={() => pushToast({ title: 'Primary CTA clicked', tone: 'brand' })}>
              Sign up
            </Button>
            <Button variant="secondary" onClick={() => setShowWindow(true)}>
              Open modal card
            </Button>
            <Button variant="ghost" onClick={() => pushToast({ title: 'Score saved', body: 'You ranked #1 today', tone: 'success' })}>
              Learn more →
            </Button>
            <Button variant="danger" onClick={() => pushToast({ title: 'Error tone preview', tone: 'danger' })}>
              Destructive
            </Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
            <IconButton aria-label="Brand icon button" onClick={() => pushToast({ title: 'Circular icon button', tone: 'you' })}>
              <BrainMarkIcon size={18} />
            </IconButton>
            <PillButton onClick={() => pushToast({ title: 'Pill on image', tone: 'brand' })}>
              Earthy space inspo
            </PillButton>
          </div>
        </Card>

        {/* Chips, Inputs, Search Bar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--sp-xl)' }}>
          <Card>
            <h2 className="t-heading-lg" style={{ marginBottom: 'var(--sp-lg)' }}>
              Filter Chips &amp; Keycaps
            </h2>
            <div style={{ display: 'flex', gap: 'var(--sp-sm)', flexWrap: 'wrap', marginBottom: 'var(--sp-lg)' }}>
              {(['rookie', 'pro', 'brainiac'] as const).map((tier) => (
                <Chip
                  key={tier}
                  selected={selectedChip === tier}
                  onClick={() => setSelectedChip(tier)}
                >
                  {tier[0].toUpperCase() + tier.slice(1)}
                </Chip>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 'var(--sp-sm)', alignItems: 'center' }}>
              <Keycap>Esc</Keycap> <Keycap>Ctrl</Keycap> + <Keycap>Shift</Keycap> + <Keycap>R</Keycap>
            </div>
          </Card>

          <Card>
            <h2 className="t-heading-lg" style={{ marginBottom: 'var(--sp-lg)' }}>
              Inputs &amp; Search Bar
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-md)' }}>
              <SearchBar
                value={searchValue}
                onChange={setSearchValue}
                placeholder="Search for ideas, puzzles..."
              />
              <TextInput
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="Text input (44px, double-ring focus)"
              />
            </div>
          </Card>
        </div>

        {/* Pin Cards & Category Tiles */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--sp-lg)' }}>
          <div className="ui-pin-card" style={{ aspectRatio: '3 / 4' }}>
            <PinArtwork kind="maze" />
            <div className="pin-top-badges">
              <PinOverlayPill>Pin Card · 16px</PinOverlayPill>
            </div>
          </div>

          <div className="ui-pin-card-large" style={{ aspectRatio: '3 / 4' }}>
            <PinArtwork kind="courier" />
            <div className="pin-top-badges">
              <PinOverlayPill>Large Pin · 32px</PinOverlayPill>
            </div>
          </div>

          <GameCard
            icon={<MazeIcon size={24} />}
            name="Cyber Maze Rush"
            story="Navigate your car to the exit before the system reboots."
            algorithmTag="BFS · O(V+E)"
            onClick={() => pushToast({ title: 'GameCard clicked', tone: 'you' })}
          />

          <Card>
            <EmptyState
              body="Play a round to populate the Hall of Brainiacs."
              actionLabel="Start first run"
              onAction={onBack}
            />
          </Card>
        </div>

        {/* Metrics, ScoreBars & Trace */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--sp-xl)' }}>
          <Card>
            <h2 className="t-heading-lg" style={{ marginBottom: 'var(--sp-lg)' }}>
              Stats &amp; Timers
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-md)', marginBottom: 'var(--sp-lg)' }}>
              <StatTile label="Your steps" value={34} />
              <StatTile label="Optimal (BFS)" value={21} />
            </div>
            <div style={{ display: 'flex', gap: 'var(--sp-xl)', alignItems: 'center' }}>
              <Timer remainingMs={90_000} totalMs={120_000} />
              <Timer remainingMs={22_000} totalMs={120_000} />
              <Timer remainingMs={8_000} totalMs={120_000} />
            </div>
          </Card>

          <Card>
            <h2 className="t-heading-lg" style={{ marginBottom: 'var(--sp-lg)' }}>
              Score Comparison
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-md)', marginBottom: 'var(--sp-lg)' }}>
              <div>
                <span className="t-caption-md" style={{ color: 'var(--focus-outer)', fontWeight: 700 }}>
                  You · 34 steps
                </span>
                <ScoreBar who="you" ratio={0.62} />
              </div>
              <div>
                <span className="t-caption-md" style={{ color: 'var(--accent-purple)', fontWeight: 700 }}>
                  The Algorithm · 21 steps
                </span>
                <ScoreBar who="algo" ratio={1} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-sm)' }}>
              <span className="t-body-sm-strong">Algorithm Trace</span>
              <Button variant="ghost" onClick={() => setTerminalKey((k) => k + 1)}>
                Replay
              </Button>
            </div>
            <Terminal
              key={terminalKey}
              lines={[
                'Scanning BFS frontier across 412 nodes',
                'Shortest route found: 21 steps',
              ]}
            />
          </Card>
        </div>

        {/* Table */}
        <Card>
          <h2 className="t-heading-lg" style={{ marginBottom: 'var(--sp-lg)' }}>
            Table (Hairline dividers)
          </h2>
          <Table
            rows={[
              { rank: '#1', player: 'ADITI', score: 1750, algo: '21 steps' },
              { rank: '#2', player: 'ROHAN', score: 1520, algo: '25 steps' },
            ]}
            rowKey={(r) => r.rank}
            columns={[
              { key: 'rank', label: 'Rank', render: (r) => <span className="t-tabular">{r.rank}</span> },
              { key: 'player', label: 'Player', render: (r) => <strong>{r.player}</strong> },
              { key: 'score', label: 'Score', sorted: true, render: (r) => <span className="t-tabular">{r.score}</span> },
              { key: 'algo', label: 'Result', render: (r) => r.algo },
            ]}
          />
        </Card>

        {showWindow && (
          <div className="ui-modal-scrim" onClick={() => setShowWindow(false)}>
            <div onClick={(e) => e.stopPropagation()}>
              <Window title="Welcome to Brainiac" onClose={() => setShowWindow(false)} width={480}>
                <p className="t-body-md" style={{ margin: 0 }}>
                  Modal card with 32px radius, 32px internal padding, 16px ambient shadow, and 50%-opacity scrim.
                </p>
              </Window>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
