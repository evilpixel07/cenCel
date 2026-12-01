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
  | 'admin'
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
  'admin',
  's15-interstitial',
  'kitchen-sink',
]);

export function parseHashRoute(hash: string, pathname = ''): ScreenRoute {
  if (pathname.replace(/\/+$/, '') === '/admin') {
    return 'admin';
  }
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (VALID_ROUTES.has(cleaned)) {
    return cleaned as ScreenRoute;
  }
  return 's01-attract';
}

export function navigate(route: ScreenRoute): void {
  if (route === 'admin') {
    if (window.location.pathname !== '/admin') {
      window.history.pushState(null, '', '/admin');
    }
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  if (window.location.pathname !== '/') {
    window.history.pushState(null, '', '/');
  }
  const target = `#/${route}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  } else {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
}

export function useHashRoute(): [ScreenRoute, (route: ScreenRoute) => void] {
  const [route, setRoute] = useState<ScreenRoute>(() =>
    parseHashRoute(window.location.hash, window.location.pathname),
  );

  useEffect(() => {
    const onRouteChange = () => {
      setRoute(parseHashRoute(window.location.hash, window.location.pathname));
    };
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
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
  admin: 'Control Room',
  's15-interstitial': 'The Brainiac Gauntlet',
  'kitchen-sink': 'Design Kit',
};
