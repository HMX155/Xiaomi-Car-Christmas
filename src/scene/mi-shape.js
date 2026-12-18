/**
 * Xiaomi-inspired "mi" stencil for the custom firework.
 *
 * Coordinates are normalised to the width of the mark: x ∈ [-0.5, 0.5] and
 * y is up. `MI_MARK_RATIO` is the reference wordmark's height / width. The
 * outline is traced from the supplied reference artwork, then sampled on a
 * small square grid so every particle lands inside the stroke; the border of
 * that grid becomes the bright spark contour and a sparse interior selection
 * gives the mark its volume.
 */
import { mulberry32 } from '../utils.js';

export const MI_MARK_RATIO = 0.638;
const RES = 72;

// The arch (left stem + top + right stem) with its inner counter removed.
// Top-down coordinates, width-normalised to 1.
const ARCH = [
  [0, 0], [0.36, 0], [0.45, 0], [0.50, 0.0036], [0.541, 0.0064], [0.575, 0.0128],
  [0.614, 0.0255], [0.657, 0.051], [0.679, 0.0765], [0.692, 0.102], [0.702, 0.128],
  [0.705, 0.14], [0.708, 0.153], [0.714, 0.179], [0.716, 0.204], [0.718, 0.23],
  [0.719, 0.255], [0.72, 0.281], [0.72, MI_MARK_RATIO],
  [0.565, MI_MARK_RATIO], [0.565, 0.256], [0.561, 0.23], [0.555, 0.204],
  [0.544, 0.179], [0.518, 0.153], [0.484, 0.14], [0.45, 0.132],
  [0.155, 0.132], [0.155, MI_MARK_RATIO], [0, MI_MARK_RATIO],
];

function roundedRectPolygon(x, y, w, h, radius, steps = 5) {
  const r = Math.min(radius, w / 2, h / 2);
  const corners = [
    [x + w - r, y + r, -Math.PI / 2, 0],
    [x + w - r, y + h - r, 0, Math.PI / 2],
    [x + r, y + h - r, Math.PI / 2, Math.PI],
    [x + r, y + r, Math.PI, Math.PI * 1.5],
  ];
  const pts = [];
  for (const [cx, cy, a0, a1] of corners) {
    for (let k = 0; k <= steps; k++) {
      const a = a0 + ((a1 - a0) * k) / steps;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return pts;
}

// Central post of the "m", then the separate "i" stroke.
const CENTER_POST = roundedRectPolygon(0.279, 0.246, 0.162, MI_MARK_RATIO - 0.246, 0.014);
const I_POST = roundedRectPolygon(0.845, 0, 0.155, MI_MARK_RATIO, 0.014);
const POLYGONS = [ARCH, CENTER_POST, I_POST];

function insidePolys(x, y) {
  for (const poly of POLYGONS) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) return true;
  }
  return false;
}

function toCentered(u, v) {
  return { x: u - 0.5, y: MI_MARK_RATIO / 2 - v };
}

function buildStencil({ reduced = false } = {}) {
  const rows = Math.ceil(RES * MI_MARK_RATIO);
  const edgeCells = [];
  const interiorCells = [];
  const at = (i, j) => i >= 0 && j >= 0 && i < RES && j < rows && insidePolys((i + 0.5) / RES, (j + 0.5) / RES);

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < RES; i++) {
      if (!at(i, j)) continue;
      let edge = false;
      for (let dj = -1; dj <= 1 && !edge; dj++) {
        for (let di = -1; di <= 1; di++) {
          if ((di || dj) && !at(i + di, j + dj)) { edge = true; break; }
        }
      }
      if (edge) edgeCells.push([i, j]);
      else interiorCells.push([i, j]);
    }
  }

  const rng = mulberry32(0x4d49); // "MI"
  const jitter = () => (rng() - 0.5) * 0.64;
  const point = (i, j) => {
    return toCentered((i + 0.5 + jitter()) / RES, (j + 0.5 + jitter()) / RES);
  };

  // The full contour is kept so the emblem reads clearly over the lit forest.
  // Reduced motion drops to a checkerboard subset to respect its lower budget.
  const edge = edgeCells
    .filter(([i, j]) => !reduced || ((i + j) & 1) === 0)
    .map(([i, j]) => point(i, j));

  for (let i = interiorCells.length - 1; i > 0; i--) {
    const k = Math.floor(rng() * (i + 1));
    [interiorCells[i], interiorCells[k]] = [interiorCells[k], interiorCells[i]];
  }
  const fill = interiorCells.slice(0, reduced ? 36 : 120).map(([i, j]) => point(i, j));

  return { edge, fill };
}

const FULL = buildStencil({ reduced: false });
const REDUCED = buildStencil({ reduced: true });

/** Cached, deterministic particle layouts: { edge[], fill[] }. */
export const MI_STENCIL = Object.freeze({ full: FULL, reduced: REDUCED });
