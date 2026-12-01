export type ArtworkKind =
  | 'maze'
  | 'goblins'
  | 'tiles'
  | 'courier'
  | 'queens'
  | 'gauntlet'
  | 'hall'
  | 'bfs-frontier'
  | 'dp-table'
  | 'manhattan'
  | 'tsp-subsets'
  | 'backtrack-tree';

export function PinArtwork({ kind }: { kind: ArtworkKind }) {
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

    case 'gauntlet':
      return (
        <svg viewBox="0 0 360 420" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="420" fill="var(--surface-dark)" />
          <rect x="42" y="54" width="276" height="52" rx="14" fill="var(--canvas)" opacity="0.14" />
          <rect x="42" y="120" width="276" height="52" rx="14" fill="var(--focus-outer)" />
          <rect x="42" y="186" width="276" height="52" rx="14" fill="var(--accent-purple)" />
          <rect x="42" y="252" width="276" height="52" rx="14" fill="var(--primary)" />
          <rect x="42" y="318" width="276" height="52" rx="14" fill="var(--canvas)" opacity="0.2" />
          <g fill="var(--on-dark)" fontFamily="sans-serif" fontWeight="700" fontSize="15">
            <text x="64" y="85">01 · Cyber Maze Rush</text>
            <text x="64" y="151">02 · Greedy Goblins</text>
            <text x="64" y="217">03 · Glitch Tiles</text>
            <text x="64" y="283">04 · Courier Chaos</text>
            <text x="64" y="349">05 · Backtrack Attack</text>
          </g>
        </svg>
      );

    case 'hall':
      return (
        <svg viewBox="0 0 360 360" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="360" fill="var(--surface-card)" />
          <rect x="46" y="170" width="76" height="130" rx="16" fill="var(--secondary-bg)" />
          <rect x="142" y="100" width="76" height="200" rx="16" fill="var(--primary)" />
          <rect x="238" y="196" width="76" height="104" rx="16" fill="var(--accent-purple)" />
          <circle cx="180" cy="64" r="20" fill="var(--surface-dark)" />
          <text x="180" y="65" fill="var(--on-dark)" fontFamily="sans-serif" fontWeight="700" fontSize="16" textAnchor="middle" dominantBaseline="central">#1</text>
        </svg>
      );

    case 'bfs-frontier':
      return (
        <svg viewBox="0 0 360 360" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="360" fill="var(--surface-card)" />
          <circle cx="180" cy="180" r="132" fill="none" stroke="var(--hairline)" strokeWidth="2" strokeDasharray="6 6" />
          <circle cx="180" cy="180" r="90" fill="var(--algo-fill)" stroke="var(--accent-purple)" strokeWidth="3" />
          <circle cx="180" cy="180" r="48" fill="var(--you-fill)" stroke="var(--focus-outer)" strokeWidth="3" />
          <circle cx="180" cy="180" r="14" fill="var(--primary)" />
        </svg>
      );

    case 'dp-table':
      return (
        <svg viewBox="0 0 360 440" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="440" fill="var(--surface-card)" />
          {[0, 1, 2, 3, 4].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const highlight = (r === 2 && c === 2) || (r === 3 && c === 3) || (r === 4 && c === 3);
              return (
                <rect
                  key={`${r}-${c}`}
                  x={48 + c * 68}
                  y={58 + r * 68}
                  width="56"
                  height="56"
                  rx="12"
                  fill={highlight ? 'var(--accent-purple)' : 'var(--canvas)'}
                  stroke="var(--hairline)"
                  strokeWidth="2"
                />
              );
            }),
          )}
        </svg>
      );

    case 'manhattan':
      return (
        <svg viewBox="0 0 360 360" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="360" fill="var(--surface-card)" />
          <path d="M 72 288 H 288 V 72" fill="none" stroke="var(--focus-outer)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="72" y1="288" x2="288" y2="72" stroke="var(--accent-purple)" strokeWidth="4" strokeDasharray="8 6" />
          <circle cx="72" cy="288" r="16" fill="var(--focus-outer)" />
          <circle cx="288" cy="72" r="16" fill="var(--primary)" />
        </svg>
      );

    case 'tsp-subsets':
      return (
        <svg viewBox="0 0 360 440" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="440" fill="var(--surface-card)" />
          <polygon points="180,68 296,176 250,336 110,336 64,176" fill="var(--canvas)" stroke="var(--accent-purple)" strokeWidth="4" />
          <line x1="180" y1="68" x2="250" y2="336" stroke="var(--hairline)" strokeWidth="2.5" />
          <line x1="180" y1="68" x2="110" y2="336" stroke="var(--hairline)" strokeWidth="2.5" />
          <line x1="64" y1="176" x2="296" y2="176" stroke="var(--focus-outer)" strokeWidth="3" strokeDasharray="7 5" />
          <circle cx="180" cy="68" r="16" fill="var(--primary)" />
          <circle cx="296" cy="176" r="14" fill="var(--accent-purple)" />
          <circle cx="250" cy="336" r="14" fill="var(--focus-outer)" />
          <circle cx="110" cy="336" r="14" fill="var(--accent-purple)" />
          <circle cx="64" cy="176" r="14" fill="var(--focus-outer)" />
        </svg>
      );

    case 'backtrack-tree':
      return (
        <svg viewBox="0 0 360 360" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="360" height="360" fill="var(--surface-card)" />
          <line x1="180" y1="64" x2="100" y2="176" stroke="var(--ink)" strokeWidth="3" />
          <line x1="180" y1="64" x2="260" y2="176" stroke="var(--accent-purple)" strokeWidth="4" />
          <line x1="100" y1="176" x2="60" y2="288" stroke="var(--hairline)" strokeWidth="3" strokeDasharray="5 5" />
          <line x1="260" y1="176" x2="220" y2="288" stroke="var(--accent-purple)" strokeWidth="4" />
          <line x1="260" y1="176" x2="300" y2="288" stroke="var(--primary)" strokeWidth="3" strokeDasharray="5 5" />
          <circle cx="180" cy="64" r="16" fill="var(--ink)" />
          <circle cx="100" cy="176" r="14" fill="var(--stone)" />
          <circle cx="260" cy="176" r="14" fill="var(--accent-purple)" />
          <circle cx="220" cy="288" r="16" fill="var(--success-deep)" />
          <circle cx="300" cy="288" r="14" fill="var(--primary)" />
        </svg>
      );
  }
}
