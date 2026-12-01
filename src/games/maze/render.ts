import {
  DIR_E,
  DIR_N,
  DIR_S,
  DIR_W,
  type CellCoord,
  type MazeInstance,
} from './types';

export interface ThemePalette {
  surface: string;
  surfaceAlt: string;
  ink: string;
  borderStrong: string;
  you: string;
  youFill: string;
  algo: string;
  algoFill: string;
  brand: string;
  success: string;
}

export function readThemePalette(): ThemePalette {
  const styles = getComputedStyle(document.documentElement);
  const get = (v: string, fb: string) => styles.getPropertyValue(v).trim() || fb;
  return {
    surface: get('--surface', 'rgb(255, 255, 255)'),
    surfaceAlt: get('--surface-alt', 'rgb(246, 246, 243)'),
    ink: get('--ink', 'rgb(0, 0, 0)'),
    borderStrong: get('--border-strong', 'rgb(200, 200, 193)'),
    you: get('--you', 'rgb(67, 94, 229)'),
    youFill: get('--you-fill', 'rgba(67, 94, 229, 0.12)'),
    algo: get('--algo', 'rgb(126, 35, 139)'),
    algoFill: get('--algo-fill', 'rgba(126, 35, 139, 0.11)'),
    brand: get('--brand', 'rgb(230, 0, 35)'),
    success: get('--success', 'rgb(16, 60, 37)'),
  };
}

