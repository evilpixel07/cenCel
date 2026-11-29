import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { motionSpec } from '@/design/motion';
import { Panel } from '@/shell/Panel';
import { Dock } from '@/shell/Dock';
import { ToastStack, useToastStore } from '@/shell/Toast';
import { navigate, useHashRoute, type ScreenRoute } from '@/shell/Router';
import { Button, Card, Keycap } from '@/shell/ui/components';
import { KitchenSink } from '@/screens/kitchen-sink/KitchenSink';

const DOCK_VISIBLE_ROUTES = new Set<ScreenRoute>(['s01-attract', 's03-mode', 's04-dock']);

export function App() {
  const [route, goTo] = useHashRoute();
  const [soundEnabled, setSoundEnabled] = useState(false);
  const pushToast = useToastStore((s) => s.push);

  // FR-052: Ctrl+Shift+R station reset to attract without touching data
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'R' || e.key === 'r')) {
        e.preventDefault();
        navigate('s01-attract');
        pushToast({
          title: 'Station reset',
          body: 'Returned to attract screen',
          tone: 'brand',
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pushToast]);

  const showDock = DOCK_VISIBLE_ROUTES.has(route);

  return (
    <MotionConfig reducedMotion="user">
      <div className="shell-root desktop-canvas">
      <Panel
        route={route}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((s) => !s)}
        onHomeClick={() => goTo('s01-attract')}
      />

      <ToastStack />

      <main className="shell-main" style={{ paddingBottom: showDock ? '136px' : 'var(--sp-6)' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={motionSpec.panelIn.initial}
            animate={motionSpec.panelIn.animate}
            exit={motionSpec.panelIn.exit}
            transition={motionSpec.panelIn.transition}
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {route === 'kitchen-sink' ? (
              <KitchenSink onBack={() => goTo('s01-attract')} />
            ) : (
              <Card className="shell-stub-card">
                <div style={{ maxWidth: 640, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)', alignItems: 'center' }}>
                  <h1 className="t-display" style={{ color: 'var(--ink)' }}>
                    BRAINIAC ARCADE
                  </h1>
                  <p className="t-h2" style={{ color: 'var(--brand-strong)' }}>
                    OUTSMART THE MACHINE
                  </p>
                  <p className="t-body" style={{ color: 'var(--ink-soft)' }}>
                    Five Games. One Algorithm. Zero Mercy.
                  </p>
                  <div style={{ display: 'flex', gap: 'var(--sp-4)', marginTop: 'var(--sp-3)' }}>
                    <Button variant="primary" onClick={() => goTo('s02-register')}>
                      PRESS START
                    </Button>
                    <Button variant="secondary" onClick={() => goTo('kitchen-sink')}>
                      OPEN DESIGN KIT
                    </Button>
                  </div>
                  <p className="t-caption" style={{ color: 'var(--ink-muted)', marginTop: 'var(--sp-2)' }}>
                    Route: <span className="t-mono">{route}</span> · Reset chord: <Keycap>Ctrl</Keycap> + <Keycap>Shift</Keycap> + <Keycap>R</Keycap>
                  </p>
                </div>
              </Card>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {showDock && <Dock activeRoute={route} onSelect={goTo} />}
      </div>
    </MotionConfig>
  );
}
