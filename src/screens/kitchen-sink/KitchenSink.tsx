import { useState } from 'react';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  GameCard,
  Keycap,
  ScoreBar,
  StatTile,
  Table,
  Terminal,
  Timer,
} from '@/shell/ui/components';
import { MazeIcon } from '@/shell/icons';
import { Window } from '@/shell/Window';
import { useToastStore } from '@/shell/Toast';

export function KitchenSink({ onBack }: { onBack: () => void }) {
  const [selectedChip, setSelectedChip] = useState<'rookie' | 'pro' | 'brainiac'>('pro');
  const [reducedMotionPreview, setReducedMotionPreview] = useState(false);
  const [showWindow, setShowWindow] = useState(false);
  const [terminalKey, setTerminalKey] = useState(0);
  const pushToast = useToastStore((s) => s.push);

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 1040,
        maxHeight: '100%',
        overflowY: 'auto',
        padding: 'var(--sp-5)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--sp-6)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="t-h1">Design Kit · Kitchen Sink</h1>
          <p className="t-caption" style={{ color: 'var(--ink-muted)' }}>
            Phase 1 component &amp; token verification against 05-ui-design-system.md
          </p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--sp-3)', alignItems: 'center' }}>
          <Chip
            selected={reducedMotionPreview}
            onClick={() => setReducedMotionPreview((v) => !v)}
          >
            Reduced Motion: {reducedMotionPreview ? 'ON' : 'OFF'}
          </Chip>
          <Button variant="secondary" onClick={onBack}>
            ← Back to Attract
          </Button>
        </div>
      </div>

      {/* Buttons */}
      <Card>
        <h2 className="t-h3" style={{ marginBottom: 'var(--sp-4)' }}>
          Buttons (56px height)
        </h2>
        <div style={{ display: 'flex', gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
          <Button variant="primary" onClick={() => pushToast({ title: 'Primary Clicked', tone: 'brand' })}>
            PRESS START
          </Button>
          <Button variant="secondary" onClick={() => setShowWindow(true)}>
            OPEN WINDOW
          </Button>
          <Button variant="ghost" onClick={() => pushToast({ title: 'Score saved', body: 'You are #4 today', tone: 'success' })}>
            Ghost Action
          </Button>
          <Button variant="danger" onClick={() => pushToast({ title: 'Give Up Triggered', tone: 'danger' })}>
            I GIVE UP
          </Button>
        </div>
      </Card>

      {/* Chips & Keycaps */}
      <Card>
        <h2 className="t-h3" style={{ marginBottom: 'var(--sp-4)' }}>
          Chips &amp; Keycaps
        </h2>
        <div style={{ display: 'flex', gap: 'var(--sp-3)', alignItems: 'center', flexWrap: 'wrap' }}>
          {(['rookie', 'pro', 'brainiac'] as const).map((tier) => (
            <Chip
              key={tier}
              selected={selectedChip === tier}
              onClick={() => setSelectedChip(tier)}
            >
              {tier.toUpperCase()}
            </Chip>
          ))}
          <span style={{ marginLeft: 'var(--sp-5)' }}>
            <Keycap>ESC</Keycap> <Keycap>Ctrl</Keycap> + <Keycap>Shift</Keycap> + <Keycap>R</Keycap>
          </span>
        </div>
      </Card>

      {/* Metrics, ScoreBars & Timers */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-5)' }}>
        <Card>
          <h2 className="t-h3" style={{ marginBottom: 'var(--sp-4)' }}>
            Stats &amp; Timers
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-4)', marginBottom: 'var(--sp-4)' }}>
            <StatTile label="YOUR STEPS" value={34} />
            <StatTile label="OPTIMAL (BFS)" value={21} />
          </div>
          <div style={{ display: 'flex', gap: 'var(--sp-6)', alignItems: 'center' }}>
            <Timer remainingMs={90_000} totalMs={120_000} />
            <Timer remainingMs={22_000} totalMs={120_000} />
            <Timer remainingMs={8_000} totalMs={120_000} />
          </div>
        </Card>

        <Card>
          <h2 className="t-h3" style={{ marginBottom: 'var(--sp-4)' }}>
            Score Bars (YOU vs THE ALGORITHM)
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
            <div>
              <span className="t-micro" style={{ color: 'var(--you)' }}>YOU · 34 STEPS</span>
              <ScoreBar who="you" ratio={0.62} />
            </div>
            <div>
              <span className="t-micro" style={{ color: 'var(--algo-strong)' }}>THE ALGORITHM · 21 STEPS</span>
              <ScoreBar who="algo" ratio={1} />
            </div>
          </div>
        </Card>
      </div>

      {/* Light Terminal */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-3)' }}>
          <h2 className="t-h3">Light Terminal (Typewriter)</h2>
          <Button variant="ghost" onClick={() => setTerminalKey((k) => k + 1)}>
            Replay Typewriter
          </Button>
        </div>
        <Terminal
          key={terminalKey}
          instant={reducedMotionPreview}
          lines={[
            './bfs --start (2,9)',
            'scanning frontier ... 412 nodes',
            'shortest route found: 21 steps',
          ]}
        />
      </Card>

      {/* GameCard, Table & EmptyState */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-5)' }}>
        <GameCard
          icon={<MazeIcon size={40} />}
          name="Cyber Maze Rush"
          story="Drive your neon car to the exit before the system reboots."
          algorithmTag="BFS · O(V+E)"
          onClick={() => pushToast({ title: 'GameCard clicked', tone: 'you' })}
        />
        <Card>
          <EmptyState
            body="Play a round to populate the Hall of Brainiacs."
            actionLabel="Start First Run"
            onAction={onBack}
          />
        </Card>
      </div>

      <Card>
        <h2 className="t-h3" style={{ marginBottom: 'var(--sp-4)' }}>
          Table (56px rows)
        </h2>
        <Table
          rows={[
            { rank: '#1', player: 'ADITI', score: 1750, algo: '21 steps' },
            { rank: '#2', player: 'ROHAN', score: 1520, algo: '25 steps' },
          ]}
          rowKey={(r) => r.rank}
          columns={[
            { key: 'rank', label: 'RANK', render: (r) => <span className="t-mono">{r.rank}</span> },
            { key: 'player', label: 'PLAYER', render: (r) => r.player },
            { key: 'score', label: 'SCORE', sorted: true, render: (r) => <span className="t-mono">{r.score}</span> },
            { key: 'algo', label: 'RESULT', render: (r) => r.algo },
          ]}
        />
      </Card>

      {showWindow && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--overlay)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
          }}
        >
          <Window title="Ghost Car Replay" onClose={() => setShowWindow(false)} width={520}>
            <p className="t-body">
              Light Linux-desktop window chrome with functional close button and spring entrance.
            </p>
          </Window>
        </div>
      )}
    </div>
  );
}
