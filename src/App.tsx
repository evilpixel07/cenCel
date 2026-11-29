import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { COPY } from '@/content/copy';
import { motionSpec } from '@/design/motion';
import { Panel } from '@/shell/Panel';
import { Dock } from '@/shell/Dock';
import { ToastStack, useToastStore } from '@/shell/Toast';
import { ErrorBoundary } from '@/shell/ErrorBoundary';
import { navigate, useHashRoute, type ScreenRoute } from '@/shell/Router';
import { Button, Card, Keycap } from '@/shell/ui/components';
import { useSessionStore } from '@/state/session';
import { useConfigStore } from '@/state/config';
import { useRunStore } from '@/state/run';
import { createSession, finishGauntlet, flushOfflineQueue } from '@/data/api';
import { BootScreen } from '@/screens/s00-boot/BootScreen';
import { AttractScreen } from '@/screens/s01-attract/AttractScreen';
import { RegisterScreen } from '@/screens/s02-register/RegisterScreen';
import { ModeScreen } from '@/screens/s03-mode/ModeScreen';
import { GameDockScreen } from '@/screens/s04-dock/GameDockScreen';
import { MazeScreen } from '@/games/maze/MazeScreen';
import { GoblinsScreen } from '@/games/goblins/GoblinsScreen';
import { TilesScreen } from '@/games/tiles/TilesScreen';
import { CourierScreen } from '@/games/courier/CourierScreen';
import { QueensScreen } from '@/games/queens/QueensScreen';
import { RevealScreen } from '@/screens/s10-reveal/RevealScreen';
import { ResultScreen } from '@/screens/s11-result/ResultScreen';
import { HallScreen } from '@/screens/s12-hall/HallScreen';
import { AdminLoginScreen } from '@/screens/s13-admin-login/AdminLoginScreen';
import { ControlRoomScreen } from '@/screens/s14-control/ControlRoomScreen';
import { GauntletInterstitialScreen } from '@/screens/s15-interstitial/GauntletInterstitialScreen';
import { KitchenSink } from '@/screens/kitchen-sink/KitchenSink';

const DOCK_VISIBLE_ROUTES = new Set<ScreenRoute>(['s01-attract', 's03-mode']);
const GAME_ROUTES = new Set<ScreenRoute>([
  's05-maze',
  's06-goblins',
  's07-tiles',
  's08-courier',
  's09-queens',
]);

