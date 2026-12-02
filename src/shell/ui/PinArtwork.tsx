import type { GameId } from '@/games/types';

export function PinArtwork({ kind }: { kind: GameId }) {
  switch (kind) {
    case 'maze':
      return (
        <svg viewBox="0 0 360 460" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="460" fill="var(--surface-card)" />
          <g stroke="var(--hairline)" strokeWidth="1.5">
            <line x1="60" y1="0" x2="60" y2="460" />
            <line x1="120" y1="0" x2="120" y2="460" />
            <line x1="180" y1="0" x2="180" y2="460" />
            <line x1="240" y1="0" x2="240" y2="460" />
            <line x1="300" y1="0" x2="300" y2="460" />
            <line x1="0" y1="80" x2="360" y2="80" />
            <line x1="0" y1="140" x2="360" y2="140" />
            <line x1="0" y1="200" x2="360" y2="200" />
            <line x1="0" y1="260" x2="360" y2="260" />
            <line x1="0" y1="320" x2="360" y2="320" />
            <line x1="0" y1="380" x2="360" y2="380" />
          </g>
          <rect x="60" y="140" width="60" height="60" fill="var(--algo-fill)" />
          <rect x="120" y="140" width="60" height="60" fill="var(--algo-fill)" />
          <rect x="120" y="200" width="60" height="60" fill="var(--algo-fill)" />
          <rect x="180" y="200" width="60" height="60" fill="var(--algo-fill)" />
          <rect x="180" y="260" width="60" height="60" fill="var(--algo-fill)" />
          <path
            d="M 60 80 H 240 V 140 M 120 80 V 260 H 60 M 300 140 V 320 H 120 V 380 M 240 200 H 300 M 180 260 V 380 H 300"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 90 110 H 150 V 230 H 210 V 290 H 270"
            fill="none"
            stroke="var(--accent-purple)"
            strokeWidth="6"
            strokeDasharray="10 8"
            strokeLinecap="round"
          />
          <path
            d="M 90 110 V 170 H 90 V 290 H 150 V 350 H 270 V 290"
            fill="none"
            stroke="var(--focus-outer)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="90" cy="110" r="14" fill="var(--focus-outer)" />
          <circle cx="90" cy="110" r="6" fill="var(--canvas)" />
          <circle cx="270" cy="290" r="16" fill="var(--primary)" />
          <circle cx="270" cy="290" r="6" fill="var(--canvas)" />
        </svg>
      );

    case 'goblins':
      return (
        <svg viewBox="0 0 360 360" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="360" fill="var(--surface-card)" />
          <rect x="36" y="42" width="288" height="276" rx="20" fill="var(--canvas)" stroke="var(--hairline)" strokeWidth="2" />
          <g fill="var(--surface-card)" stroke="var(--hairline)" strokeWidth="1.5">
            <rect x="56" y="64" width="56" height="44" rx="8" />
            <rect x="120" y="64" width="56" height="44" rx="8" />
            <rect x="184" y="64" width="56" height="44" rx="8" />
            <rect x="248" y="64" width="56" height="44" rx="8" />
            <rect x="56" y="116" width="56" height="44" rx="8" />
            <rect x="120" y="116" width="56" height="44" rx="8" fill="var(--algo-fill)" stroke="var(--accent-purple)" />
            <rect x="184" y="116" width="56" height="44" rx="8" />
            <rect x="248" y="116" width="56" height="44" rx="8" fill="var(--success-pale)" stroke="var(--success-deep)" />
          </g>
          <polygon points="108,210 144,186 180,210 166,252 122,252" fill="var(--accent-purple)" />
          <polygon points="212,204 252,188 274,226 244,262 204,244" fill="var(--focus-outer)" />
          <circle cx="96" cy="248" r="22" fill="var(--primary)" />
          <rect x="56" y="282" width="248" height="14" rx="7" fill="var(--secondary-bg)" />
          <rect x="56" y="282" width="182" height="14" rx="7" fill="var(--accent-purple)" />
        </svg>
      );

    case 'tiles':
      return (
        <svg viewBox="0 0 360 440" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="440" fill="var(--surface-card)" />
          <rect x="40" y="64" width="280" height="280" rx="24" fill="var(--canvas)" stroke="var(--hairline)" strokeWidth="2" />
          <rect x="58" y="82" width="76" height="76" rx="14" fill="var(--success-pale)" />
          <rect x="142" y="82" width="76" height="76" rx="14" fill="var(--success-pale)" />
          <rect x="226" y="82" width="76" height="76" rx="14" fill="var(--surface-card)" stroke="var(--hairline)" strokeWidth="2" />
          <rect x="58" y="166" width="76" height="76" rx="14" fill="var(--you-fill)" stroke="var(--focus-outer)" strokeWidth="2" />
          <rect x="142" y="166" width="76" height="76" rx="14" fill="var(--algo-fill)" stroke="var(--accent-purple)" strokeWidth="2" />
          <rect x="226" y="166" width="76" height="76" rx="14" fill="var(--surface-card)" stroke="var(--hairline)" strokeWidth="2" />
          <rect x="58" y="250" width="76" height="76" rx="14" fill="var(--surface-card)" stroke="var(--hairline)" strokeWidth="2" />
          <rect x="142" y="250" width="76" height="76" rx="14" fill="var(--you-fill)" />
          <rect x="226" y="250" width="76" height="76" rx="14" fill="var(--secondary-bg)" strokeDasharray="6 4" stroke="var(--ash)" strokeWidth="2" />
          <g fill="var(--ink)" fontFamily="sans-serif" fontWeight="700" fontSize="28" textAnchor="middle" dominantBaseline="central">
            <text x="96" y="120">1</text>
            <text x="180" y="120">2</text>
            <text x="264" y="120">5</text>
            <text x="96" y="204">4</text>
            <text x="180" y="204">3</text>
            <text x="264" y="204">6</text>
            <text x="96" y="288">7</text>
            <text x="180" y="288">8</text>
          </g>
          <path d="M 180 204 L 264 120" stroke="var(--accent-purple)" strokeWidth="4" strokeDasharray="6 4" />
        </svg>
      );

    case 'courier':
      return (
        <svg viewBox="0 0 360 400" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="400" fill="var(--surface-card)" />
          <path d="M -20 310 C 90 240, 230 350, 380 190" fill="none" stroke="var(--you-fill)" strokeWidth="26" strokeLinecap="round" />
          <ellipse cx="105" cy="115" rx="70" ry="42" fill="none" stroke="var(--hairline)" strokeWidth="2" />
          <ellipse cx="105" cy="115" rx="42" ry="24" fill="none" stroke="var(--hairline)" strokeWidth="2" />
          <path d="M 96 110 L 246 88 L 284 214 L 180 292 L 76 238 Z" fill="none" stroke="var(--accent-purple)" strokeWidth="4.5" strokeDasharray="9 6" strokeLinejoin="round" />
          <path d="M 96 110 L 180 292 L 284 214 L 246 88 L 76 238 Z" fill="none" stroke="var(--focus-outer)" strokeWidth="4" strokeLinejoin="round" />
          <circle cx="96" cy="110" r="18" fill="var(--primary)" />
          <circle cx="246" cy="88" r="13" fill="var(--canvas)" stroke="var(--ink)" strokeWidth="3" />
          <circle cx="284" cy="214" r="13" fill="var(--focus-outer)" />
          <circle cx="180" cy="292" r="13" fill="var(--accent-purple)" />
          <circle cx="76" cy="238" r="13" fill="var(--canvas)" stroke="var(--ink)" strokeWidth="3" />
        </svg>
      );

    case 'queens':
      return (
        <svg viewBox="0 0 360 480" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="480" fill="var(--surface-card)" />
          <g transform="translate(40,76)">
            <rect width="280" height="280" rx="16" fill="var(--canvas)" stroke="var(--hairline)" strokeWidth="2" />
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3].map((c) =>
                (r + c) % 2 === 1 ? (
                  <rect key={`${r}-${c}`} x={c * 70} y={r * 70} width="70" height="70" fill="var(--secondary-bg)" opacity="0.55" />
                ) : null,
              ),
            )}
            <line x1="35" y1="105" x2="175" y2="245" stroke="var(--primary)" strokeWidth="3.5" strokeDasharray="6 4" />
            <circle cx="105" cy="35" r="20" fill="var(--accent-purple)" />
            <circle cx="245" cy="105" r="20" fill="var(--accent-purple)" />
            <circle cx="35" cy="175" r="20" fill="var(--focus-outer)" />
            <circle cx="175" cy="245" r="20" fill="var(--primary)" />
            <g fill="var(--canvas)" fontFamily="sans-serif" fontWeight="700" fontSize="18" textAnchor="middle" dominantBaseline="central">
              <text x="105" y="36">Q</text>
              <text x="245" y="106">Q</text>
              <text x="35" y="176">Q</text>
              <text x="175" y="246">Q</text>
            </g>
          </g>
        </svg>
      );
  }
}
