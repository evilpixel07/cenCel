import { useEffect, useState } from 'react';

export type ScreenRoute =
  | 's00-boot'
  | 's01-attract'
  | 's02-register'
  | 's03-mode'
  | 's04-dock'
  | 's05-maze'
  | 's06-goblins'
  | 's07-tiles'
  | 's08-courier'
  | 's09-queens'
  | 's10-reveal'
  | 's11-result'
  | 's12-hall'
  | 's13-admin-login'
  | 's14-control'
  | 's15-interstitial'
  | 'kitchen-sink';

const VALID_ROUTES = new Set<string>([
  's00-boot',
  's01-attract',
  's02-register',
  's03-mode',
  's04-dock',
  's05-maze',
  's06-goblins',
  's07-tiles',
  's08-courier',
  's09-queens',
  's10-reveal',
  's11-result',
  's12-hall',
  's13-admin-login',
  's14-control',
  's15-interstitial',
  'kitchen-sink',
]);

export function parseHashRoute(hash: string): ScreenRoute {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (VALID_ROUTES.has(cleaned)) {
    return cleaned as ScreenRoute;
  }
  return 's01-attract';
}

export function navigate(route: ScreenRoute): void {
  const target = `#/${route}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export function useHashRoute(): [ScreenRoute, (route: ScreenRoute) => void] {
  const [route, setRoute] = useState<ScreenRoute>(() =>
    parseHashRoute(window.location.hash),
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return [route, navigate];
}

export const ROUTE_BREADCRUMBS: Record<ScreenRoute, string> = {
  's00-boot': 'Boot',
  's01-attract': 'Attract',
  's02-register': 'Register',
  's03-mode': 'Mode Select',
  's04-dock': 'Games',
  's05-maze': 'Games ▸ Cyber Maze Rush',
  's06-goblins': 'Games ▸ Greedy Goblins',
  's07-tiles': 'Games ▸ Glitch Tiles',
  's08-courier': 'Games ▸ Courier Chaos',
  's09-queens': 'Games ▸ Backtrack Attack',
  's10-reveal': 'Algorithm Reveal',
  's11-result': 'Result',
  's12-hall': 'Hall of Brainiacs',
  's13-admin-login': 'Control Room ▸ Login',
  's14-control': 'Control Room',
  's15-interstitial': 'The Brainiac Gauntlet',
  'kitchen-sink': 'Design Kit',
};