export function App() {
  const [route, goTo] = useHashRoute();
  const sessionId = useSessionStore((s) => s.sessionId);
  const nickname = useSessionStore((s) => s.nickname);
  const category = useSessionStore((s) => s.category);
  const mode = useSessionStore((s) => s.mode);
  const difficulty = useSessionStore((s) => s.difficulty);
  const gauntletRound = useSessionStore((s) => s.gauntletRound);
  const isPaused = useSessionStore((s) => s.isPaused);
  const setSessionId = useSessionStore((s) => s.setSessionId);
  const setMode = useSessionStore((s) => s.setMode);
  const recordGauntletRound = useSessionStore((s) => s.recordGauntletRound);
  const setGauntletFinish = useSessionStore((s) => s.setGauntletFinish);
  const resetPlayer = useSessionStore((s) => s.resetPlayer);
  const activeGame = useRunStore((s) => s.game);
  const activeResult = useRunStore((s) => s.result);
  const clearRun = useRunStore((s) => s.clearRun);
  const [adminAuthed, setAdminAuthed] = useState(false);

  const soundEnabled = useConfigStore((s) => s.soundEnabled);
  const idleTimeoutMs = useConfigStore((s) => s.idleTimeoutMs);
  const toggleSound = useConfigStore((s) => s.toggleSound);
  const pushToast = useToastStore((s) => s.push);

  const difficultyLabel =
    COPY.difficulties.find((d) => d.id === difficulty)?.label ?? 'ROOKIE';

  const returnToAttract = useCallback(() => {
    resetPlayer();
    clearRun();
    navigate('s01-attract');
  }, [resetPlayer, clearRun]);

  // FR-052: Ctrl+Shift+R station reset & FR-040: Ctrl+Alt+A / L-C-T admin chord
  useEffect(() => {
    let lctBuffer = '';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'R' || e.key === 'r')) {
        e.preventDefault();
        returnToAttract();
        pushToast({
          title: 'Station reset',
          body: 'Returned to attract screen',
          tone: 'brand',
        });
        return;
      }

      if (e.ctrlKey && e.altKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        navigate('admin');
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && e.key.length === 1) {
        lctBuffer = (lctBuffer + e.key.toLowerCase()).slice(-3);
        if (lctBuffer === 'lct') {
          lctBuffer = '';
          navigate('admin');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [returnToAttract, pushToast]);

  // Idle manager: 45s inactivity on non-game screens returns to attract
  useEffect(() => {
    const isIdleEligible =
      route !== 's00-boot' &&
      route !== 's01-attract' &&
      route !== 's12-hall' &&
      route !== 'admin' &&
      route !== 'kitchen-sink' &&
      !GAME_ROUTES.has(route) &&
      !isPaused;

    if (!isIdleEligible) return;

    let timer = window.setTimeout(returnToAttract, idleTimeoutMs);

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(returnToAttract, idleTimeoutMs);
    };

    const events = ['pointerdown', 'keydown', 'mousemove'] as const;
    for (const ev of events) {
      window.addEventListener(ev, resetTimer, { passive: true });
    }
    return () => {
      window.clearTimeout(timer);
      for (const ev of events) {
        window.removeEventListener(ev, resetTimer);
      }
    };
  }, [route, isPaused, idleTimeoutMs, returnToAttract]);

  // FR-051: Discard paused runs older than 15 minutes
  useEffect(() => {
    if (!isPaused) return;
    const staleTimer = window.setTimeout(() => {
      returnToAttract();
      pushToast({
        title: 'Stale game discarded',
        body: 'Paused session exceeded 15 minutes.',
        tone: 'warn',
      });
    }, 15 * 60 * 1000);
    return () => window.clearTimeout(staleTimer);
  }, [isPaused, returnToAttract, pushToast]);

  // FR-032: Flush offline queue on startup & every 15s
  useEffect(() => {
    void flushOfflineQueue();
    const id = window.setInterval(() => {
      void flushOfflineQueue();
    }, 15_000);
    return () => window.clearInterval(id);
  }, []);

  const showDock = DOCK_VISIBLE_ROUTES.has(route);
  const playerLabel = nickname
    ? `PLAYER: ${nickname} · ${category.toUpperCase()}`
    : undefined;

  const handleDockSelect = async (target: ScreenRoute) => {
    if (!nickname && GAME_ROUTES.has(target)) {
      pushToast({
        title: COPY.s01Attract.dockLockTooltip,
        tone: 'warn',
      });
      goTo('s02-register');
      return;
    }
    if (GAME_ROUTES.has(target) && !sessionId) {
      setMode('quick');
      const res = await createSession({
        nickname: nickname || 'GUEST',
        category,
        mode: 'quick',
        difficulty,
      });
      setSessionId(res.id);
    }
    goTo(target);
  };

  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary onRecover={returnToAttract}>
        <div className="shell-root desktop-canvas">
        <Panel
          route={route}
          playerLabel={playerLabel}
          difficulty={difficultyLabel}
          soundEnabled={soundEnabled}
          onToggleSound={() => {
            const next = toggleSound();
            pushToast({
              title: next ? COPY.errors.soundsOn : COPY.errors.soundsOff,
              tone: 'you',
            });
          }}
          onHomeClick={returnToAttract}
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
              {route === 's00-boot' ? (
                <BootScreen onDone={() => goTo('s01-attract')} />
              ) : route === 's01-attract' ? (
                <AttractScreen
                  onStart={() => goTo('s02-register')}
                  onSeeBoard={() => goTo('s12-hall')}
                />
              ) : route === 's02-register' ? (
                <RegisterScreen
                  onNext={() => goTo('s03-mode')}
                  onBack={returnToAttract}
                />
              ) : route === 's03-mode' ? (
                <ModeScreen
                  onQuickPlay={() => goTo('s04-dock')}
                  onGauntlet={() => goTo('s05-maze')}
                  onBack={() => goTo('s02-register')}
                />
              ) : route === 's04-dock' ? (
                <GameDockScreen
                  onLaunchGame={(target) => goTo(target)}
                  onBack={() => goTo('s03-mode')}
                />
              ) : route === 's05-maze' ? (
                <MazeScreen
                  onReveal={() => goTo('s10-reveal')}
                  onQuit={() => goTo('s03-mode')}
                />
              ) : route === 's06-goblins' ? (
                <GoblinsScreen
                  onReveal={() => goTo('s10-reveal')}
                  onQuit={() => goTo('s03-mode')}
                />
              ) : route === 's07-tiles' ? (
                <TilesScreen
                  onReveal={() => goTo('s10-reveal')}
                  onQuit={() => goTo('s03-mode')}
                />
              ) : route === 's08-courier' ? (
                <CourierScreen
                  onReveal={() => goTo('s10-reveal')}
                  onQuit={() => goTo('s03-mode')}
                />
              ) : route === 's09-queens' ? (
                <QueensScreen
                  onReveal={() => goTo('s10-reveal')}
                  onQuit={() => goTo('s03-mode')}
                />
              ) : route === 's10-reveal' ? (
                <RevealScreen
                  onContinue={async () => {
                    if (mode === 'gauntlet' && activeGame && activeResult) {
                      recordGauntletRound({
                        gameId: activeGame.id,
                        score: activeResult.score,
                        solved: activeResult.solved,
                      });
                      if (gauntletRound < 5) {
                        goTo('s15-interstitial');
                        return;
                      }
                      if (sessionId && !sessionId.startsWith('local-')) {
                        const res = await finishGauntlet({
                          sessionId,
                          difficulty,
                          partial: false,
                        });
                        setGauntletFinish(false, res.rank);
                      } else {
                        setGauntletFinish(false, null);
                      }
                    }
                    goTo('s11-result');
                  }}
                />
              ) : route === 's11-result' ? (
                <ResultScreen
                  onNextPlayer={returnToAttract}
                  onSeeBoard={() => goTo('s12-hall')}
                />
              ) : route === 's12-hall' ? (
                <HallScreen
                  onNextPlayer={returnToAttract}
                  onBack={() => goTo('s01-attract')}
                />
              ) : route === 'admin' ? (
                adminAuthed ? (
                  <ControlRoomScreen
                    onExit={() => {
                      setAdminAuthed(false);
                      goTo('s01-attract');
                    }}
                    onUnauthorized={() => setAdminAuthed(false)}
                  />
                ) : (
                  <AdminLoginScreen
                    onAuthenticated={() => setAdminAuthed(true)}
                    onBack={() => goTo('s01-attract')}
                  />
                )
              ) : route === 's15-interstitial' ? (
                <GauntletInterstitialScreen
                  onNextGame={(target) => goTo(target)}
                  onQuitRecorded={() => goTo('s11-result')}
                />
              ) : route === 'kitchen-sink' ? (
                <KitchenSink onBack={() => goTo('s01-attract')} />
              ) : (
                <Card>
                  <div style={{ maxWidth: 520, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', alignItems: 'center' }}>
                    <h2 className="t-h2">Module Pending (Phase 3+)</h2>
                    <p className="t-body" style={{ color: 'var(--ink-soft)' }}>
                      Route <span className="t-mono">{route}</span> is wired in the router and ready for implementation.
                    </p>
                    <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
                      <Button variant="secondary" onClick={() => goTo('s04-dock')}>
                        Back to Games
                      </Button>
                      <Button variant="ghost" onClick={returnToAttract}>
                        Attract
                      </Button>
                    </div>
                    <p className="t-caption" style={{ color: 'var(--ink-muted)' }}>
                      Reset chord: <Keycap>Ctrl</Keycap> + <Keycap>Shift</Keycap> + <Keycap>R</Keycap>
                    </p>
                  </div>
                </Card>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {showDock && <Dock activeRoute={route} onSelect={handleDockSelect} />}
        </div>
      </ErrorBoundary>
    </MotionConfig>
  );
}