export function renderMazeGameplay(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  instance: MazeInstance,
  playerPos: CellCoord,
  trail: CellCoord[],
  palette: ThemePalette,
): void {
  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, canvasW, canvasH);

  const pad = 28;
  const cellSize = Math.floor(
    Math.min((canvasW - pad * 2) / instance.width, (canvasH - pad * 2) / instance.height),
  );
  const offsetX = Math.floor((canvasW - cellSize * instance.width) / 2);
  const offsetY = Math.floor((canvasH - cellSize * instance.height) / 2);

  // Warm cream floor
  ctx.fillStyle = palette.surfaceAlt;
  ctx.fillRect(offsetX, offsetY, cellSize * instance.width, cellSize * instance.height);

  // Start & Exit markers
  ctx.fillStyle = palette.youFill;
  ctx.fillRect(
    offsetX + instance.start.x * cellSize + 3,
    offsetY + instance.start.y * cellSize + 3,
    cellSize - 6,
    cellSize - 6,
  );

  ctx.fillStyle = palette.brand;
  ctx.beginPath();
  ctx.arc(
    offsetX + (instance.exit.x + 0.5) * cellSize,
    offsetY + (instance.exit.y + 0.5) * cellSize,
    cellSize * 0.34,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Player trail (solid blue line)
  if (trail.length > 1) {
    ctx.strokeStyle = palette.you;
    ctx.lineWidth = Math.max(3, Math.floor(cellSize * 0.16));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < trail.length; i++) {
      const px = offsetX + (trail[i].x + 0.5) * cellSize;
      const py = offsetY + (trail[i].y + 0.5) * cellSize;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Maze walls
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = Math.max(2, Math.floor(cellSize * 0.09));
  ctx.lineCap = 'square';
  ctx.beginPath();

  for (let y = 0; y < instance.height; y++) {
    for (let x = 0; x < instance.width; x++) {
      const mask = instance.cells[y * instance.width + x];
      const x0 = offsetX + x * cellSize;
      const y0 = offsetY + y * cellSize;
      const x1 = x0 + cellSize;
      const y1 = y0 + cellSize;

      if ((mask & DIR_N) === 0) {
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y0);
      }
      if ((mask & DIR_E) === 0) {
        ctx.moveTo(x1, y0);
        ctx.lineTo(x1, y1);
      }
      if ((mask & DIR_S) === 0) {
        ctx.moveTo(x0, y1);
        ctx.lineTo(x1, y1);
      }
      if ((mask & DIR_W) === 0) {
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0, y1);
      }
    }
  }
  ctx.stroke();

  // Player car marker
  const carX = offsetX + (playerPos.x + 0.5) * cellSize;
  const carY = offsetY + (playerPos.y + 0.5) * cellSize;
  const r = cellSize * 0.3;
  ctx.fillStyle = palette.you;
  ctx.beginPath();
  ctx.arc(carX, carY, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = palette.surface;
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function renderMazeRevealCanvas(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  visual: {
    width: number;
    height: number;
    cells: number[];
    start: CellCoord;
    exit: CellCoord;
    visited: CellCoord[];
    frontier: CellCoord[];
    algoPath: CellCoord[];
    playerPath: CellCoord[];
  },
  palette: ThemePalette,
): void {
  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, canvasW, canvasH);

  const pad = 20;
  const cellSize = Math.floor(
    Math.min((canvasW - pad * 2) / visual.width, (canvasH - pad * 2) / visual.height),
  );
  const offsetX = Math.floor((canvasW - cellSize * visual.width) / 2);
  const offsetY = Math.floor((canvasH - cellSize * visual.height) / 2);

  // Visited BFS/A* cells
  ctx.fillStyle = palette.algoFill;
  for (const v of visual.visited) {
    ctx.fillRect(
      offsetX + v.x * cellSize + 2,
      offsetY + v.y * cellSize + 2,
      cellSize - 4,
      cellSize - 4,
    );
  }

  // Frontier cells (editorial purple diamonds)
  ctx.fillStyle = palette.algo;
  for (const f of visual.frontier) {
    const cx = offsetX + (f.x + 0.5) * cellSize;
    const cy = offsetY + (f.y + 0.5) * cellSize;
    const r = cellSize * 0.24;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
  }

  // Player trail (solid blue)
  if (visual.playerPath.length > 1) {
    ctx.save();
    ctx.strokeStyle = palette.you;
    ctx.lineWidth = Math.max(2, Math.floor(cellSize * 0.14));
    ctx.beginPath();
    for (let i = 0; i < visual.playerPath.length; i++) {
      const px = offsetX + (visual.playerPath[i].x + 0.5) * cellSize;
      const py = offsetY + (visual.playerPath[i].y + 0.5) * cellSize;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Algorithm optimal path (dashed purple) + Ghost Car riding the head
  if (visual.algoPath.length > 0) {
    if (visual.algoPath.length > 1) {
      ctx.save();
      ctx.strokeStyle = palette.algo;
      ctx.lineWidth = Math.max(3, Math.floor(cellSize * 0.2));
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      for (let i = 0; i < visual.algoPath.length; i++) {
        const px = offsetX + (visual.algoPath[i].x + 0.5) * cellSize;
        const py = offsetY + (visual.algoPath[i].y + 0.5) * cellSize;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    const head = visual.algoPath[visual.algoPath.length - 1];
    const gx = offsetX + (head.x + 0.5) * cellSize;
    const gy = offsetY + (head.y + 0.5) * cellSize;
    ctx.fillStyle = palette.algo;
    ctx.beginPath();
    ctx.arc(gx, gy, cellSize * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.surface;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Walls
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = Math.max(1.5, Math.floor(cellSize * 0.08));
  ctx.beginPath();
  for (let y = 0; y < visual.height; y++) {
    for (let x = 0; x < visual.width; x++) {
      const mask = visual.cells[y * visual.width + x];
      const x0 = offsetX + x * cellSize;
      const y0 = offsetY + y * cellSize;
      const x1 = x0 + cellSize;
      const y1 = y0 + cellSize;
      if ((mask & DIR_N) === 0) {
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y0);
      }
      if ((mask & DIR_E) === 0) {
        ctx.moveTo(x1, y0);
        ctx.lineTo(x1, y1);
      }
      if ((mask & DIR_S) === 0) {
        ctx.moveTo(x0, y1);
        ctx.lineTo(x1, y1);
      }
      if ((mask & DIR_W) === 0) {
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0, y1);
      }
    }
  }
  ctx.stroke();

  // Exit portal
  ctx.fillStyle = palette.brand;
  ctx.beginPath();
  ctx.arc(
    offsetX + (visual.exit.x + 0.5) * cellSize,
    offsetY + (visual.exit.y + 0.5) * cellSize,
    cellSize * 0.3,
    0,
    Math.PI * 2,
  );
  ctx.fill();
}
