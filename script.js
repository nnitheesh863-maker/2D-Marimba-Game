/* =====================================================================
   MARIMBA PLANIMETER — Modular HTML5 Canvas 2D Strategy Puzzle Engine
   Pure Vanilla JS · Zero External Dependencies
   Modules:
     1. Config             - Constants, palette, rosewood scale table
     2. MathUtil           - Vectors, IK, Green's Theorem, intersections
     3. CollisionSystem    - Reach annulus, obstacles, bars, hit-testing
     4. AudioEngine        - Procedural Web Audio marimba & wheel synth
     5. LevelLibrary       - 10 handcrafted puzzle levels + Freeplay
     6. FXSystem           - Ripples, particles, floating text, vibrations
     7. GameStateManager   - FSM, persistence, undo, win logic, HUD sync
     8. InputController    - Pointer, drag, right-click, keyboard control
     9. RenderingSystem    - Cached procedural textures & Canvas 2D art
    10. GameEngine         - Fixed-timestep loop, resize, ambient demo
   ===================================================================== */

(function MarimbaPlanimeterApp() {
  'use strict';

  /* -------------------------------------------------------------------
     1. CONFIG & PALETTE
     ------------------------------------------------------------------- */
  const Config = Object.freeze({
    WORLD_W: 1200,
    WORLD_H: 760,
    GRID_COLS: 12,
    GRID_ROWS: 8,
    CELL: 72,
    // Computed board origin so grid sits centered with generous brass margins
    ORIGIN_X: (1200 - 12 * 72) / 2, // 168
    ORIGIN_Y: (760 - 8 * 72) / 2,   // 92
    POLE_RADIUS: 0.28,
    EPS: 0.025,
    MAX_DT: 0.05,
    SAVE_KEY: 'marimba_planimeter_save_v1',
    ROMAN: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'],
    DIFFICULTY: Object.freeze({
      relaxed:  { label: 'Relaxed',  tolMult: 1.5,  timeMult: 1.35, attDelta: 2,  scoreMult: 0.90 },
      standard: { label: 'Standard', tolMult: 1.0,  timeMult: 1.00, attDelta: 0,  scoreMult: 1.00 },
      virtuoso: { label: 'Virtuoso', tolMult: 0.5,  timeMult: 0.78, attDelta: -1, scoreMult: 1.25 }
    }),
    ACHIEVEMENTS: Object.freeze([
      { id: 'first_resonance',   icon: '♪',  title: 'First Resonance',     desc: 'Complete Folio I and begin your catalog.' },
      { id: 'gauntlet_victor',   icon: '⚔',  title: 'Gauntlet Victor',     desc: 'Conquer all 3 phases of Folio II.' },
      { id: 'perfect_precision', icon: '◎',  title: 'Exact Integral',      desc: 'Finish any folio with 100% accuracy.' },
      { id: 'spotless_trace',    icon: '✦',  title: 'Steady Stylus',       desc: 'Complete any folio with 0 mistakes.' },
      { id: 'three_star_debut',  icon: '★',  title: 'Virtuoso Note',       desc: 'Earn a 3-star rating on any folio.' },
      { id: 'halfway_curator',   icon: '◈',  title: 'Lab Curator',         desc: 'Complete 5 different folios.' },
      { id: 'grand_master',      icon: '♛',  title: 'Grand Planimetrist',  desc: 'Complete all 10 laboratory folios.' },
      { id: 'star_collector',    icon: '✹',  title: 'Golden Constellation',desc: 'Collect 20 or more total stars.' },
      { id: 'all_stars',         icon: '❖',  title: 'Flawless Concerto',   desc: 'Earn all 30 stars across every folio.' },
      { id: 'replay_scholar',    icon: '↻',  title: 'Dedicated Scholar',   desc: 'Replay a completed folio or beat a best score.' }
    ]),
    NOTES: Object.freeze({
      C4: 261.63, 'C#4': 277.18,
      D4: 293.66, 'D#4': 311.13,
      E4: 329.63,
      F4: 349.23, 'F#4': 369.99,
      G4: 392.00, 'G#4': 415.30,
      A4: 440.00, 'A#4': 466.16,
      B4: 493.88,
      C5: 523.25, 'C#5': 554.37,
      D5: 587.33, 'D#5': 622.25,
      E5: 659.25,
      F5: 698.46, 'F#5': 739.99,
      G5: 783.99
    }),
    NOTE_COLORS: Object.freeze({
      C4: '#87331e', 'C#4': '#4c1d19',
      D4: '#913b22', 'D#4': '#51201b',
      E4: '#9b4326',
      F4: '#a04929', 'F#4': '#56231d',
      G4: '#8f3a21', 'G#4': '#4f1e19',
      A4: '#994326', 'A#4': '#55221c',
      B4: '#a34c2b',
      C5: '#ac542f', 'C#5': '#5b261f',
      D5: '#b45c33', 'D#5': '#602921',
      E5: '#933e24',
      F5: '#9d4728', 'F#5': '#58241d',
      G5: '#a7502d'
    }),
    SCALES: Object.freeze({
      chromatic: Object.freeze([
        'C4','C#4','D4','D#4','E4','F4','F#4','G4','G#4','A4','A#4','B4',
        'C5','C#5','D5','D#5','E5','F5','F#5','G5'
      ]),
      major: Object.freeze(['C4','D4','E4','F4','G4','A4','B4','C5','D5','E5','F5','G5']),
      pentatonic: Object.freeze(['C4','D4','E4','G4','A4','C5','D5','E5','G5']),
      minor: Object.freeze(['C4','D4','D#4','F4','G4','G#4','A#4','C5','D5','D#5','F5','G5']),
      blues: Object.freeze(['C4','D#4','F4','F#4','G4','A#4','C5','D#5','F5','F#5','G5'])
    }),
    UNITS: Object.freeze({
      u:  Object.freeze({ code: 'u',  label: 'Units',       lengthScale: 1,   areaScale: 1,    areaUnit: 'u²' }),
      cm: Object.freeze({ code: 'cm', label: 'Centimeters', lengthScale: 1,   areaScale: 1,    areaUnit: 'cm²' }),
      mm: Object.freeze({ code: 'mm', label: 'Millimeters', lengthScale: 10,  areaScale: 100,  areaUnit: 'mm²' }),
      m:  Object.freeze({ code: 'm',  label: 'Meters',      lengthScale: 0.5, areaScale: 0.25, areaUnit: 'm²' })
    }),
    UNIT_ORDER: Object.freeze(['u', 'cm', 'mm', 'm']),
    KEY_COMMANDS: Object.freeze({
      C4:     { badge: 'PT',   action: 'placePoint',   label: 'Place Point' },
      D4:     { badge: 'SEL',  action: 'selectNext',   label: 'Select Anchor' },
      E4:     { badge: 'BND',  action: 'closeLoop',    label: 'Confirm Boundary' },
      F4:     { badge: 'AREA', action: 'calcArea',     label: 'Calculate Area' },
      G4:     { badge: 'UNDO', action: 'undo',         label: 'Undo Point' },
      A4:     { badge: 'RST',  action: 'resetTrace',   label: 'Reset Trace' },
      B4:     { badge: 'POLE', action: 'switchPole',   label: 'Switch Pole' },
      C5:     { badge: 'PREV', action: 'prevLevel',    label: 'Previous Folio' },
      D5:     { badge: 'NEXT', action: 'nextLevel',    label: 'Next Folio' },
      E5:     { badge: 'UNIT', action: 'cycleUnit',    label: 'Cycle Unit' },
      F5:     { badge: 'VEC',  action: 'toggleVec',    label: 'Shoelace Vectors' },
      G5:     { badge: 'HINT', action: 'toggleHint',   label: 'Toggle Hint' },
      'C#4':  { badge: '←',    action: 'moveLeft',     label: 'Move Left' },
      'D#4':  { badge: '→',    action: 'moveRight',    label: 'Move Right' },
      'F#4':  { badge: '↑',    action: 'moveUp',       label: 'Move Up' },
      'G#4':  { badge: '↓',    action: 'moveDown',     label: 'Move Down' },
      'A#4':  { badge: 'CHK',  action: 'auditionTgt',  label: 'Play Target Chord' }
    }),
    PALETTE: Object.freeze({
      navyVoid: '#040811',
      navyDeep: '#081427',
      brassBright: '#ffe6a3',
      brass: '#d9aa4c',
      brassDeep: '#8c6422',
      teal: '#4fd1c5',
      emerald: '#48d5a3',
      emeraldFill: 'rgba(64, 210, 168, 0.24)',
      emeraldStroke: '#48d5a3',
      coral: '#e56d57',
      coralFill: 'rgba(229, 109, 87, 0.24)',
      coralStroke: '#ff9682',
      felt: '#271e27',
      feltBorder: '#e56d57',
      danger: '#e56d57'
    })
  });

  function gridToWorld(gx, gy) {
    return {
      x: Config.ORIGIN_X + gx * Config.CELL,
      y: Config.ORIGIN_Y + gy * Config.CELL
    };
  }

  function worldToGrid(wx, wy) {
    return {
      x: (wx - Config.ORIGIN_X) / Config.CELL,
      y: (wy - Config.ORIGIN_Y) / Config.CELL
    };
  }

  /* -------------------------------------------------------------------
     2. MATH & GEOMETRY UTILITIES (Green's Theorem + 2-Bone IK)
     ------------------------------------------------------------------- */
  const MathUtil = {
    dist(ax, ay, bx, by) {
      return Math.hypot(bx - ax, by - ay);
    },

    clamp(v, lo, hi) {
      return v < lo ? lo : v > hi ? hi : v;
    },

    lerp(a, b, t) {
      return a + (b - a) * t;
    },

    roundClean(n) {
      const r = Math.round(n * 100) / 100;
      return Object.is(r, -0) ? 0 : r;
    },

    formatArea(n) {
      const r = MathUtil.roundClean(n);
      if (Math.abs(r - Math.round(r)) < 0.01) return String(Math.round(r));
      return r.toFixed(1);
    },

    /** Exact Green's Theorem signed area contribution of segment a -> b relative to origin */
    segmentAreaContribution(ax, ay, bx, by) {
      return 0.5 * (ax * by - bx * ay);
    },

    /** Signed polygon area using Shoelace / Green's Theorem (screen coords: CW is +) */
    polygonSignedArea(pts) {
      if (!pts || pts.length < 3) return 0;
      let sum = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        sum += a.x * b.y - b.x * a.y;
      }
      return 0.5 * sum;
    },

    polygonPerimeter(pts, closed = true) {
      if (!pts || pts.length < 2) return 0;
      let total = 0;
      const count = closed ? pts.length : pts.length - 1;
      for (let i = 0; i < count; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        total += Math.hypot(b.x - a.x, b.y - a.y);
      }
      return total;
    },

    /** Distance from point p to segment ab + closest point */
    closestPointOnSegment(px, py, ax, ay, bx, by) {
      const dx = bx - ax;
      const dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1e-10) return { x: ax, y: ay, t: 0, dist: Math.hypot(px - ax, py - ay) };
      const t = MathUtil.clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
      const cx = ax + t * dx;
      const cy = ay + t * dy;
      return { x: cx, y: cy, t, dist: Math.hypot(px - cx, py - cy) };
    },

    /** Exact segment-segment intersection; returns {x,y,t,u} or null */
    segmentIntersection(ax, ay, bx, by, cx, cy, dx, dy, includeEndpoints = true) {
      const rX = bx - ax;
      const rY = by - ay;
      const sX = dx - cx;
      const sY = dy - cy;
      const denom = rX * sY - rY * sX;
      if (Math.abs(denom) < 1e-9) return null;
      const t = ((cx - ax) * sY - (cy - ay) * sX) / denom;
      const u = ((cx - ax) * rY - (cy - ay) * rX) / denom;
      const min = includeEndpoints ? -1e-6 : 1e-4;
      const max = includeEndpoints ? 1 + 1e-6 : 1 - 1e-4;
      if (t >= min && t <= max && u >= min && u <= max) {
        return { x: ax + t * rX, y: ay + t * rY, t, u };
      }
      return null;
    },

    /** Segment intersects axis-aligned rectangle [rx, ry, rx+rw, ry+rh] */
    segmentIntersectsRect(ax, ay, bx, by, rx, ry, rw, rh) {
      const x1 = rx;
      const y1 = ry;
      const x2 = rx + rw;
      const y2 = ry + rh;
      // Check if either endpoint lies inside the rectangle
      if (ax >= x1 && ax <= x2 && ay >= y1 && ay <= y2) return true;
      if (bx >= x1 && bx <= x2 && by >= y1 && by <= y2) return true;
      // Check intersection against each of the 4 edges
      if (MathUtil.segmentIntersection(ax, ay, bx, by, x1, y1, x2, y1)) return true;
      if (MathUtil.segmentIntersection(ax, ay, bx, by, x2, y1, x2, y2)) return true;
      if (MathUtil.segmentIntersection(ax, ay, bx, by, x2, y2, x1, y2)) return true;
      if (MathUtil.segmentIntersection(ax, ay, bx, by, x1, y2, x1, y1)) return true;
      return false;
    },

    /** Standard winding number test (works for self-intersecting / figure-8 loops!) */
    windingNumber(px, py, pts) {
      if (!pts || pts.length < 3) return 0;
      let wn = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if (a.y <= py) {
          if (b.y > py) {
            const cross = (b.x - a.x) * (py - a.y) - (px - a.x) * (b.y - a.y);
            if (cross > 0) wn++;
          }
        } else {
          if (b.y <= py) {
            const cross = (b.x - a.x) * (py - a.y) - (px - a.x) * (b.y - a.y);
            if (cross < 0) wn--;
          }
        }
      }
      return wn;
    },

    /** Checks if point is strictly inside polygon and clear of edges by margin */
    isStrictlyEnclosed(px, py, pts, margin = 0.04) {
      if (!pts || pts.length < 3) return false;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if (MathUtil.closestPointOnSegment(px, py, a.x, a.y, b.x, b.y).dist < margin) {
          return false;
        }
      }
      return MathUtil.windingNumber(px, py, pts) !== 0;
    },

    /**
     * Exact 2-bone Inverse Kinematics for the Polar Planimeter.
     * Returns elbow position {x, y}, clamped target, and reach status.
     */
    solveTwoBoneIK(pole, target, L1, L2, elbowSign = -1) {
      const dx = target.x - pole.x;
      const dy = target.y - pole.y;
      const rawDist = Math.hypot(dx, dy);
      const minR = Math.abs(L1 - L2) + 0.02;
      const maxR = L1 + L2 - 0.02;
      const d = MathUtil.clamp(rawDist, minR, maxR);
      const baseAngle = rawDist > 1e-6 ? Math.atan2(dy, dx) : 0;

      // Clamp target softly for visual rendering even when cursor exceeds reach
      const clampedTarget = {
        x: pole.x + Math.cos(baseAngle) * d,
        y: pole.y + Math.sin(baseAngle) * d
      };

      const cosA = MathUtil.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
      const angleA = Math.acos(cosA);
      const elbowAngle = baseAngle + elbowSign * angleA;

      return {
        elbow: {
          x: pole.x + Math.cos(elbowAngle) * L1,
          y: pole.y + Math.sin(elbowAngle) * L1
        },
        target: clampedTarget,
        inReach: rawDist >= Math.abs(L1 - L2) - Config.EPS && rawDist <= L1 + L2 + Config.EPS
      };
    },

    /**
     * Splits a closed polygon with 1+ simple self-intersections into simple signed lobes
     * so emerald (+) and coral hatched (-) winding regions render cleanly (figure-8!).
     */
    extractSignedLobes(pts) {
      if (!pts || pts.length < 3) return [];
      // Find first proper self-intersection between non-adjacent edges
      const n = pts.length;
      for (let i = 0; i < n; i++) {
        const a1 = pts[i];
        const a2 = pts[(i + 1) % n];
        for (let j = i + 2; j < n; j++) {
          if (i === 0 && j === n - 1) continue;
          const b1 = pts[j];
          const b2 = pts[(j + 1) % n];
          const hit = MathUtil.segmentIntersection(a1.x, a1.y, a2.x, a2.y, b1.x, b1.y, b2.x, b2.y, false);
          if (hit) {
            const X = { x: hit.x, y: hit.y };
            const lobe1 = [X];
            for (let k = i + 1; k <= j; k++) lobe1.push(pts[k]);
            const lobe2 = [X];
            for (let k = j + 1; k < n; k++) lobe2.push(pts[k]);
            for (let k = 0; k <= i; k++) lobe2.push(pts[k]);
            return [
              ...MathUtil.extractSignedLobes(lobe1),
              ...MathUtil.extractSignedLobes(lobe2)
            ];
          }
        }
      }
      const area = MathUtil.polygonSignedArea(pts);
      return [{ points: pts, area }];
    }
  };

  /* -------------------------------------------------------------------
     2b. CAMERA 2D — Zoom, Pan, World Coords & Screen-to-World Mapping
     ------------------------------------------------------------------- */
  class Camera2D {
    constructor(worldW, worldH) {
      this.worldW = worldW;
      this.worldH = worldH;
      this.defaultX = worldW * 0.5;
      this.defaultY = worldH * 0.5;
      this.minZoom = 0.65;
      this.maxZoom = 3.0;

      this.x = this.defaultX;
      this.y = this.defaultY;
      this.zoom = 1.0;
      this.targetX = this.defaultX;
      this.targetY = this.defaultY;
      this.targetZoom = 1.0;

      this.viewW = worldW;
      this.viewH = worldH;
      this.baseScale = 1.0;
    }

    setViewport(viewW, viewH) {
      this.viewW = Math.max(1, viewW);
      this.viewH = Math.max(1, viewH);
      this.baseScale = Math.min(this.viewW / this.worldW, this.viewH / this.worldH);
    }

    getEffectiveScale() {
      return this.baseScale * this.zoom;
    }

    getTargetScale() {
      return this.baseScale * this.targetZoom;
    }

    clampTargets() {
      this.targetZoom = MathUtil.clamp(this.targetZoom, this.minZoom, this.maxZoom);
      // Generous world pan limits so the measurement board can never be lost off-screen
      const padX = this.worldW * 0.42;
      const padY = this.worldH * 0.42;
      this.targetX = MathUtil.clamp(this.targetX, this.defaultX - padX, this.defaultX + padX);
      this.targetY = MathUtil.clamp(this.targetY, this.defaultY - padY, this.defaultY + padY);
    }

    /** Exact conversion from canvas CSS pixel coordinates -> logical world coordinates */
    screenToWorld(sx, sy, useTarget = false) {
      const s = useTarget ? this.getTargetScale() : this.getEffectiveScale();
      const cx = useTarget ? this.targetX : this.x;
      const cy = useTarget ? this.targetY : this.y;
      return {
        x: cx + (sx - this.viewW * 0.5) / s,
        y: cy + (sy - this.viewH * 0.5) / s
      };
    }

    /** Exact conversion from logical world coordinates -> canvas CSS pixel coordinates */
    worldToScreen(wx, wy, useTarget = false) {
      const s = useTarget ? this.getTargetScale() : this.getEffectiveScale();
      const cx = useTarget ? this.targetX : this.x;
      const cy = useTarget ? this.targetY : this.y;
      return {
        x: this.viewW * 0.5 + (wx - cx) * s,
        y: this.viewH * 0.5 + (wy - cy) * s
      };
    }

    /** Zoom around a fixed screen anchor point (keeps world point pinned under cursor!) */
    zoomAt(factor, sx, sy) {
      const anchorWorld = this.screenToWorld(sx, sy, true);
      this.targetZoom = MathUtil.clamp(this.targetZoom * factor, this.minZoom, this.maxZoom);
      const nextScale = this.getTargetScale();
      this.targetX = anchorWorld.x - (sx - this.viewW * 0.5) / nextScale;
      this.targetY = anchorWorld.y - (sy - this.viewH * 0.5) / nextScale;
      this.clampTargets();
    }

    /** Pan camera by a delta expressed in screen CSS pixels */
    panByScreenDelta(dsx, dsy) {
      const s = this.getTargetScale();
      this.targetX -= dsx / s;
      this.targetY -= dsy / s;
      this.clampTargets();
    }

    reset(immediate = false) {
      this.targetX = this.defaultX;
      this.targetY = this.defaultY;
      this.targetZoom = 1.0;
      if (immediate) {
        this.x = this.defaultX;
        this.y = this.defaultY;
        this.zoom = 1.0;
      }
    }

    /** Frame-rate independent smooth exponential damping */
    update(dt, instant = false) {
      if (instant) {
        this.x = this.targetX;
        this.y = this.targetY;
        this.zoom = this.targetZoom;
        return;
      }
      const k = 1 - Math.exp(-16 * dt);
      this.x = MathUtil.lerp(this.x, this.targetX, k);
      this.y = MathUtil.lerp(this.y, this.targetY, k);
      this.zoom = MathUtil.lerp(this.zoom, this.targetZoom, k);
    }

    /** Apply camera transform to Canvas 2D context (world space pixel-locked!) */
    applyTransform(ctx, shakeX = 0, shakeY = 0) {
      const s = this.getEffectiveScale();
      ctx.translate(this.viewW * 0.5 + shakeX * s, this.viewH * 0.5 + shakeY * s);
      ctx.scale(s, s);
      ctx.translate(-this.x, -this.y);
    }
  }

  /* -------------------------------------------------------------------
     2c. PLANIMETER ENGINE — Shoelace Formula, Polygon Geometry,
         Perimeter, Coordinate Scaling, Precision Units & Validation
     ------------------------------------------------------------------- */
  const PlanimeterEngine = {
    getUnit(code = 'u') {
      return Config.UNITS[code] || Config.UNITS.u;
    },

    scaleLength(gridLen, code = 'u') {
      return gridLen * this.getUnit(code).lengthScale;
    },

    scaleArea(gridArea, code = 'u') {
      return gridArea * this.getUnit(code).areaScale;
    },

    formatNumber(val, precision = 2) {
      const p = MathUtil.clamp(Math.round(precision), 0, 3);
      const clean = Math.abs(val) < 1e-9 ? 0 : val;
      return clean.toFixed(p);
    },

    formatLength(gridLen, code = 'u', precision = 2, withUnit = true) {
      const u = this.getUnit(code);
      const num = this.formatNumber(gridLen * u.lengthScale, precision);
      return withUnit ? `${num} ${u.code}` : num;
    },

    formatArea(gridArea, code = 'u', precision = 2, withUnit = true) {
      const u = this.getUnit(code);
      const num = this.formatNumber(gridArea * u.areaScale, precision);
      return withUnit ? `${num} ${u.areaUnit}` : num;
    },

    /** Exact Shoelace cross-product sums: A = 0.5 * (Σ x_i*y_{i+1} - Σ y_i*x_{i+1}) */
    computeShoelace(vertices) {
      if (!vertices || vertices.length < 3) {
        return { sumXY: 0, sumYX: 0, signedArea: 0, absArea: 0, terms: [] };
      }
      let sumXY = 0;
      let sumYX = 0;
      const terms = [];
      const n = vertices.length;
      for (let i = 0; i < n; i++) {
        const a = vertices[i];
        const b = vertices[(i + 1) % n];
        const xy = a.x * b.y;
        const yx = a.y * b.x;
        sumXY += xy;
        sumYX += yx;
        terms.push({ i, a, b, xy, yx, deltaArea: 0.5 * (xy - yx) });
      }
      const signedArea = 0.5 * (sumXY - sumYX);
      return { sumXY, sumYX, signedArea, absArea: Math.abs(signedArea), terms };
    },

    /** Exact area-weighted Shoelace centroid (safe fallback for zero-area / figure-8) */
    computeCentroid(vertices, signedArea = 0) {
      if (!vertices || vertices.length === 0) return { x: 6, y: 4 };
      const avg = () => {
        let sx = 0, sy = 0;
        for (const p of vertices) { sx += p.x; sy += p.y; }
        return { x: sx / vertices.length, y: sy / vertices.length };
      };
      if (vertices.length < 3 || Math.abs(signedArea) < 1e-4) return avg();
      let cx = 0, cy = 0;
      const n = vertices.length;
      for (let i = 0; i < n; i++) {
        const a = vertices[i];
        const b = vertices[(i + 1) % n];
        const cross = a.x * b.y - b.x * a.y;
        cx += (a.x + b.x) * cross;
        cy += (a.y + b.y) * cross;
      }
      const factor = 1 / (6 * signedArea);
      const res = { x: cx * factor, y: cy * factor };
      if (!Number.isFinite(res.x) || !Number.isFinite(res.y)) return avg();
      return res;
    },

    computeBounds(vertices) {
      if (!vertices || vertices.length === 0) {
        return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 };
      }
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const p of vertices) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
      return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
    },

    detectSelfIntersections(vertices, closed = true) {
      const hits = [];
      if (!vertices || vertices.length < 4) return hits;
      const n = vertices.length;
      const count = closed ? n : n - 1;
      for (let i = 0; i < count; i++) {
        const a1 = vertices[i];
        const a2 = vertices[(i + 1) % n];
        for (let j = i + 2; j < count; j++) {
          if (closed && i === 0 && j === n - 1) continue;
          const b1 = vertices[j];
          const b2 = vertices[(j + 1) % n];
          const hit = MathUtil.segmentIntersection(a1.x, a1.y, a2.x, a2.y, b1.x, b1.y, b2.x, b2.y, false);
          if (hit) hits.push({ x: hit.x, y: hit.y, i, j });
        }
      }
      return hits;
    },

    validateShape(vertices, closed, signedArea, intersections) {
      const n = vertices ? vertices.length : 0;
      if (n === 0) {
        return { code: 'EMPTY', label: 'NO POINTS', badgeClass: 'badge-idle', valid: false, reason: 'Click or drag pegs to begin tracing a shape.' };
      }
      if (n === 1) {
        return { code: 'POINT', label: 'INCOMPLETE', badgeClass: 'badge-idle', valid: false, reason: 'Single point placed — add at least 2 more vertices.' };
      }
      if (n === 2) {
        return { code: 'SEGMENT', label: 'INCOMPLETE', badgeClass: 'badge-idle', valid: false, reason: 'Line segment — add 1+ more vertices to enclose area.' };
      }
      if (!closed) {
        return { code: 'OPEN', label: 'OPEN PATH', badgeClass: 'badge-open', valid: false, isPreview: true, reason: 'Open polygon — click anchor 1 to seal & measure.' };
      }
      if (Math.abs(signedArea) < 1e-4) {
        return { code: 'DEGENERATE', label: 'DEGENERATE', badgeClass: 'badge-invalid', valid: false, reason: 'Zero enclosed area (collinear or self-cancelling loop).' };
      }
      if (intersections.length > 0) {
        return {
          code: 'SELF_INTERSECTING',
          label: 'FIGURE-8',
          badgeClass: 'badge-complex',
          valid: true,
          reason: `Signed complex loop (${intersections.length} crossing${intersections.length > 1 ? 's' : ''}) — opposite lobes subtract.`
        };
      }
      return {
        code: 'SIMPLE_CLOSED',
        label: 'VALID POLYGON',
        badgeClass: 'badge-valid',
        valid: true,
        reason: 'Simple closed polygon verified via Shoelace formula.'
      };
    },

    /** Full measurement snapshot for any traced shape */
    measure(vertices, closed = true, unitCode = 'u', precision = 2) {
      const u = this.getUnit(unitCode);
      const shoelace = this.computeShoelace(vertices);
      const perimGrid = MathUtil.polygonPerimeter(vertices, closed && vertices.length >= 2);
      const bounds = this.computeBounds(vertices);
      const intersections = this.detectSelfIntersections(vertices, closed);
      const validation = this.validateShape(vertices, closed, shoelace.signedArea, intersections);
      const lobes = (closed && vertices.length >= 3) ? MathUtil.extractSignedLobes(vertices) : [];
      const centroid = (intersections.length > 0 || !closed)
        ? this.computeCentroid(vertices, 0)
        : this.computeCentroid(vertices, shoelace.signedArea);

      // Isoperimetric quotient Q = 4πA / P² (1.00 = perfect circle, 0.79 = square)
      const compactness = (perimGrid > 1e-6 && shoelace.absArea > 1e-6)
        ? MathUtil.clamp((4 * Math.PI * shoelace.absArea) / (perimGrid * perimGrid), 0, 1)
        : 0;

      const windingLabel = vertices.length < 3 || Math.abs(shoelace.signedArea) < 1e-4
        ? '—'
        : intersections.length > 0
          ? 'Mixed ±'
          : (shoelace.signedArea > 0 ? 'CW (+)' : 'CCW (−)');

      return {
        verticesCount: vertices ? vertices.length : 0,
        unit: u,
        precision,
        shoelace,
        signedAreaGrid: shoelace.signedArea,
        absAreaGrid: shoelace.absArea,
        perimeterGrid: perimGrid,
        scaledSignedArea: shoelace.signedArea * u.areaScale,
        scaledAbsArea: shoelace.absArea * u.areaScale,
        scaledPerimeter: perimGrid * u.lengthScale,
        areaText: `${shoelace.signedArea < -1e-4 ? '−' : ''}${this.formatArea(shoelace.absArea, unitCode, precision)}`,
        absAreaText: this.formatArea(shoelace.absArea, unitCode, precision),
        perimText: this.formatLength(perimGrid, unitCode, precision),
        boundsText: vertices.length ? `${this.formatLength(bounds.width, unitCode, Math.min(1, precision), false)} × ${this.formatLength(bounds.height, unitCode, Math.min(1, precision), false)} ${u.code}` : '—',
        centroid,
        bounds,
        intersections,
        lobes,
        windingLabel,
        compactness,
        validation
      };
    }
  };

  /* -------------------------------------------------------------------
     3. COLLISION SYSTEM
     ------------------------------------------------------------------- */
  const CollisionSystem = {
    isPointInReach(pt, pole, L1, L2) {
      if (pt.x < 0 || pt.x > Config.GRID_COLS || pt.y < 0 || pt.y > Config.GRID_ROWS) {
        return { ok: false, reason: 'Outside board boundary' };
      }
      const d = MathUtil.dist(pt.x, pt.y, pole.x, pole.y);
      const rIn = Math.abs(L1 - L2);
      const rOut = L1 + L2;
      if (d > rOut + Config.EPS) return { ok: false, reason: 'Out of outer reach' };
      if (d < rIn - Config.EPS) return { ok: false, reason: 'Inside dead zone' };
      return { ok: true, reason: '' };
    },

    /** Checks segment validity against reach annulus, pole pin, and felt dampeners */
    validateSegment(a, b, pole, L1, L2, dampeners) {
      if (a.x === b.x && a.y === b.y) {
        return { ok: false, reason: 'Same peg' };
      }

      // 1. Both endpoints inside planimeter reach annulus
      const reachB = CollisionSystem.isPointInReach(b, pole, L1, L2);
      if (!reachB.ok) return reachB;
      const reachA = CollisionSystem.isPointInReach(a, pole, L1, L2);
      if (!reachA.ok) return reachA;

      // 2. Closest point on segment must NOT violate inner dead zone or pole pin
      const closest = MathUtil.closestPointOnSegment(pole.x, pole.y, a.x, a.y, b.x, b.y);
      if (closest.dist < Config.POLE_RADIUS) {
        return { ok: false, reason: 'Hits brass pole pin' };
      }
      const rIn = Math.abs(L1 - L2);
      if (rIn > 0.2 && closest.dist < rIn - Config.EPS) {
        return { ok: false, reason: 'Crosses inner dead zone' };
      }

      // 3. Segment vs Felt Dampener blocks (slight inward deflation so edge grazing feels crisp)
      const pad = 0.06;
      if (dampeners) {
        for (let i = 0; i < dampeners.length; i++) {
          const dm = dampeners[i];
          if (MathUtil.segmentIntersectsRect(
            a.x, a.y, b.x, b.y,
            dm.x + pad, dm.y + pad, dm.w - pad * 2, dm.h - pad * 2
          )) {
            return { ok: false, reason: 'Blocked by felt dampener', dampener: dm };
          }
        }
      }

      return { ok: true, reason: '' };
    },

    /** Checks if any edge of a path crosses or touches a Strike Bar's brass bridge */
    doesPathStrikeBar(pts, bar, closed = true) {
      if (!pts || pts.length < 2) return false;
      const count = closed ? pts.length : pts.length - 1;
      const hw = (bar.strikeW || 0.9) * 0.5;
      const hh = (bar.strikeH || 0.36) * 0.5;
      for (let i = 0; i < count; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if (MathUtil.segmentIntersectsRect(
          a.x, a.y, b.x, b.y,
          bar.x - hw, bar.y - hh, hw * 2, hh * 2
        )) {
          return true;
        }
      }
      return false;
    },

    /** Checks if a single segment strikes a bar */
    doesSegmentStrikeBar(a, b, bar) {
      const hw = (bar.strikeW || 0.9) * 0.5;
      const hh = (bar.strikeH || 0.36) * 0.5;
      return MathUtil.segmentIntersectsRect(
        a.x, a.y, b.x, b.y,
        bar.x - hw, bar.y - hh, hw * 2, hh * 2
      );
    },

    /** Evaluates all bars for the given path (open or closed) */
    evaluateBars(pts, bars, closed = true) {
      const activeSet = new Set();
      if (!bars) return activeSet;
      for (let i = 0; i < bars.length; i++) {
        const bar = bars[i];
        if (bar.type === 'strike') {
          if (CollisionSystem.doesPathStrikeBar(pts, bar, closed)) {
            activeSet.add(bar.id);
          }
        } else if (bar.type === 'chamber') {
          if (pts.length >= 3 && MathUtil.isStrictlyEnclosed(bar.x, bar.y, pts, 0.04)) {
            activeSet.add(bar.id);
          }
        }
      }
      return activeSet;
    },

    /** Nearest integer peg within snapping radius */
    findNearestPeg(gx, gy, maxSnap = 0.48) {
      const cx = Math.round(gx);
      const cy = Math.round(gy);
      if (cx < 0 || cx > Config.GRID_COLS || cy < 0 || cy > Config.GRID_ROWS) return null;
      const d = Math.hypot(gx - cx, gy - cy);
      return d <= maxSnap ? { x: cx, y: cy, dist: d } : null;
    },

    /** Hit test pole sockets */
    findHitPole(gx, gy, poles, radius = 0.48) {
      if (!poles) return -1;
      for (let i = 0; i < poles.length; i++) {
        if (Math.hypot(gx - poles[i].x, gy - poles[i].y) <= radius) {
          return i;
        }
      }
      return -1;
    },

    /** Hit test existing anchor vertices (returns index or -1) */
    findHitVertex(gx, gy, vertices, radius = 0.44) {
      if (!vertices || !vertices.length) return -1;
      let best = -1;
      let bestD = radius;
      for (let i = 0; i < vertices.length; i++) {
        const d = Math.hypot(gx - vertices[i].x, gy - vertices[i].y);
        if (d <= bestD) { bestD = d; best = i; }
      }
      return best;
    },

    /** Hit test edge midpoint insert handles (returns {edgeIndex, x, y} or null) */
    findHitMidpoint(gx, gy, vertices, closed = true, radius = 0.34) {
      if (!vertices || vertices.length < 2) return null;
      const count = closed ? vertices.length : vertices.length - 1;
      for (let i = 0; i < count; i++) {
        const a = vertices[i];
        const b = vertices[(i + 1) % vertices.length];
        if (Math.hypot(b.x - a.x, b.y - a.y) < 1.35) continue;
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        if (Math.hypot(gx - mx, gy - my) <= radius) {
          return { edgeIndex: i, x: mx, y: my };
        }
      }
      return null;
    },

    /** Hit test marimba bar (used in Freeplay direct tapping) */
    findHitBar(gx, gy, bars) {
      if (!bars) return null;
      for (let i = 0; i < bars.length; i++) {
        const b = bars[i];
        const hw = (b.w || 1.2) * 0.5;
        const hh = (b.h || 0.62) * 0.5;
        if (gx >= b.x - hw && gx <= b.x + hw && gy >= b.y - hh && gy <= b.y + hh) {
          return b;
        }
      }
      return null;
    }
  };

  /* -------------------------------------------------------------------
     4. AUDIO ENGINE — Procedural Web Audio Marimba Synthesizer
        Fundamental + 3.98x Hollow Bar Overtone + 9.92x Sparkle +
        Position-Sensitive Mallet Transient + Brass Tube Resonator Bus +
        Smooth Anti-Click Envelopes + Limiter Compressor (Zero Assets!)
     ------------------------------------------------------------------- */
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.sfxGain = null;
      this.musicGain = null;
      this.compressor = null;
      this.resonatorSend = null;
      this.resonatorFeedback = null;
      this.resonatorWet = null;
      this.muted = false;
      this.volume = 0.72;
      this.musicVolume = 0.42;
      this.sfxVolume = 0.78;
      this.noteDuration = 1.2;  // seconds (adjustable 0.4s - 2.4s)
      this.resonance = 0.48;    // 0.0 - 1.0 (overtone bloom + tube feedback)
      this.activeScale = 'pentatonic';
      this.lastTickTime = 0;
      this.lastTraceHoverTime = 0;
      this.musicTimer = null;
      this.musicStep = 0;
      this.musicNextTime = 0;
      this.musicDucked = false;
      this.lifecycleBound = false;
      this.malletNoiseBuffer = null;
    }

    bindLifecycle() {
      if (this.lifecycleBound) return;
      this.lifecycleBound = true;
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          if (this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
        } else {
          if (!this.muted && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
          }
          if (this.ctx) this.musicNextTime = this.ctx.currentTime + 0.08;
        }
      });
      window.addEventListener('pagehide', () => {
        this.stopMusic();
        if (this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      });
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();

        // Soft mastering limiter keeps dense chords & glissandos crystal-clear
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 4.5;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.16;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : this.volume;

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxVolume;

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicDucked ? this.musicVolume * 0.45 : this.musicVolume;

        // Algorithmic warm brass-tube / studio room resonance bus (zero IR files!)
        this.resonatorSend = this.ctx.createGain();
        this.resonatorSend.gain.value = 0.25 + this.resonance * 0.45;
        const delay = this.ctx.createDelay(0.4);
        delay.delayTime.value = 0.115;
        const damp = this.ctx.createBiquadFilter();
        damp.type = 'lowpass';
        damp.frequency.value = 1650;
        this.resonatorFeedback = this.ctx.createGain();
        this.resonatorFeedback.gain.value = 0.14 + this.resonance * 0.34;
        this.resonatorWet = this.ctx.createGain();
        this.resonatorWet.gain.value = 0.10 + this.resonance * 0.28;

        this.resonatorSend.connect(delay);
        delay.connect(damp);
        damp.connect(this.resonatorFeedback);
        this.resonatorFeedback.connect(delay);
        damp.connect(this.resonatorWet);
        this.resonatorWet.connect(this.compressor);

        this.compressor.connect(this.sfxGain);
        this.sfxGain.connect(this.master);
        this.musicGain.connect(this.master);
        this.master.connect(this.ctx.destination);
        // Pre-bake reusable mallet transient noise buffer to avoid per-note heap allocations
        const nbLen = Math.max(32, Math.floor(this.ctx.sampleRate * 0.04));
        this.malletNoiseBuffer = this.ctx.createBuffer(1, nbLen, this.ctx.sampleRate);
        const nbData = this.malletNoiseBuffer.getChannelData(0);
        for (let i = 0; i < nbLen; i++) {
          nbData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nbLen * 0.25));
        }
        this.bindLifecycle();
        this.startMusic();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setVolume(v) {
      this.volume = MathUtil.clamp(v, 0, 1);
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
      }
    }

    setMusicVolume(v) {
      this.musicVolume = MathUtil.clamp(v, 0, 1);
      if (this.musicGain && this.ctx) {
        const eff = this.musicDucked ? this.musicVolume * 0.45 : this.musicVolume;
        this.musicGain.gain.setTargetAtTime(eff, this.ctx.currentTime, 0.04);
      }
    }

    setSfxVolume(v) {
      this.sfxVolume = MathUtil.clamp(v, 0, 1);
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.02);
      }
    }

    setMusicDucked(ducked) {
      this.musicDucked = !!ducked;
      this.setMusicVolume(this.musicVolume);
    }

    dispose() {
      this.stopMusic();
      if (this.ctx && this.ctx.state !== 'closed') {
        this.ctx.close().catch(() => {});
      }
      this.ctx = null;
      this.malletNoiseBuffer = null;
    }

    /** Original procedural ambient laboratory music using Web Audio oscillators */
    startMusic() {
      if (this.musicTimer || !this.ctx || !this.musicGain) return;
      this.musicNextTime = this.ctx.currentTime + 0.12;
      const stepDur = 0.56;
      const arpNotes = ['C4', 'E4', 'G4', 'A4', 'C5', 'G4', 'E4', 'D4',
                        'F4', 'A4', 'C5', 'G4', 'E4', 'D4', 'C4', 'G4'];
      const bassRoots = [130.81, 174.61, 164.81, 196.00]; // C3, F3, E3, G3
      this.musicTimer = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running' || this.muted || this.musicVolume <= 0.01 || document.hidden) {
          if (this.ctx) this.musicNextTime = this.ctx.currentTime + 0.1;
          return;
        }
        const horizon = this.ctx.currentTime + 0.65;
        while (this.musicNextTime < horizon) {
          const t = this.musicNextTime;
          const step = this.musicStep++;
          // Gentle warm pad pulse every 8 steps
          if (step % 8 === 0) {
            const root = bassRoots[Math.floor(step / 8) % bassRoots.length];
            const padOsc = this.ctx.createOscillator();
            const padFilt = this.ctx.createBiquadFilter();
            const padGain = this.ctx.createGain();
            padOsc.type = 'triangle';
            padOsc.frequency.setValueAtTime(root, t);
            padFilt.type = 'lowpass';
            padFilt.frequency.setValueAtTime(420, t);
            padGain.gain.setValueAtTime(0.0001, t);
            padGain.gain.linearRampToValueAtTime(0.11, t + 0.45);
            padGain.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 7.6);
            padOsc.connect(padFilt);
            padFilt.connect(padGain);
            padGain.connect(this.musicGain);
            padOsc.start(t);
            padOsc.stop(t + stepDur * 7.8);
          }
          // Soft sparse marimba-like harmonic pluck on selected beats
          if (step % 2 === 0 || step % 7 === 0) {
            const note = arpNotes[step % arpNotes.length];
            const f = Config.NOTES[note] || 392;
            const o = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(f, t);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.075, t + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
            o.connect(g);
            g.connect(this.musicGain);
            o.start(t);
            o.stop(t + 1.0);
          }
          this.musicNextTime += stepDur;
        }
      }, 240);
    }

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    setDuration(sec) {
      this.noteDuration = MathUtil.clamp(sec, 0.4, 2.4);
    }

    setResonance(r) {
      this.resonance = MathUtil.clamp(r, 0, 1);
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (this.resonatorSend) this.resonatorSend.gain.setTargetAtTime(0.25 + this.resonance * 0.45, now, 0.03);
      if (this.resonatorFeedback) this.resonatorFeedback.gain.setTargetAtTime(0.14 + this.resonance * 0.34, now, 0.03);
      if (this.resonatorWet) this.resonatorWet.gain.setTargetAtTime(0.10 + this.resonance * 0.28, now, 0.03);
    }

    setScale(scaleName) {
      if (Config.SCALES[scaleName]) this.activeScale = scaleName;
    }

    getScaleNotes(scaleName = this.activeScale) {
      return Config.SCALES[scaleName] || Config.SCALES.pentatonic;
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
      }
    }

    /**
     * Synthesizes a distinct acoustic rosewood marimba voice for any key.
     * Returns { startTime, duration } so visual bar animations match the sound envelope!
     */
    playNote(noteName, volume = 0.55, delay = 0, opts = {}) {
      const freq = Config.NOTES[noteName] || 440;
      // Natural acoustic register weighting: bass bars ring longer than treble bars
      const pitchNorm = MathUtil.clamp((freq - 261.63) / (783.99 - 261.63), 0, 1);
      const durBase = opts.duration || this.noteDuration;
      const effectiveDur = MathUtil.clamp(durBase * (1.22 - pitchNorm * 0.42), 0.28, 3.0);

      if (this.muted) return { startTime: 0, duration: effectiveDur };
      this.unlock();
      if (!this.ctx || !this.compressor) return { startTime: 0, duration: effectiveDur };

      const hitRatio = typeof opts.hitRatio === 'number' ? opts.hitRatio : 0.5;
      const edgeFactor = Math.abs(hitRatio - 0.5) * 2; // 0 = warm center, 1 = crisp nodal edge
      const res = this.resonance;
      const t = this.ctx.currentTime + delay;
      const attack = 0.005 + (1 - pitchNorm) * 0.004;

      // Per-voice output bus feeding dry + brass tube resonator send
      const voiceGain = this.ctx.createGain();
      voiceGain.gain.setValueAtTime(1.0, t);
      voiceGain.connect(this.compressor);
      if (this.resonatorSend && res > 0.02) {
        voiceGain.connect(this.resonatorSend);
      }

      // 1. Warm fundamental resonator sine body with subtle organic marimba micro-variation
      const detuneCents = (Math.random() - 0.5) * 6;
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t);
      osc1.detune.setValueAtTime(detuneCents, t);
      gain1.gain.setValueAtTime(0.0001, t);
      gain1.gain.linearRampToValueAtTime(volume * (0.64 + res * 0.14), t + attack);
      gain1.gain.exponentialRampToValueAtTime(0.0001, t + effectiveDur);
      osc1.connect(gain1);
      gain1.connect(voiceGain);
      osc1.start(t);
      osc1.stop(t + effectiveDur + 0.04);

      // 2. Signature rosewood 4th harmonic overtone (~3.98x fundamental)
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 3.98, t);
      const ov1Dur = Math.max(0.09, effectiveDur * (0.16 + res * 0.12 + edgeFactor * 0.08));
      gain2.gain.setValueAtTime(0.0001, t);
      gain2.gain.linearRampToValueAtTime(volume * (0.12 + edgeFactor * 0.10 + res * 0.07), t + 0.003);
      gain2.gain.exponentialRampToValueAtTime(0.0001, t + ov1Dur);
      osc2.connect(gain2);
      gain2.connect(voiceGain);
      osc2.start(t);
      osc2.stop(t + ov1Dur + 0.03);

      // 3. Subtle 10th harmonic wooden brilliance (adds crisp treble character)
      const osc3 = this.ctx.createOscillator();
      const gain3 = this.ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 9.92, t);
      const ov2Dur = Math.max(0.04, effectiveDur * 0.06);
      gain3.gain.setValueAtTime(0.0001, t);
      gain3.gain.linearRampToValueAtTime(volume * (0.025 + pitchNorm * 0.03 + edgeFactor * 0.04), t + 0.002);
      gain3.gain.exponentialRampToValueAtTime(0.0001, t + ov2Dur);
      osc3.connect(gain3);
      gain3.connect(voiceGain);
      osc3.start(t);
      osc3.stop(t + ov2Dur + 0.02);

      // 4. Bandpass-filtered felt mallet attack noise burst (uses cached noise buffer)
      if (this.malletNoiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.malletNoiseBuffer;
        noise.playbackRate.setValueAtTime(0.85 + pitchNorm * 0.35, t);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(Math.min(3400, freq * (2.6 + edgeFactor * 1.6)), t);
        filter.Q.setValueAtTime(2.4 + edgeFactor * 1.2, t);
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(volume * (0.18 + edgeFactor * 0.14), t);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(voiceGain);
        noise.start(t);
      }

      return { startTime: t, duration: effectiveDur };
    }

    /** Crisp UI button click / glass tap feedback */
    playButton(kind = 'tap') {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx || !this.compressor) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const baseF = kind === 'primary' ? 587.33 : (kind === 'back' ? 392.0 : 523.25);
      osc.frequency.setValueAtTime(baseF, t);
      osc.frequency.exponentialRampToValueAtTime(baseF * 1.18, t + 0.032);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.055);
    }

    /** Subtle throttled wood tick while tracing across valid grid pegs */
    playTraceHover(ok = true) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx || !this.compressor) return;
      const now = this.ctx.currentTime;
      if (now - this.lastTraceHoverTime < 0.085) return;
      this.lastTraceHoverTime = now;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(ok ? 680 : 240, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.028, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    /** Crisp wooden peg placement knock */
    playPeg(index = 0) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx || !this.compressor) return;
      const scale = this.getScaleNotes().map(n => Config.NOTES[n] || 392);
      const f = scale[index % scale.length];
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f * 1.5, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.85, t + 0.055);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.1);
    }

    /** Subtle brass measuring-wheel click tick */
    playWheelTick(positive = true) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx || !this.compressor) return;
      const now = this.ctx.currentTime;
      if (now - this.lastTickTime < 0.065) return;
      this.lastTickTime = now;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(positive ? 980 : 620, now);
      osc.frequency.exponentialRampToValueAtTime(positive ? 1240 : 480, now + 0.025);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.045, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    /** Soft muted felt dampener thud */
    playMuteThud() {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx || !this.compressor) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(62, t + 0.12);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.18);
    }

    /** Brass pole switch clack */
    playPoleClack() {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx || !this.compressor) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(900, t);
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.05);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      osc.connect(f);
      f.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.09);
    }

    /** Warm chord arpeggio on loop win */
    playVictoryChord(notes) {
      if (this.muted) return;
      const unique = notes && notes.length ? [...new Set(notes)] : ['C4', 'E4', 'G4', 'C5'];
      unique.sort((a, b) => (Config.NOTES[a] || 0) - (Config.NOTES[b] || 0));
      unique.forEach((n, idx) => this.playNote(n, 0.52, idx * 0.095));
      // Shimmering fifth / octave cap
      this.playNote('C5', 0.32, unique.length * 0.095 + 0.06);
    }

    /** Soft mismatched loop close cadence */
    playIncompleteClose() {
      if (this.muted) return;
      this.playNote('E4', 0.25, 0);
      this.playNote('D4', 0.22, 0.09);
    }

    /** Crisp musical confirmation cue for valid key-based command actions */
    playCommandSuccess(note = 'C5') {
      if (this.muted) return;
      this.playNote(note, 0.44, 0, { hitRatio: 0.5 });
      const fifthMap = {
        C4: 'G4', D4: 'A4', E4: 'B4', F4: 'C5', G4: 'D5', A4: 'E5', B4: 'F#5',
        C5: 'G5', D5: 'G5', E5: 'B4', F5: 'C5', G5: 'D5'
      };
      this.playNote(fifthMap[note] || 'G5', 0.24, 0.055, { hitRatio: 0.5 });
    }

    /** Distinct dissonant muted cue for invalid selection or blocked command */
    playCommandError() {
      if (this.muted) return;
      this.playNote('C4', 0.34, 0, { duration: 0.28, hitRatio: 0.2 });
      this.playNote('F#4', 0.28, 0.03, { duration: 0.26, hitRatio: 0.2 });
      this.playMuteThud();
    }

    /** Ascending harmonic fanfare for completed measurement operations */
    playMeasurementComplete(notes, exact = true) {
      if (this.muted) return;
      if (exact) {
        const chord = (notes && notes.length) ? [...new Set(notes)] : ['C4', 'E4', 'G4', 'C5'];
        chord.sort((a, b) => (Config.NOTES[a] || 0) - (Config.NOTES[b] || 0));
        chord.forEach((n, i) => this.playNote(n, 0.5, i * 0.075, { hitRatio: 0.5 }));
        this.playNote('G5', 0.28, chord.length * 0.075 + 0.05, { hitRatio: 0.5 });
      } else {
        this.playNote('C4', 0.38, 0);
        this.playNote('E4', 0.36, 0.07);
        this.playNote('G4', 0.34, 0.14);
      }
    }
  }

  /* -------------------------------------------------------------------
     4b. MARIMBA INSTRUMENT — 20-Key 2-Row Concert Rosewood Keyboard
         Independent Hit-Testing, Spring Press Dip, Damped Vibration,
         Color Highlights, Resonators & Planimeter Integration Hooks
     ------------------------------------------------------------------- */
  class MarimbaInstrument {
    constructor(audio, fx) {
      this.audio = audio;
      this.fx = fx;

      const naturals = [
        { note: 'C4', kbd: 'A' }, { note: 'D4', kbd: 'S' }, { note: 'E4', kbd: 'D' },
        { note: 'F4', kbd: 'F' }, { note: 'G4', kbd: 'G' }, { note: 'A4', kbd: 'H' },
        { note: 'B4', kbd: 'J' }, { note: 'C5', kbd: 'K' }, { note: 'D5', kbd: 'L' },
        { note: 'E5', kbd: ';' }, { note: 'F5', kbd: "'" }, { note: 'G5', kbd: '' }
      ];
      const sharps = [
        { note: 'C#4', between: 0, kbd: 'W' },
        { note: 'D#4', between: 1, kbd: 'E' },
        { note: 'F#4', between: 3, kbd: 'T' },
        { note: 'G#4', between: 4, kbd: 'Y' },
        { note: 'A#4', between: 5, kbd: 'U' },
        { note: 'C#5', between: 7, kbd: 'O' },
        { note: 'D#5', between: 8, kbd: 'P' },
        { note: 'F#5', between: 10, kbd: '' }
      ];

      this.naturalCount = naturals.length;
      this.keys = [];
      this.keysByNote = new Map();
      this.kbdMap = new Map();

      naturals.forEach((item, idx) => {
        const key = this.makeKey(item.note, false, idx, item.kbd, idx / (naturals.length - 1));
        this.keys.push(key);
        this.keysByNote.set(key.note, key);
        if (item.kbd) this.kbdMap.set(item.kbd.toLowerCase(), key.note);
      });

      sharps.forEach(item => {
        const pos = item.between + 0.5;
        const key = this.makeKey(item.note, true, pos, item.kbd, item.between / (naturals.length - 1));
        this.keys.push(key);
        this.keysByNote.set(key.note, key);
        if (item.kbd) this.kbdMap.set(item.kbd.toLowerCase(), key.note);
      });

      this.selectedNote = 'A4';
      this.hoveredNote = null;
      this.targetMode = false;
      this.commandMode = true;
      this.targetNotes = new Set();
      this.litNotes = new Set();
      this.listeners = [];
      this.seqTimers = [];
      this.noteParticles = [];

      this.studioBounds = { x: 88, y: 118, w: 1024, h: 486 };
      this.miniBounds = { x: 14, y: 10, w: 952, h: 150 };
      this.studioKeyRects = new Map();
      this.miniKeyRects = new Map();
      this.computeLayout(this.studioBounds, this.studioKeyRects, false);
      this.computeLayout(this.miniBounds, this.miniKeyRects, true);
    }

    makeKey(note, isSharp, slot, kbd, pitchT) {
      const freq = Config.NOTES[note] || 440;
      const wavelengthCm = 34300 / freq;
      return {
        note, freq, wavelengthCm, isSharp, slot, kbd, pitchT,
        press: 0, pressVel: 0, vibAmp: 0, vibPhase: 0,
        glow: 0, hitAlpha: 0, hitRatio: 0.5, envDuration: 1.2,
        fbType: null, fbAlpha: 0
      };
    }

    computeLayout(bounds, outMap, compact = false) {
      outMap.clear();
      const padX = compact ? 10 : 28;
      const usableW = bounds.w - padX * 2;
      const slotW = usableW / this.naturalCount;
      const natGap = compact ? 4 : 8;
      const natW = slotW - natGap;
      const sharpW = natW * (compact ? 0.72 : 0.74);

      const bottomBase = bounds.y + bounds.h - (compact ? 10 : 34);
      const maxNatH = bounds.h * (compact ? 0.58 : 0.62);
      const minNatH = bounds.h * (compact ? 0.36 : 0.38);

      const sharpBottomBase = bounds.y + bounds.h * (compact ? 0.52 : 0.44);
      const maxSharpH = bounds.h * (compact ? 0.42 : 0.37);
      const minSharpH = bounds.h * (compact ? 0.31 : 0.25);

      for (const k of this.keys) {
        if (!k.isSharp) {
          const h = MathUtil.lerp(maxNatH, minNatH, k.pitchT);
          const x = bounds.x + padX + k.slot * slotW + natGap * 0.5;
          const y = compact ? bounds.y + bounds.h - h - 8 : bottomBase - h * 0.88 - k.pitchT * 10;
          outMap.set(k.note, { x, y, w: natW, h });
        } else {
          const h = MathUtil.lerp(maxSharpH, minSharpH, k.pitchT);
          const centerX = bounds.x + padX + (k.slot + 0.5) * slotW;
          const x = centerX - sharpW * 0.5;
          const y = compact ? bounds.y + 6 : sharpBottomBase - h * 0.82 - k.pitchT * 6;
          outMap.set(k.note, { x, y, w: sharpW, h });
        }
      }
    }

    onNoteStrike(cb) { this.listeners.push(cb); }
    getKey(note) { return this.keysByNote.get(note) || null; }
    getSelectedKey() { return this.keysByNote.get(this.selectedNote) || this.keys[0]; }
    selectKey(note) { if (this.keysByNote.has(note)) this.selectedNote = note; }
    setTargetNotes(notes) { this.targetNotes = new Set(notes || []); }
    clearTargets() { this.targetNotes.clear(); }
    setLitNotes(notes) { this.litNotes = new Set(notes || []); }

    toggleTargetNote(note) {
      if (!this.keysByNote.has(note)) return;
      if (this.targetNotes.has(note)) this.targetNotes.delete(note);
      else this.targetNotes.add(note);
    }

    /** Independent hit-test: raised accidental keys checked FIRST (with optional touch pad) */
    hitTest(x, y, compact = false, pad = 0) {
      const map = compact ? this.miniKeyRects : this.studioKeyRects;
      for (const isSharp of [true, false]) {
        for (const k of this.keys) {
          if (k.isSharp !== isSharp) continue;
          const r = map.get(k.note);
          if (r && x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad) {
            return { key: k, rect: r, hitRatio: MathUtil.clamp((y - r.y) / r.h, 0.08, 0.92) };
          }
        }
      }
      return null;
    }

    /** Strike a key physically: sweet-spot velocity, envelope-synced shimmer & audio */
    strikeNote(note, velocity = 0.8, source = 'user', hitRatio = 0.5) {
      const k = this.keysByNote.get(note);
      if (!k) return;

      const sweetSpot = 1 - Math.abs(hitRatio - 0.5) * 1.15;
      const effVel = MathUtil.clamp(velocity * (0.68 + sweetSpot * 0.42), 0.22, 1.0);

      let envDur = this.audio.noteDuration || 1.2;
      if (source === 'user') {
        this.selectedNote = note;
        const env = this.audio.playNote(note, 0.58 * effVel, 0, { hitRatio });
        if (env && env.duration) envDur = env.duration;
      }

      k.envDuration = envDur;
      k.pressVel += 12 * effVel;
      k.press = Math.min(1.0, k.press + 0.36 * effVel);
      k.vibAmp = Math.min(1.45, Math.max(k.vibAmp, effVel * 1.15));
      k.glow = Math.min(1.4, Math.max(k.glow, effVel * 1.1));
      k.hitAlpha = 1.0;
      k.hitRatio = hitRatio;

      this.fx.waveEnergy = Math.min(1.8, this.fx.waveEnergy + 0.55 * effVel);

      const symbols = ['♪', '♫', '♩', '♬'];
      this.noteParticles.push({
        slot: k.slot,
        isSharp: k.isSharp,
        sym: symbols[(k.slot + (source === 'planimeter' ? 1 : 0)) % symbols.length],
        color: source === 'planimeter' ? '#72ffd0' : '#ffe8a3',
        age: 0,
        maxLife: 1.05,
        dx: (hitRatio - 0.5) * 14,
        swayPhase: Math.random() * Math.PI * 2
      });
      if (this.noteParticles.length > 36) this.noteParticles.shift();

      for (const cb of this.listeners) {
        cb({ note, freq: k.freq, velocity: effVel, duration: envDur, source, key: k });
      }
    }

    /** Triggers colored visual feedback ring on a specific key ('ok' | 'err' | 'done') */
    flashKeyFeedback(note, type = 'ok') {
      const k = this.keysByNote.get(note);
      if (!k) return;
      k.fbType = type;
      k.fbAlpha = 1.0;
      k.pressVel += type === 'err' ? 5 : 9;
      k.vibAmp = Math.max(k.vibAmp, type === 'err' ? 1.35 : 0.9);
      k.glow = Math.max(k.glow, type === 'done' ? 1.35 : 0.95);
    }

    playSequence(notes, spacingMs = 105) {
      this.cancelSequences();
      notes.forEach((n, idx) => {
        const t = setTimeout(() => this.strikeNote(n, 0.84, 'user', 0.5), idx * spacingMs);
        this.seqTimers.push(t);
      });
    }

    playChord(notes = null) {
      const list = (notes && notes.length) ? notes :
        (this.targetNotes.size > 0 ? [...this.targetNotes] : ['C4', 'E4', 'G4', 'B4', 'C5']);
      list.sort((a, b) => (Config.NOTES[a] || 0) - (Config.NOTES[b] || 0));
      this.playSequence(list, 80);
    }

    playScaleRun(scaleName = null) {
      const scale = this.audio.getScaleNotes(scaleName || this.audio.activeScale);
      this.playSequence([...scale], 92);
    }

    cancelSequences() {
      while (this.seqTimers.length) clearTimeout(this.seqTimers.pop());
    }

    update(dt) {
      for (const k of this.keys) {
        const force = -k.press * 170 - k.pressVel * 14.5;
        k.pressVel += force * dt;
        k.press = MathUtil.clamp(k.press + k.pressVel * dt, -0.25, 1.15);
        if (Math.abs(k.press) < 0.002 && Math.abs(k.pressVel) < 0.01) {
          k.press = 0; k.pressVel = 0;
        }
        const vibFreq = 36 + k.pitchT * 26;
        k.vibPhase += dt * vibFreq;
        // Synchronize visual vibration & glow decay to the synthesized note envelope duration!
        const decayBase = Math.exp(-3.6 / Math.max(0.28, k.envDuration || 1.2));
        k.vibAmp *= Math.pow(decayBase, dt);
        if (k.vibAmp < 0.005) k.vibAmp = 0;
        k.glow *= Math.pow(Math.sqrt(decayBase), dt);
        if (k.glow < 0.005) k.glow = 0;
        k.hitAlpha = Math.max(0, k.hitAlpha - dt * 2.4);
        k.fbAlpha = Math.max(0, k.fbAlpha - dt * 1.65);
        if (k.fbAlpha <= 0.01) k.fbType = null;
      }
      for (let i = this.noteParticles.length - 1; i >= 0; i--) {
        this.noteParticles[i].age += dt;
        if (this.noteParticles[i].age >= this.noteParticles[i].maxLife) {
          this.noteParticles.splice(i, 1);
        }
      }
    }

    render(ctx, time, opts = {}) {
      const compact = !!opts.compact;
      const bounds = compact ? this.miniBounds : this.studioBounds;
      const map = compact ? this.miniKeyRects : this.studioKeyRects;
      const showKbdHints = !compact && opts.showKbd !== false;

      ctx.save();
      const railGrad = ctx.createLinearGradient(bounds.x, bounds.y, bounds.x, bounds.y + bounds.h);
      railGrad.addColorStop(0, compact ? '#0b182e' : '#0f203b');
      railGrad.addColorStop(1, compact ? '#050c19' : '#060f1e');
      ctx.fillStyle = railGrad;
      this.roundRect(ctx, bounds.x, bounds.y, bounds.w, bounds.h, compact ? 10 : 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(228, 185, 92, 0.42)';
      ctx.lineWidth = compact ? 1.2 : 2;
      ctx.stroke();

      if (!compact) {
        for (const k of this.keys) {
          if (k.isSharp) continue;
          const r = map.get(k.note);
          const tubeH = MathUtil.lerp(132, 34, k.pitchT);
          const tubeX = r.x + r.w * 0.24;
          const tubeW = r.w * 0.52;
          const tubeY = r.y + r.h * 0.78;
          const tg = ctx.createLinearGradient(tubeX, 0, tubeX + tubeW, 0);
          tg.addColorStop(0, '#5d4217');
          tg.addColorStop(0.35, '#e2b75b');
          tg.addColorStop(0.7, '#b4822e');
          tg.addColorStop(1, '#4b3311');
          ctx.fillStyle = tg;
          ctx.globalAlpha = 0.72 + k.glow * 0.28;
          this.roundRect(ctx, tubeX, tubeY, tubeW, tubeH, tubeW * 0.42);
          ctx.fill();
          ctx.globalAlpha = 1;
          if (k.glow > 0.04) {
            ctx.fillStyle = `rgba(255, 224, 132, ${k.glow * 0.42})`;
            ctx.beginPath();
            ctx.ellipse(r.x + r.w * 0.5, tubeY + tubeH - 3, tubeW * 0.44, 5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      const railY1 = bounds.y + bounds.h * (compact ? 0.64 : 0.34);
      const railY2 = bounds.y + bounds.h * (compact ? 0.84 : 0.72);
      ctx.strokeStyle = 'rgba(228, 185, 92, 0.24)';
      ctx.lineWidth = compact ? 1.5 : 3;
      ctx.beginPath();
      ctx.moveTo(bounds.x + 14, railY1); ctx.lineTo(bounds.x + bounds.w - 14, railY1);
      ctx.moveTo(bounds.x + 14, railY2); ctx.lineTo(bounds.x + bounds.w - 14, railY2);
      ctx.stroke();
      ctx.restore();

      for (const isSharp of [false, true]) {
        for (const k of this.keys) {
          if (k.isSharp !== isSharp) continue;
          const r = map.get(k.note);
          if (r) this.drawSingleBar(ctx, k, r, time, compact, showKbdHints);
        }
      }

      if (!compact) {
        ctx.save();
        ctx.fillStyle = 'rgba(242, 207, 120, 0.72)';
        ctx.font = '700 10.5px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('CONCERT ROSEWOOD MARIMBA  ·  C4 – G5  (20-BAR CHROMATIC MANUAL)', bounds.x + bounds.w * 0.5, bounds.y - 16);
        ctx.restore();
      }

      // Floating musical note particles rising from struck marimba keys
      if (this.noteParticles.length) {
        const refRect = map.get('C4');
        const slotW = refRect ? refRect.w : bounds.w / 12;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const np of this.noteParticles) {
          const t = np.age / np.maxLife;
          const alpha = Math.max(0, 1 - t * t);
          const x = bounds.x + (np.isSharp ? (np.slot + 1) : (np.slot + 0.5)) * slotW + np.dx + Math.sin(np.age * 5 + np.swayPhase) * 6;
          const baseY = bounds.y + bounds.h * (np.isSharp ? 0.25 : 0.45);
          const y = baseY - np.age * (compact ? 38 : 68);
          ctx.globalAlpha = alpha;
          ctx.font = `700 ${compact ? 14 : 20}px Georgia, serif`;
          ctx.shadowColor = np.color;
          ctx.shadowBlur = 10;
          ctx.fillStyle = np.color;
          ctx.fillText(np.sym, x, y);
        }
        ctx.restore();
      }
    }

    drawSingleBar(ctx, k, r, time, compact, showKbdHints) {
      const dip = k.press * (compact ? 4.5 : 9);
      const vibX = Math.sin(k.vibPhase) * k.vibAmp * (compact ? 1.4 : 2.8);
      const x = r.x + vibX;
      const y = r.y + dip;
      const w = r.w;
      const h = r.h;

      const isHover = this.hoveredNote === k.note;
      const isSelected = !compact && this.selectedNote === k.note;
      const isTarget = this.targetNotes.has(k.note);
      const isLit = this.litNotes.has(k.note);

      ctx.save();
      ctx.shadowColor = k.isSharp ? 'rgba(0, 3, 10, 0.78)' : 'rgba(0, 4, 14, 0.58)';
      ctx.shadowBlur = k.isSharp ? (compact ? 8 : 20) : (compact ? 5 : 12);
      ctx.shadowOffsetY = Math.max(1, (k.isSharp ? (compact ? 4 : 9) : (compact ? 2 : 5)) - dip * 0.55);

      if (k.glow > 0.05 || isLit) {
        ctx.shadowColor = isLit ? 'rgba(72, 213, 163, 0.85)' : 'rgba(255, 214, 108, 0.85)';
        ctx.shadowBlur = (compact ? 12 : 24) + k.glow * 16;
      }

      const base = Config.NOTE_COLORS[k.note] || '#8b3722';
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      if (isLit) {
        grad.addColorStop(0, '#c87f3d'); grad.addColorStop(0.55, '#9d532a'); grad.addColorStop(1, '#632c14');
      } else if (k.glow > 0.15) {
        grad.addColorStop(0, '#d67d46'); grad.addColorStop(0.5, base); grad.addColorStop(1, '#4c1e12');
      } else if (k.isSharp) {
        grad.addColorStop(0, '#6c2c24'); grad.addColorStop(0.55, base); grad.addColorStop(1, '#2a0f0e');
      } else {
        grad.addColorStop(0, '#b55633'); grad.addColorStop(0.5, base); grad.addColorStop(1, '#4c1d13');
      }
      ctx.fillStyle = grad;
      this.roundRect(ctx, x, y, w, h, compact ? 5 : 9);
      ctx.fill();
      ctx.restore();

      ctx.save();
      this.roundRect(ctx, x, y, w, h, compact ? 5 : 9);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 224, 180, 0.11)';
      ctx.lineWidth = 1;
      const lines = compact ? 2 : 4;
      for (let i = 1; i <= lines; i++) {
        const lx = x + (w * i) / (lines + 1);
        ctx.beginPath();
        ctx.moveTo(lx, y);
        ctx.quadraticCurveTo(lx + (i % 2 ? 2.5 : -2.5), y + h * 0.5, lx, y + h);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 236, 198, 0.14)';
      ctx.fillRect(x, y, w, compact ? 3 : 6);
      if (k.hitAlpha > 0.02) {
        const hy = y + h * k.hitRatio;
        const hr = (1 - k.hitAlpha) * Math.max(w * 0.72, 24) + 6;
        ctx.fillStyle = `rgba(255, 236, 168, ${k.hitAlpha * 0.48})`;
        ctx.beginPath();
        ctx.arc(x + w * 0.5, hy, hr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      let stroke = k.isSharp ? 'rgba(228, 185, 92, 0.38)' : 'rgba(228, 185, 92, 0.5)';
      let lw = compact ? 1.2 : 1.7;
      if (k.fbAlpha > 0.05) {
        if (k.fbType === 'err') { stroke = '#ff8b78'; lw = compact ? 2.8 : 3.4; }
        else if (k.fbType === 'done') { stroke = '#ffe89a'; lw = compact ? 2.8 : 3.4; }
        else { stroke = '#72ffd0'; lw = compact ? 2.6 : 3.2; }
      } else if (isLit) { stroke = '#88ffd2'; lw = compact ? 2.2 : 3; }
      else if (isSelected) { stroke = '#4fd1c5'; lw = 2.8; }
      else if (isHover) { stroke = '#ffe8a8'; lw = compact ? 2 : 2.6; }
      else if (isTarget) {
        const p = 0.5 + Math.sin(time * 4 + k.slot) * 0.5;
        stroke = `rgba(255, 224, 128, ${0.65 + p * 0.35})`;
        lw = compact ? 2 : 2.5;
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      this.roundRect(ctx, x, y, w, h, compact ? 5 : 9);
      ctx.stroke();

      // Subtle tinted overlay flash for key-command feedback ('ok' emerald / 'err' coral / 'done' gold)
      if (k.fbAlpha > 0.04) {
        ctx.fillStyle = k.fbType === 'err'
          ? `rgba(229, 86, 68, ${k.fbAlpha * 0.42})`
          : k.fbType === 'done'
            ? `rgba(255, 220, 118, ${k.fbAlpha * 0.38})`
            : `rgba(72, 213, 163, ${k.fbAlpha * 0.34})`;
        this.roundRect(ctx, x, y, w, h, compact ? 5 : 9);
        ctx.fill();
      }

      const pinR = compact ? 1.8 : 3.2;
      for (const frac of [0.224, 0.776]) {
        const py = y + h * frac;
        ctx.fillStyle = '#e8c166';
        ctx.beginPath();
        ctx.arc(x + w * 0.5, py, pinR, 0, Math.PI * 2);
        ctx.fill();
        if (!compact) {
          ctx.strokeStyle = '#3f270c';
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      }

      ctx.fillStyle = (isLit || k.glow > 0.25) ? '#fff9e6' : 'rgba(255, 240, 210, 0.9)';
      ctx.font = compact
        ? `700 ${k.isSharp ? 8.5 : 10}px ui-monospace, Consolas, monospace`
        : `700 ${k.isSharp ? 11.5 : 14}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const cmd = (compact && this.commandMode) ? Config.KEY_COMMANDS[k.note] : null;
      ctx.fillText(k.note, x + w * 0.5, y + h * (cmd ? 0.38 : 0.54));

      // Crisp command badge inside each key when Musical Command Mode is active!
      if (cmd) {
        ctx.fillStyle = k.isSharp ? 'rgba(116, 238, 228, 0.95)' : 'rgba(255, 230, 148, 0.96)';
        ctx.font = `700 ${k.isSharp ? 9 : 8.5}px ui-monospace, Consolas, monospace`;
        ctx.fillText(cmd.badge, x + w * 0.5, y + h * (k.isSharp ? 0.72 : 0.76));
      }

      if (showKbdHints && k.kbd) {
        ctx.fillStyle = 'rgba(228, 185, 92, 0.62)';
        ctx.font = '600 10px ui-monospace, Consolas, monospace';
        ctx.fillText(k.kbd, x + w * 0.5, y + h * 0.88);
      }

      if (isTarget) {
        const p = 0.5 + Math.sin(time * 4.5 + k.slot) * 0.5;
        ctx.fillStyle = isLit ? '#68f5be' : `rgba(255, 224, 128, ${0.7 + p * 0.3})`;
        ctx.beginPath();
        ctx.arc(x + w * 0.5, y + (compact ? 6 : 11), compact ? 2.8 : 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  }

  /* -------------------------------------------------------------------
     5. LEVEL LIBRARY — 10 Handcrafted Verified Levels + Freeplay
     ------------------------------------------------------------------- */
  const LevelLibrary = Object.freeze([
    {
      id: 1,
      title: 'First Resonance',
      shapeType: 'SQUARE',
      tolerance: 0.75,
      missionText: 'Trace a closed square around C4 to obtain its target area.',
      targetArea: 9,
      parPerimeter: 12,
      L1: 8.0,
      L2: 8.0,
      poles: [{ id: 'A', x: -0.9, y: 4.0 }],
      defaultPole: 0,
      bars: [
        { id: 'b1', note: 'C4', type: 'chamber', x: 5.5, y: 3.5, w: 1.5, h: 0.72 }
      ],
      dampeners: [],
      hint: 'Click four corners to trace a 3×3 loop around C4 (Area 9 u²) and return to the start peg.'
    },
    {
      id: 2,
      title: 'Harmonic Gauntlet',
      shapeType: '3-PHASE GAUNTLET',
      tolerance: 0.5,
      maxAttempts: 10,
      timeLimitSec: 360,
      missionText: 'Phase 1/3: Cut a beveled trapezoid past the dampener to enclose E4 & strike A4.',
      targetArea: 10,
      parPerimeter: 16,
      L1: 6.0,
      L2: 6.0,
      poles: [{ id: 'A', x: 6.0, y: 8.95 }],
      defaultPole: 0,
      bars: [
        { id: 'p1_e4', note: 'E4', type: 'chamber', x: 5.0, y: 3.5, w: 1.1, h: 0.62 },
        { id: 'p1_a4', note: 'A4', type: 'strike',  x: 7.0, y: 3.0, w: 1.0, h: 0.52, strikeW: 0.72, strikeH: 0.45 }
      ],
      dampeners: [
        { x: 7.35, y: 1.35, w: 1.35, h: 1.35 }
      ],
      hint: 'Phase 1: Trace (4,2)→(6,2)→(8,4)→(8,5)→(4,5) (Area 10). Phase 2 introduces a moving C5 target! Phase 3 requires Pole B (Area 14).',
      phases: [
        {
          label: 'BEVELED TRAPEZOID',
          title: 'Phase 1 · Diagonal Bevel',
          tolerance: 0.5,
          missionText: 'Phase 1/3: Cut a beveled trapezoid (Area 10) enclosing E4 & striking A4.',
          targetArea: 10,
          parPerimeter: 16,
          L1: 6.0,
          L2: 6.0,
          poles: [{ id: 'A', x: 6.0, y: 8.95 }],
          defaultPole: 0,
          bars: [
            { id: 'p1_e4', note: 'E4', type: 'chamber', x: 5.0, y: 3.5, w: 1.1, h: 0.62 },
            { id: 'p1_a4', note: 'A4', type: 'strike',  x: 7.0, y: 3.0, w: 1.0, h: 0.52, strikeW: 0.72, strikeH: 0.45 }
          ],
          dampeners: [
            { x: 7.35, y: 1.35, w: 1.35, h: 1.35 }
          ]
        },
        {
          label: 'MOVING TARGET',
          title: 'Phase 2 · Moving Target Sweep',
          tolerance: 0.5,
          missionText: 'Phase 2/3: Enclose G4 AND capture the oscillating C5 target inside Area 12!',
          targetArea: 12,
          parPerimeter: 16,
          L1: 8.0,
          L2: 8.0,
          poles: [{ id: 'A', x: -0.9, y: 4.0 }],
          defaultPole: 0,
          bars: [
            { id: 'p2_g4', note: 'G4', type: 'chamber', x: 6.0, y: 4.2, w: 1.25, h: 0.62 },
            { id: 'p2_c5', note: 'C5', type: 'chamber', x: 6.0, y: 3.0, w: 1.05, h: 0.54, motion: { axis: 'x', origin: 6.0, amp: 1.0, speed: 0.85, phase: 0 } }
          ],
          dampeners: []
        },
        {
          label: 'GRAND FINALE',
          title: 'Phase 3 · Counterpoint Finale',
          tolerance: 0.5,
          missionText: 'Phase 3/3: Switch to Pole B, weave past both dampeners for Area 14 & chime all 4 bars!',
          targetArea: 14,
          parPerimeter: 24,
          L1: 6.0,
          L2: 6.0,
          poles: [
            { id: 'A', x: -0.9, y: 2.5 },
            { id: 'B', x: 12.9, y: 5.5 }
          ],
          defaultPole: 0,
          bars: [
            { id: 'p3_e4', note: 'E4', type: 'chamber', x: 5.5, y: 4.5, w: 0.85, h: 0.58 },
            { id: 'p3_g4', note: 'G4', type: 'chamber', x: 9.0, y: 3.5, w: 1.15, h: 0.60, motion: { axis: 'y', origin: 3.5, amp: 0.55, speed: 0.9, phase: 0.8 } },
            { id: 'p3_a4', note: 'A4', type: 'strike',  x: 7.0, y: 4.0, w: 1.05, h: 0.50, strikeW: 0.85, strikeH: 0.40 },
            { id: 'p3_c5', note: 'C5', type: 'strike',  x: 6.5, y: 6.0, w: 1.05, h: 0.50, strikeW: 0.85, strikeH: 0.40 }
          ],
          dampeners: [
            { x: 6.15, y: 2.15, w: 1.7, h: 1.7 },
            { x: 8.15, y: 5.15, w: 1.7, h: 1.7 }
          ]
        }
      ]
    },
    {
      id: 3,
      title: 'Mallet & Chamber',
      shapeType: 'RECTANGLE',
      tolerance: 0.5,
      missionText: 'Enclose chamber bar D4 while crossing strike bar A4 on an edge.',
      targetArea: 12,
      parPerimeter: 14,
      L1: 8.0,
      L2: 8.0,
      poles: [{ id: 'A', x: -0.9, y: 4.0 }],
      defaultPole: 0,
      bars: [
        { id: 'b1', note: 'D4', type: 'chamber', x: 5.5, y: 4.0, w: 1.35, h: 0.68 },
        { id: 'b2', note: 'A4', type: 'strike', x: 8.0, y: 4.0, w: 1.1, h: 0.56, strikeW: 0.9, strikeH: 0.42 }
      ],
      dampeners: [],
      hint: 'Chamber bars must sit INSIDE your loop; diamond Strike bars must be CROSSED by a loop edge.'
    },
    {
      id: 4,
      title: 'Felt Dampener',
      shapeType: 'U-BRIDGE',
      tolerance: 0.5,
      missionText: 'Route a U-shaped bridge beneath the felt mute to chime C4, E4 & G4.',
      targetArea: 10,
      parPerimeter: 22,
      L1: 8.0,
      L2: 8.0,
      poles: [{ id: 'A', x: -0.9, y: 4.0 }],
      defaultPole: 0,
      bars: [
        { id: 'b1', note: 'C4', type: 'chamber', x: 4.5, y: 2.5, w: 0.85, h: 0.66 },
        { id: 'b2', note: 'G4', type: 'chamber', x: 7.5, y: 2.5, w: 0.85, h: 0.66 },
        { id: 'b3', note: 'E4', type: 'strike', x: 6.0, y: 4.0, w: 1.1, h: 0.56, strikeW: 0.95, strikeH: 0.42 }
      ],
      dampeners: [
        { x: 5.15, y: 1.15, w: 1.7, h: 2.7 }
      ],
      hint: 'Felt dampeners block edges! Wrap a U-shaped bridge beneath the block along row 4 to hit Area 10.'
    },
    {
      id: 5,
      title: 'The Pivot Choice',
      shapeType: 'PIVOT REACH',
      tolerance: 0.5,
      missionText: 'Switch the planimeter anchor socket to reach and enclose G4 & C5.',
      targetArea: 12,
      parPerimeter: 14,
      L1: 4.8,
      L2: 4.8,
      poles: [
        { id: 'A', x: -0.9, y: 4.0 },
        { id: 'B', x: 12.9, y: 4.0 }
      ],
      defaultPole: 0,
      bars: [
        { id: 'b1', note: 'G4', type: 'chamber', x: 7.5, y: 3.5, w: 1.2, h: 0.66 },
        { id: 'b2', note: 'C5', type: 'chamber', x: 9.5, y: 3.5, w: 1.2, h: 0.66 }
      ],
      dampeners: [],
      hint: 'Pole A cannot reach C5! Click socket B on the right rim (or press P) to anchor the planimeter closer.'
    },
    {
      id: 6,
      title: 'Beveled Harmony',
      shapeType: 'TRAPEZOID',
      tolerance: 0.5,
      missionText: 'Cut a precision diagonal bevel past the dampener to strike A4.',
      targetArea: 10,
      parPerimeter: 14,
      L1: 6.0,
      L2: 6.0,
      poles: [{ id: 'A', x: 6.0, y: 8.95 }],
      defaultPole: 0,
      bars: [
        { id: 'b1', note: 'D4', type: 'chamber', x: 5.0, y: 3.5, w: 1.1, h: 0.62 },
        { id: 'b2', note: 'E4', type: 'chamber', x: 6.5, y: 4.4, w: 1.05, h: 0.58 },
        { id: 'b3', note: 'A4', type: 'strike', x: 7.0, y: 3.0, w: 1.0, h: 0.52, strikeW: 0.72, strikeH: 0.45 }
      ],
      dampeners: [
        { x: 7.35, y: 1.35, w: 1.35, h: 1.35 }
      ],
      hint: 'Try a diagonal bevel from (6,2) to (8,4) to slice past the dampener and strike A4 right on the slant.'
    },
    {
      id: 7,
      title: 'Inner Dead Zone',
      shapeType: 'ANNULUS BAND',
      tolerance: 0.5,
      maxAttempts: 10,
      missionText: 'Escape the inner dead zone by choosing the optimal central pole.',
      targetArea: 12,
      parPerimeter: 16,
      L1: 4.8,
      L2: 2.2,
      poles: [
        { id: 'A', x: 6.0, y: 4.0 },
        { id: 'B', x: 0.2, y: 4.0 }
      ],
      defaultPole: 1,
      bars: [
        { id: 'b1', note: 'C4', type: 'chamber', x: 2.0, y: 2.5, w: 1.1, h: 0.62 },
        { id: 'b2', note: 'G4', type: 'chamber', x: 2.0, y: 5.5, w: 1.1, h: 0.62 },
        { id: 'b3', note: 'D5', type: 'strike', x: 3.0, y: 4.0, w: 0.96, h: 0.52, strikeW: 0.78, strikeH: 0.4 }
      ],
      dampeners: [],
      hint: 'Unequal arms create an inner dead-zone ring |L₁−L₂|. Switch to center socket A so all bars sit in the ring!'
    },
    {
      id: 8,
      title: 'Dual Counterpoint',
      shapeType: 'STEPPED L',
      tolerance: 0.5,
      maxAttempts: 10,
      missionText: 'Weave between two dampeners to harmonize a 4-bar chord with exact area.',
      targetArea: 14,
      parPerimeter: 22,
      L1: 5.2,
      L2: 5.2,
      poles: [
        { id: 'A', x: -0.9, y: 2.5 },
        { id: 'B', x: 12.9, y: 5.5 }
      ],
      defaultPole: 0,
      bars: [
        { id: 'b1', note: 'E4', type: 'chamber', x: 5.5, y: 4.5, w: 0.85, h: 0.6 },
        { id: 'b2', note: 'G4', type: 'chamber', x: 9.0, y: 3.5, w: 1.15, h: 0.62 },
        { id: 'b3', note: 'A4', type: 'strike', x: 7.0, y: 4.0, w: 1.05, h: 0.5, strikeW: 0.85, strikeH: 0.4 },
        { id: 'b4', note: 'C5', type: 'strike', x: 6.5, y: 6.0, w: 1.05, h: 0.5, strikeW: 0.85, strikeH: 0.4 }
      ],
      dampeners: [
        { x: 6.15, y: 2.15, w: 1.7, h: 1.7 },
        { x: 8.15, y: 5.15, w: 1.7, h: 1.7 }
      ],
      hint: 'Anchor at socket B, dip under the first dampener to strike A4, and drop a foot between x=5..8 to hit C5.'
    },
    {
      id: 9,
      title: 'Figure-Eight Deduction',
      shapeType: 'FIGURE-8',
      tolerance: 0.5,
      maxAttempts: 10,
      missionText: 'Cross your trace into a bowtie so negative winding subtracts to Area 8.',
      targetArea: 8,
      parPerimeter: 30,
      L1: 6.6,
      L2: 6.6,
      poles: [{ id: 'A', x: 6.0, y: 8.95 }],
      defaultPole: 0,
      bars: [
        { id: 'b1', note: 'C4', type: 'chamber', x: 3.0, y: 3.0, w: 1.35, h: 0.68 },
        { id: 'b2', note: 'G4', type: 'chamber', x: 8.0, y: 3.0, w: 1.25, h: 0.68 },
        { id: 'b3', note: 'E4', type: 'strike', x: 6.0, y: 3.0, w: 0.9, h: 0.52, strikeW: 0.72, strikeH: 0.4 }
      ],
      dampeners: [],
      hint: 'Cross your path at (6,3) into a bowtie figure-8! Left lobe (+18) minus right lobe (−10) measures net Area 8.'
    },
      {
        id: 10,
        title: "Luthier's Concerto",
        shapeType: 'GRAND CROSS',
        tolerance: 0.5,
        maxAttempts: 10,
        missionText: 'Select socket B and trace a symmetric cross framing both dampeners.',
        targetArea: 16,
        parPerimeter: 20,
        L1: 6.2,
        L2: 3.4,
        poles: [
          { id: 'A', x: -0.9, y: 4.0 },
          { id: 'B', x: 6.0, y: 8.95 },
          { id: 'C', x: 12.9, y: 4.0 }
        ],
        defaultPole: 0,
        bars: [
          { id: 'b1', note: 'C4', type: 'chamber', x: 4.0, y: 3.5, w: 1.0, h: 0.6 },
          { id: 'b2', note: 'E4', type: 'chamber', x: 6.0, y: 4.5, w: 1.0, h: 0.6 },
          { id: 'b3', note: 'G4', type: 'chamber', x: 8.0, y: 3.5, w: 1.0, h: 0.6 },
          { id: 'b4', note: 'C5', type: 'strike', x: 6.0, y: 2.0, w: 1.15, h: 0.52, strikeW: 0.9, strikeH: 0.4 }
        ],
        dampeners: [
          { x: 3.15, y: 5.15, w: 1.7, h: 1.2 },
          { x: 7.15, y: 5.15, w: 1.7, h: 1.2 }
        ],
        hint: 'Socket B frames all four bars inside the annulus. Trace a plus-cross shape (Area 16) between the dampeners up to C5!'
      }
  ]);

  const FREEPLAY_BARS = Object.freeze([
    { id: 'fp0', note: 'C4', type: 'free', x: 2.0, y: 4.0, w: 0.85, h: 3.8 },
    { id: 'fp1', note: 'D4', type: 'free', x: 3.3, y: 4.0, w: 0.85, h: 3.45 },
    { id: 'fp2', note: 'E4', type: 'free', x: 4.6, y: 4.0, w: 0.85, h: 3.1 },
    { id: 'fp3', note: 'G4', type: 'free', x: 5.9, y: 4.0, w: 0.85, h: 2.8 },
    { id: 'fp4', note: 'A4', type: 'free', x: 7.2, y: 4.0, w: 0.85, h: 2.5 },
    { id: 'fp5', note: 'C5', type: 'free', x: 8.5, y: 4.0, w: 0.85, h: 2.25 },
    { id: 'fp6', note: 'D5', type: 'free', x: 9.8, y: 4.0, w: 0.85, h: 2.0 }
  ]);

  /* -------------------------------------------------------------------
     6. FX SYSTEM — Ripples, Golden Dust, Floating Labels & Bar Vibration
     ------------------------------------------------------------------- */
  class FXSystem {
    constructor() {
      this.ripples = [];
      this.particles = [];
      this.notes = [];
      this.labels = [];
      this.barVib = new Map();
      this.shakeTime = 0;
      this.shakeMag = 0;
      this.reducedMotion = false;
      this.waveEnergy = 0;
      this.wavePhase = 0;
      this.bubbleX = 0;
      this.bubbleVel = 0;
    }

    reset() {
      this.ripples.length = 0;
      this.particles.length = 0;
      this.notes.length = 0;
      this.labels.length = 0;
      this.barVib.clear();
      this.shakeTime = 0;
      this.shakeMag = 0;
      this.waveEnergy = 0;
    }

    triggerBarVibration(barId, strength = 1.0) {
      this.barVib.set(barId, { amp: Math.min(1.6, strength), phase: 0 });
      this.waveEnergy = Math.min(1.8, this.waveEnergy + strength * 0.72);
    }

    getBarOffset(barId) {
      const v = this.barVib.get(barId);
      if (!v || v.amp < 0.01) return 0;
      return Math.sin(v.phase * 46) * v.amp * 4.2;
    }

    getBarGlow(barId) {
      const v = this.barVib.get(barId);
      if (!v) return 0;
      return Math.min(1, v.amp);
    }

    spawnRipple(gx, gy, color = '#f6d88a', maxRadius = 1.4) {
      const p = gridToWorld(gx, gy);
      if (this.ripples.length >= 28) this.ripples.shift();
      this.ripples.push({
        x: p.x, y: p.y,
        r: 8, maxR: maxRadius * Config.CELL,
        alpha: 0.9, color
      });
    }

    spawnSparks(gx, gy, count = 12, color = '#f6d88a') {
      const p = gridToWorld(gx, gy);
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 140;
        this.particles.push({
          x: p.x, y: p.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: 0.45 + Math.random() * 0.4,
          maxLife: 0.85,
          size: 2 + Math.random() * 3.5,
          color
        });
      }
      if (this.particles.length > 180) this.particles.splice(0, this.particles.length - 180);
    }

    /** Floating musical note particles ('♪', '♫', '♩', '♬') */
    spawnNoteParticles(gx, gy, count = 3, color = '#ffe8a3') {
      const syms = ['♪', '♫', '♩', '♬'];
      const p = gridToWorld(gx, gy);
      const n = this.reducedMotion ? 1 : count;
      for (let i = 0; i < n; i++) {
        this.notes.push({
          x: p.x + (Math.random() - 0.5) * 26,
          y: p.y - 6 + (Math.random() - 0.5) * 12,
          vy: 38 + Math.random() * 26,
          swayAmp: 6 + Math.random() * 8,
          swayPhase: Math.random() * Math.PI * 2,
          sym: syms[(Math.floor(Math.random() * syms.length) + i) % syms.length],
          color,
          size: 16 + Math.random() * 6,
          life: 1.05 + Math.random() * 0.45,
          maxLife: 1.5
        });
      }
      if (this.notes.length > 28) this.notes.splice(0, this.notes.length - 28);
    }

    /** Crisp crimson warning burst on blocked segments or errors */
    spawnErrorBurst(gx, gy) {
      this.spawnRipple(gx, gy, '#ff7b66', 1.35);
      this.spawnSparks(gx, gy, this.reducedMotion ? 4 : 10, '#ff7b66');
    }

    /** Lush celebratory golden/teal/emerald confetti sparkle burst on Victory! */
    spawnConfettiBurst(gx = 6, gy = 3.5, count = 42) {
      const palette = ['#ffe6a3', '#f2cf78', '#4fd1c5', '#48d5a3', '#fff6dc'];
      const p = gridToWorld(gx, gy);
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 260;
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 80,
          y: p.y + (Math.random() - 0.5) * 40,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 90,
          life: 0.85 + Math.random() * 0.85,
          maxLife: 1.7,
          size: 2.5 + Math.random() * 4.2,
          color: palette[i % palette.length]
        });
      }
    }

    spawnLabel(gx, gy, text, color = '#f6d88a', scale = 1.0) {
      const p = gridToWorld(gx, gy);
      if (this.labels.length >= 14) this.labels.shift();
      this.labels.push({
        x: p.x, y: p.y - 10,
        text, color, scale,
        life: 1.05, maxLife: 1.05
      });
    }

    shake(mag = 6, duration = 0.22) {
      if (this.reducedMotion) return;
      this.shakeMag = Math.max(this.shakeMag, mag);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    getShakeOffset() {
      if (this.shakeTime <= 0) return { x: 0, y: 0 };
      const k = this.shakeTime / 0.22;
      return {
        x: (Math.random() - 0.5) * 2 * this.shakeMag * k,
        y: (Math.random() - 0.5) * 2 * this.shakeMag * k
      };
    }

    update(dt) {
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.r = MathUtil.lerp(r.r, r.maxR, Math.min(1, dt * 6.5));
        r.alpha -= dt * 1.35;
        if (r.alpha <= 0) this.ripples.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy = p.vy * 0.94 + 90 * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.labels.length - 1; i >= 0; i--) {
        const l = this.labels[i];
        l.y -= 34 * dt;
        l.life -= dt;
        if (l.life <= 0) this.labels.splice(i, 1);
      }
      for (let i = this.notes.length - 1; i >= 0; i--) {
        const np = this.notes[i];
        np.y -= np.vy * dt;
        np.swayPhase += dt * 4.5;
        np.life -= dt;
        if (np.life <= 0) this.notes.splice(i, 1);
      }
      for (const [id, v] of this.barVib.entries()) {
        v.phase += dt;
        v.amp *= Math.pow(0.06, dt);
        if (v.amp < 0.01) this.barVib.delete(id);
      }
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }
      // Delta-time acoustic oscilloscope & damped spirit-level bubble physics
      this.wavePhase += dt * (this.reducedMotion ? 1.8 : 4.2 + this.waveEnergy * 5.0);
      this.waveEnergy *= Math.pow(0.16, dt);
      if (this.waveEnergy < 0.005) this.waveEnergy = 0;
    }

    updateSpiritLevel(dt, targetShift) {
      const spring = 28;
      const damp = 7.2;
      const acc = (MathUtil.clamp(targetShift, -1, 1) - this.bubbleX) * spring - this.bubbleVel * damp;
      this.bubbleVel += acc * dt;
      this.bubbleX = MathUtil.clamp(this.bubbleX + this.bubbleVel * dt, -1, 1);
    }
  }

  /* -------------------------------------------------------------------
     7. GAME STATE MANAGER — FSM, Persistence, Scoring & UI Sync
     ------------------------------------------------------------------- */
  class GameStateManager {
    constructor(audio, fx, ui) {
      this.audio = audio;
      this.fx = fx;
      this.ui = ui;

      this.mode = 'MENU'; // MENU | LEVEL_SELECT | PLAYING | PAUSED | LEVEL_COMPLETE | FREEPLAY
      this.prevMode = 'MENU';
      this.levelIndex = 0;
      this.level = LevelLibrary[0];

      // Active trace state
      this.poleIndex = 0;
      this.polePos = { x: -0.9, y: 4.0 };
      this.L1 = 8.0;
      this.L2 = 8.0;
      this.vertices = [];
      this.closed = false;
      this.tracerTrail = [];
      this.undoCount = 0;
      this.mistakes = 0;
      this.chordAuditioned = false;
      this.marimbaSuccessCount = 0;
      this.marimbaErrorCount = 0;
      this.levelElapsedSec = 0;
      this._lastTimerText = '';
      this.scoreAnimRaf = null;
      this.activeBars = new Set();

      // Pointer & planimeter smoothing
      this.cursorGrid = { x: 5.5, y: 3.5 };
      this.tracerGrid = { x: 5.5, y: 3.5 };
      this.tracerTrail = [];
      this.hoverPeg = null;
      this.hoverPole = -1;
      this.hoverStatus = { ok: true, reason: '' };
      this.isDragging = false;
      this.movingPoleMode = false;

      // Wheel rotation tracks accumulated Green's theorem area!
      this.wheelAngle = 0;
      this.displayArea = 0;
      this.lastTickUnit = 0;
      this.winTimer = null;

      // Smooth mechanical boundary sweep animation state
      this.sweepActive = false;
      this.sweepProgress = 0;
      this.sweepAccumArea = 0;
      this.sweepPrevPt = null;
      this.sweepTrail = [];

      // Freeplay bars copy
      this.freeplayPoles = [
        { id: 'A', x: -0.9, y: 4.0 },
        { id: 'B', x: 6.0, y: 8.95 },
        { id: 'C', x: 12.9, y: 4.0 }
      ];

      // Load persistent progress & calibration settings
      this.save = this.loadSave();
      this.resetConfirmArmed = false;
      this.resetConfirmTimer = null;
      this.onSettingsChanged = null;
      this.onResetView = null;
      this.audio.setVolume(this.save.volume);
      this.audio.setMusicVolume(this.save.musicVolume);
      this.audio.setSfxVolume(this.save.sfxVolume);
      this.audio.setDuration(this.save.noteDuration);
      this.audio.setResonance(this.save.resonance);
      this.audio.setScale(this.save.scale);
      this.audio.setMuted(!!this.save.muted);
      this.catalogTab = 'folios';
      this.catalogFilter = 'all';
      this.achToastQueue = [];
      this.achToastTimer = null;
      this.fx.reducedMotion = !!this.save.reducedMotion;
      this.syncMuteUI();
      this.syncSettingsUI();
      this.syncMenuSummary();
      this.setMode('MENU');
    }

    loadSave() {
      const defaults = {
        stars: {},
        completed: {},
        bestScores: {},
        bestAccuracy: {},
        bestPerimeter: {},
        bestTimes: {},
        bestGrades: {},
        replays: {},
        achievements: {},
        lastPlayedIndex: 0,
        unlockedAll: false,
        muted: false,
        volume: 0.72,
        musicVolume: 0.42,
        sfxVolume: 0.78,
        noteDuration: 1.2,
        resonance: 0.48,
        scale: 'pentatonic',
        unit: 'u',
        precision: 2,
        showShoelace: true,
        showGuides: true,
        gridStyle: 'standard',
        difficulty: 'standard',
        reducedMotion: false
      };
      try {
        const raw = localStorage.getItem(Config.SAVE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const stars = (parsed.stars && typeof parsed.stars === 'object') ? parsed.stars : {};
          const completed = (parsed.completed && typeof parsed.completed === 'object') ? { ...parsed.completed } : {};
          const bestScores = (parsed.bestScores && typeof parsed.bestScores === 'object') ? { ...parsed.bestScores } : {};
          const bestAccuracy = (parsed.bestAccuracy && typeof parsed.bestAccuracy === 'object') ? { ...parsed.bestAccuracy } : {};
          const bestPerimeter = (parsed.bestPerimeter && typeof parsed.bestPerimeter === 'object') ? { ...parsed.bestPerimeter } : {};
          const bestTimes = (parsed.bestTimes && typeof parsed.bestTimes === 'object') ? { ...parsed.bestTimes } : {};
          const bestGrades = (parsed.bestGrades && typeof parsed.bestGrades === 'object') ? { ...parsed.bestGrades } : {};
          const replays = (parsed.replays && typeof parsed.replays === 'object') ? { ...parsed.replays } : {};
          const achievements = (parsed.achievements && typeof parsed.achievements === 'object') ? { ...parsed.achievements } : {};
          // Migrate legacy star-only saves cleanly
          Object.keys(stars).forEach(k => {
            if (stars[k] > 0) {
              completed[k] = true;
              if (!replays[k]) replays[k] = 1;
            }
          });
          return {
            stars,
            completed,
            bestScores,
            bestAccuracy,
            bestPerimeter,
            bestTimes,
            bestGrades,
            replays,
            achievements,
            lastPlayedIndex: Number.isInteger(parsed.lastPlayedIndex)
              ? MathUtil.clamp(parsed.lastPlayedIndex, 0, LevelLibrary.length - 1)
              : 0,
            unlockedAll: !!parsed.unlockedAll,
            muted: !!parsed.muted,
            volume: typeof parsed.volume === 'number' ? MathUtil.clamp(parsed.volume, 0, 1) : 0.72,
            musicVolume: typeof parsed.musicVolume === 'number' ? MathUtil.clamp(parsed.musicVolume, 0, 1) : 0.42,
            sfxVolume: typeof parsed.sfxVolume === 'number' ? MathUtil.clamp(parsed.sfxVolume, 0, 1) : 0.78,
            noteDuration: typeof parsed.noteDuration === 'number' ? MathUtil.clamp(parsed.noteDuration, 0.4, 2.4) : 1.2,
            resonance: typeof parsed.resonance === 'number' ? MathUtil.clamp(parsed.resonance, 0, 1) : 0.48,
            scale: Config.SCALES[parsed.scale] ? parsed.scale : 'pentatonic',
            unit: Config.UNITS[parsed.unit] ? parsed.unit : 'u',
            precision: [0, 1, 2].includes(parsed.precision) ? parsed.precision : 2,
            showShoelace: parsed.showShoelace !== false,
            showGuides: parsed.showGuides !== false,
            gridStyle: ['subtle', 'standard', 'blueprint'].includes(parsed.gridStyle) ? parsed.gridStyle : 'standard',
            difficulty: Config.DIFFICULTY[parsed.difficulty] ? parsed.difficulty : 'standard',
            reducedMotion: !!parsed.reducedMotion
          };
        }
      } catch (_) {}
      return defaults;
    }

    isLevelCompleted(levelId) {
      return !!(this.save && (this.save.completed[levelId] || this.save.stars[levelId] > 0));
    }

    isLevelUnlocked(index) {
      if (index === 0) return true;
      if (this.save && this.save.unlockedAll) return true;
      const prevLvl = LevelLibrary[index - 1];
      return !!(prevLvl && this.isLevelCompleted(prevLvl.id));
    }

    getNextPlayableIndex() {
      for (let i = 0; i < LevelLibrary.length; i++) {
        if (this.isLevelUnlocked(i) && !this.isLevelCompleted(LevelLibrary[i].id)) return i;
      }
      return this.save && Number.isInteger(this.save.lastPlayedIndex)
        ? MathUtil.clamp(this.save.lastPlayedIndex, 0, LevelLibrary.length - 1)
        : 0;
    }

    getCompletedCount() {
      return LevelLibrary.reduce((n, lvl) => n + (this.isLevelCompleted(lvl.id) ? 1 : 0), 0);
    }

    getTotalBestScore() {
      return LevelLibrary.reduce((sum, lvl) => sum + (this.save.bestScores[lvl.id] || 0), 0);
    }

    getAverageBestAccuracy() {
      const vals = LevelLibrary
        .map(lvl => this.save.bestAccuracy[lvl.id])
        .filter(v => typeof v === 'number' && !Number.isNaN(v));
      if (!vals.length) return null;
      return vals.reduce((a, b) => a + b, 0) / vals.length;
    }

    getUnlockedAchievementCount() {
      return Config.ACHIEVEMENTS.reduce((n, a) => n + (this.save.achievements[a.id] ? 1 : 0), 0);
    }

    getAchievementProgress(ach) {
      const earned = this.save.achievements[ach.id];
      if (earned) {
        try {
          const d = new Date(earned.unlockedAt);
          const dateStr = isNaN(d.getTime()) ? 'Unlocked' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
          return `Unlocked · ${dateStr}`;
        } catch (_) {
          return 'Unlocked';
        }
      }
      const done = this.getCompletedCount();
      const stars = this.getTotalStars();
      switch (ach.id) {
        case 'first_resonance':   return this.isLevelCompleted(1) ? 'Ready' : 'Folio I incomplete';
        case 'gauntlet_victor':   return this.isLevelCompleted(2) ? 'Ready' : 'Folio II incomplete';
        case 'halfway_curator':   return `${done} / 5 folios`;
        case 'grand_master':      return `${done} / ${LevelLibrary.length} folios`;
        case 'star_collector':    return `${stars} / 20 stars`;
        case 'all_stars':         return `${stars} / ${LevelLibrary.length * 3} stars`;
        default:                  return 'Not earned yet';
      }
    }

    evaluateAchievements(ctx = {}) {
      const newlyUnlocked = [];
      const done = this.getCompletedCount();
      const stars = this.getTotalStars();
      const checks = {
        first_resonance:   () => this.isLevelCompleted(1),
        gauntlet_victor:   () => this.isLevelCompleted(2),
        perfect_precision: () => (ctx.accuracyPct >= 99.99),
        spotless_trace:    () => (ctx.mistakes === 0),
        three_star_debut:  () => (ctx.stars === 3) || Object.values(this.save.stars).some(s => s >= 3),
        halfway_curator:   () => done >= 5,
        grand_master:      () => done >= LevelLibrary.length,
        star_collector:    () => stars >= 20,
        all_stars:         () => stars >= LevelLibrary.length * 3,
        replay_scholar:    () => !!ctx.isReplay || !!ctx.improvedScore || Object.values(this.save.replays).some(r => r >= 2)
      };

      const now = Date.now();
      for (const ach of Config.ACHIEVEMENTS) {
        if (this.save.achievements[ach.id]) continue;
        const fn = checks[ach.id];
        if (fn && fn()) {
          this.save.achievements[ach.id] = { unlockedAt: now };
          newlyUnlocked.push(ach);
        }
      }
      if (newlyUnlocked.length > 0) {
        this.persistSave();
        newlyUnlocked.forEach(a => this.queueAchievementToast(a));
      }
      return newlyUnlocked;
    }

    queueAchievementToast(ach) {
      this.achToastQueue.push(ach);
      if (!this.achToastTimer) this.showNextAchievementToast();
    }

    showNextAchievementToast() {
      const el = this.ui.achToast;
      if (!el || !this.achToastQueue.length) {
        this.achToastTimer = null;
        if (el) el.classList.add('hidden');
        return;
      }
      const ach = this.achToastQueue.shift();
      if (this.ui.achToastIcon) this.ui.achToastIcon.textContent = ach.icon;
      if (this.ui.achToastTitle) this.ui.achToastTitle.textContent = ach.title;
      if (this.ui.achToastDesc) this.ui.achToastDesc.textContent = ach.desc;
      el.classList.remove('hidden');
      // Retrigger animation cleanly
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
      if (this.audio && this.audio.playCommandSuccess) {
        this.audio.playCommandSuccess('G5');
      }
      this.achToastTimer = setTimeout(() => {
        el.classList.add('hidden');
        this.achToastTimer = setTimeout(() => {
          this.achToastTimer = null;
          this.showNextAchievementToast();
        }, 180);
      }, 2800);
    }

    syncMenuSummary() {
      const total = this.getTotalStars();
      const max = LevelLibrary.length * 3;
      const done = this.getCompletedCount();
      const achCount = this.getUnlockedAchievementCount();
      if (this.ui.menuStarsSummary) {
        this.ui.menuStarsSummary.textContent =
          `${total} / ${max} STARS · ${done}/${LevelLibrary.length} DONE · ${achCount}/${Config.ACHIEVEMENTS.length} BADGES`;
      }
      if (this.ui.playBtnTag) {
        const nextIdx = this.getNextPlayableIndex();
        this.ui.playBtnTag.textContent = done >= LevelLibrary.length
          ? `Replay ${Config.ROMAN[nextIdx]}`
          : `Folio ${Config.ROMAN[nextIdx]}`;
      }
      if (this.ui.labelProgressCount) {
        const bestSum = this.getTotalBestScore();
        this.ui.labelProgressCount.textContent =
          `${done}/${LevelLibrary.length} folios · ${total}/${max} stars · ${bestSum.toLocaleString()} pts · ${achCount} badges`;
      }
    }

    syncSettingsUI() {
      const u = this.ui;
      const on = !this.save.muted;
      if (u.toggleAudio) {
        u.toggleAudio.classList.toggle('is-on', on);
        u.toggleAudio.setAttribute('aria-checked', String(on));
      }
      if (u.sliderVolume) {
        const pct = Math.round(this.save.volume * 100);
        u.sliderVolume.value = String(pct);
        if (u.labelVolume) u.labelVolume.textContent = `${pct}%`;
      }
      if (u.sliderMusic) {
        const mp = Math.round(this.save.musicVolume * 100);
        u.sliderMusic.value = String(mp);
        if (u.labelMusic) u.labelMusic.textContent = `${mp}%`;
      }
      if (u.sliderSfx) {
        const sp = Math.round(this.save.sfxVolume * 100);
        u.sliderSfx.value = String(sp);
        if (u.labelSfx) u.labelSfx.textContent = `${sp}%`;
      }
      if (u.sliderDuration) {
        u.sliderDuration.value = String(this.save.noteDuration);
        if (u.labelDuration) u.labelDuration.textContent = `${this.save.noteDuration.toFixed(2)} s`;
      }
      if (u.sliderResonance) {
        const rp = Math.round(this.save.resonance * 100);
        u.sliderResonance.value = String(rp);
        if (u.labelResonance) u.labelResonance.textContent = `${rp}%`;
      }
      if (u.selectScale) u.selectScale.value = this.save.scale;
      if (u.selectMsScale) u.selectMsScale.value = this.save.scale;
      if (u.toggleGuides) {
        u.toggleGuides.classList.toggle('is-on', !!this.save.showGuides);
        u.toggleGuides.setAttribute('aria-checked', String(!!this.save.showGuides));
      }
      if (u.toggleMotion) {
        u.toggleMotion.classList.toggle('is-on', !!this.save.reducedMotion);
        u.toggleMotion.setAttribute('aria-checked', String(!!this.save.reducedMotion));
      }
      if (u.segGrid) {
        u.segGrid.querySelectorAll('.seg-btn').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.grid === this.save.gridStyle);
        });
      }
      if (u.segUnit) {
        u.segUnit.querySelectorAll('.seg-btn').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.unit === this.save.unit);
        });
      }
      if (u.segPrecision) {
        u.segPrecision.querySelectorAll('.seg-btn').forEach(btn => {
          btn.classList.toggle('active', Number(btn.dataset.prec) === this.save.precision);
        });
      }
      if (u.segDifficulty) {
        u.segDifficulty.querySelectorAll('.seg-btn').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.diff === (this.save.difficulty || 'standard'));
        });
      }
      if (u.toggleShoelaceVis) {
        u.toggleShoelaceVis.classList.toggle('is-on', !!this.save.showShoelace);
        u.toggleShoelaceVis.setAttribute('aria-checked', String(!!this.save.showShoelace));
      }
      if (u.btnInspUnit) u.btnInspUnit.textContent = this.save.unit;
      if (u.btnInspPrec) u.btnInspPrec.textContent = `.${this.save.precision}`;
      this.syncMenuSummary();
    }

    resetProgress() {
      this.save.stars = {};
      this.save.completed = {};
      this.save.bestScores = {};
      this.save.bestAccuracy = {};
      this.save.bestPerimeter = {};
      this.save.bestTimes = {};
      this.save.bestGrades = {};
      this.save.replays = {};
      this.save.achievements = {};
      this.save.lastPlayedIndex = 0;
      this.save.unlockedAll = false;
      this.achToastQueue = [];
      clearTimeout(this.achToastTimer);
      this.achToastTimer = null;
      if (this.ui.achToast) this.ui.achToast.classList.add('hidden');
      this.persistSave();
      this.syncMenuSummary();
      if (this.mode === 'LEVEL_SELECT') this.renderLevelSelectGrid();
    }

    persistSave() {
      try {
        localStorage.setItem(Config.SAVE_KEY, JSON.stringify(this.save));
      } catch (_) {}
    }

    getTotalStars() {
      return Object.values(this.save.stars).reduce((s, n) => s + (n || 0), 0);
    }

    getActivePoles() {
      return this.mode === 'FREEPLAY' ? this.freeplayPoles : this.level.poles;
    }

    getActiveBarsList() {
      return this.mode === 'FREEPLAY' ? FREEPLAY_BARS : this.level.bars;
    }

    getActiveDampeners() {
      return this.mode === 'FREEPLAY' ? [] : this.level.dampeners;
    }

    cancelPendingWin() {
      if (this.winTimer) {
        clearTimeout(this.winTimer);
        this.winTimer = null;
      }
      if (this.failTimer) {
        clearTimeout(this.failTimer);
        this.failTimer = null;
      }
    }

    openOverlay(targetOverlay) {
      if (this.mode !== 'INSTRUCTIONS' && this.mode !== 'SETTINGS' && this.mode !== 'LEVEL_SELECT') {
        this.returnMode = this.mode;
      }
      this.setMode(targetOverlay);
    }

    closeOverlay() {
      this.setMode(this.returnMode || 'MENU');
    }

    openMarimbaStudio() {
      if (this.marimba) {
        this.marimba.setTargetNotes(this.level && this.level.bars ? this.level.bars.map(b => b.note) : []);
      }
      this.setMode('MARIMBA');
      this.syncMarimbaTelemetry();
      this.ui.footerStatus.textContent = 'Marimba Studio: Click or glissando across any rosewood key · Right-click to mark target.';
    }

    toggleMarimbaDrawer() {
      if (this.mode !== 'PLAYING' && this.mode !== 'FREEPLAY') return;
      const d = this.ui.marimbaDrawer;
      if (!d) return;
      const willOpen = d.classList.contains('hidden');
      d.classList.toggle('hidden', !willOpen);
      if (this.ui.btnHudMarimba) this.ui.btnHudMarimba.classList.toggle('active', willOpen);
    }

    setDrawerFeedback(text, type = '') {
      const el = this.ui.drawerFeedback;
      if (!el) return;
      el.textContent = text;
      el.className = 'drawer-feedback';
      if (type === 'ok') el.classList.add('fb-ok');
      else if (type === 'err') el.classList.add('fb-err');
      else if (type === 'done') el.classList.add('fb-done');
    }

    /** Executes musical-key planimeter commands with clear audio + visual feedback */
    executeMarimbaCommand(note, hitRatio = 0.5) {
      if (this.mode !== 'PLAYING' && this.mode !== 'FREEPLAY') return;
      const cmd = Config.KEY_COMMANDS[note];
      if (!cmd || !this.marimba || !this.marimba.commandMode) {
        this.marimba.strikeNote(note, 0.85, 'user', hitRatio);
        this.setDrawerFeedback(`♪ ${note} (${(Config.NOTES[note] || 440).toFixed(1)} Hz)`, 'ok');
        return;
      }

      const fail = msg => {
        this.marimbaErrorCount = (this.marimbaErrorCount || 0) + 1;
        this.audio.playCommandError();
        this.marimba.strikeNote(note, 0.45, 'planimeter', hitRatio);
        this.marimba.flashKeyFeedback(note, 'err');
        this.fx.shake(4, 0.14);
        this.setDrawerFeedback(`✗ ${msg}`, 'err');
        this.ui.footerStatus.textContent = msg;
      };

      const succeed = (msg, fbType = 'ok', soundNote = note) => {
        this.marimbaSuccessCount = (this.marimbaSuccessCount || 0) + 1;
        this.audio.playCommandSuccess(soundNote);
        this.marimba.strikeNote(note, 0.82, 'planimeter', hitRatio);
        this.marimba.flashKeyFeedback(note, fbType);
        this.setDrawerFeedback(`✓ ${msg}`, fbType);
      };

      switch (cmd.action) {
        case 'placePoint': {
          const peg = this.hoverPeg || {
            x: MathUtil.clamp(Math.round(this.cursorGrid.x), 0, Config.GRID_COLS),
            y: MathUtil.clamp(Math.round(this.cursorGrid.y), 0, Config.GRID_ROWS)
          };
          const prevLen = this.vertices.length;
          const prevClosed = this.closed;
          this.handlePegClick(peg);
          if (this.closed && !prevClosed) {
            this.marimbaSuccessCount = (this.marimbaSuccessCount || 0) + 1;
            const m = PlanimeterEngine.measure(this.vertices, true, this.save.unit, this.save.precision);
            this.marimba.flashKeyFeedback(note, 'done');
            this.setDrawerFeedback(`★ Boundary sealed · ${m.areaText}`, 'done');
          } else if (this.vertices.length > prevLen) {
            succeed(`Point P${this.vertices.length} placed at (${peg.x}, ${peg.y})`);
          } else if (this.vertices.length < prevLen) {
            succeed(`Undid point (${peg.x}, ${peg.y})`);
          } else {
            fail('Blocked or invalid point position');
          }
          break;
        }
        case 'selectNext': {
          if (this.vertices.length === 0) {
            fail('No anchor points traced yet');
            return;
          }
          this.cycleSelectedVertex(1);
          const v = this.vertices[this.selectedVertex];
          succeed(`Selected P${this.selectedVertex + 1} (${v.x}, ${v.y})`);
          break;
        }
        case 'closeLoop': {
          if (this.closed) {
            fail('Boundary is already closed');
            return;
          }
          if (this.vertices.length < 3) {
            fail(`Need ${3 - this.vertices.length} more point${3 - this.vertices.length > 1 ? 's' : ''} to close`);
            return;
          }
          const last = this.vertices[this.vertices.length - 1];
          const first = this.vertices[0];
          const check = CollisionSystem.validateSegment(last, first, this.polePos, this.L1, this.L2, this.getActiveDampeners());
          if (!check.ok) {
            this.flashBlocked(check, last.x, last.y);
            fail(check.reason);
            return;
          }
          const m = PlanimeterEngine.measure(this.vertices, true, this.save.unit, this.save.precision);
          if (!m.validation.valid) {
            this.closed = false;
            fail('Collinear boundary (zero area)');
            this.syncHUD();
            return;
          }
          this.closed = true;
          this.recomputeActiveBars(true);
          this.onLoopClosed();
          this.syncHUD();
          this.marimba.flashKeyFeedback(note, 'done');
          this.setDrawerFeedback(`★ Boundary closed · ${m.areaText}`, 'done');
          break;
        }
        case 'calcArea': {
          const m = PlanimeterEngine.measure(this.vertices, this.closed, this.save.unit, this.save.precision);
          if (this.ui.inspectorDrawer && this.ui.inspectorDrawer.classList.contains('hidden')) {
            this.toggleInspectorDrawer();
          } else {
            this.syncInspector();
          }
          if (m.verticesCount < 3) {
            fail('Need 3+ vertices to calculate area');
            return;
          }
          const exact = this.mode === 'PLAYING' && this.closed && Math.abs(m.absAreaGrid - this.level.targetArea) < 0.02;
          this.marimbaSuccessCount = (this.marimbaSuccessCount || 0) + 1;
          this.audio.playMeasurementComplete(this.level.bars ? this.level.bars.map(b => b.note) : null, exact);
          this.marimba.strikeNote(note, 0.9, 'planimeter', hitRatio);
          this.marimba.flashKeyFeedback(note, exact ? 'done' : 'ok');
          const tag = this.closed ? `Area = ${m.areaText}` : `Preview = ${m.areaText}`;
          this.setDrawerFeedback(`★ ${tag} · P ${m.perimText}`, exact ? 'done' : 'ok');
          this.fx.spawnLabel(m.centroid.x, m.centroid.y, m.areaText, exact ? '#a8ffe0' : '#ffe6a3', 1.2);
          break;
        }
        case 'undo': {
          if (this.vertices.length === 0) {
            fail('Nothing to undo');
            return;
          }
          this.undoVertex();
          succeed('Last vertex undone');
          break;
        }
        case 'resetTrace': {
          if (this.vertices.length === 0) {
            fail('Trace is already empty');
            return;
          }
          this.clearLoop();
          succeed('Trace reset cleanly');
          break;
        }
        case 'switchPole': {
          const poles = this.getActivePoles();
          if (!poles || poles.length <= 1) {
            fail('Only 1 pole socket in this folio');
            return;
          }
          this.switchPole();
          succeed(`Pole socket ${poles[this.poleIndex].id} active`);
          break;
        }
        case 'prevLevel': {
          if (this.mode === 'FREEPLAY') {
            this.startLevel(0);
            succeed('Loaded Folio I');
          } else {
            const idx = (this.levelIndex - 1 + LevelLibrary.length) % LevelLibrary.length;
            this.startLevel(idx);
            succeed(`Folio ${Config.ROMAN[idx]}: ${this.level.title}`);
          }
          break;
        }
        case 'nextLevel': {
          if (this.mode === 'FREEPLAY') {
            this.startLevel(0);
            succeed('Loaded Folio I');
          } else {
            const idx = (this.levelIndex + 1) % LevelLibrary.length;
            this.startLevel(idx);
            succeed(`Folio ${Config.ROMAN[idx]}: ${this.level.title}`);
          }
          break;
        }
        case 'cycleUnit': {
          const idx = Config.UNIT_ORDER.indexOf(this.save.unit);
          this.save.unit = Config.UNIT_ORDER[(idx + 1) % Config.UNIT_ORDER.length];
          this.persistSave();
          this.syncSettingsUI();
          this.syncHUD();
          succeed(`Unit switched to ${this.save.unit}`);
          break;
        }
        case 'toggleVec': {
          this.save.showShoelace = !this.save.showShoelace;
          this.persistSave();
          this.syncSettingsUI();
          succeed(`Shoelace vectors ${this.save.showShoelace ? 'ON' : 'OFF'}`);
          break;
        }
        case 'toggleHint': {
          this.toggleHint();
          succeed('Folio hint toggled');
          break;
        }
        case 'auditionTgt': {
          this.auditionMissionChord();
          const tgt = this.level.bars ? this.level.bars.map(b => b.note) : ['C4', 'E4', 'G4'];
          this.setDrawerFeedback(`♪ Target chord: ${tgt.join(' · ')}`, 'ok');
          break;
        }
        case 'moveLeft':
        case 'moveRight':
        case 'moveUp':
        case 'moveDown': {
          const dx = cmd.action === 'moveLeft' ? -1 : cmd.action === 'moveRight' ? 1 : 0;
          const dy = cmd.action === 'moveUp' ? -1 : cmd.action === 'moveDown' ? 1 : 0;
          if (this.selectedVertex >= 0) {
            const v = this.vertices[this.selectedVertex];
            const ok = this.moveVertex(this.selectedVertex, { x: v.x + dx, y: v.y + dy }, true);
            if (ok) succeed(`P${this.selectedVertex + 1} → (${v.x + dx}, ${v.y + dy})`);
            else fail('Move blocked by boundary/dampener');
          } else {
            const nx = MathUtil.clamp(Math.round(this.cursorGrid.x) + dx, 0, Config.GRID_COLS);
            const ny = MathUtil.clamp(Math.round(this.cursorGrid.y) + dy, 0, Config.GRID_ROWS);
            this.cursorGrid.x = nx;
            this.cursorGrid.y = ny;
            this.hoverPeg = { x: nx, y: ny, dist: 0 };
            this.hoverStatus = (this.vertices.length > 0 && !this.closed)
              ? CollisionSystem.validateSegment(this.vertices[this.vertices.length - 1], this.hoverPeg, this.polePos, this.L1, this.L2, this.getActiveDampeners())
              : CollisionSystem.isPointInReach(this.hoverPeg, this.polePos, this.L1, this.L2);
            succeed(`Cursor → (${nx}, ${ny})`);
          }
          break;
        }
        default:
          this.marimba.strikeNote(note, 0.8, 'user', hitRatio);
      }
    }

    toggleInspectorDrawer() {
      if (this.mode !== 'PLAYING' && this.mode !== 'FREEPLAY') return;
      const d = this.ui.inspectorDrawer;
      if (!d) return;
      const willOpen = d.classList.contains('hidden');
      d.classList.toggle('hidden', !willOpen);
      if (this.ui.btnHudInspector) this.ui.btnHudInspector.classList.toggle('active', willOpen);
      if (willOpen) this.syncInspector();
    }

    syncInspector() {
      const ui = this.ui;
      if (!ui.inspectorDrawer) return;
      const m = PlanimeterEngine.measure(this.vertices, this.closed, this.save.unit, this.save.precision);
      if (ui.inspStatus) {
        ui.inspStatus.textContent = m.validation.label;
        ui.inspStatus.className = `insp-badge ${m.validation.badgeClass}`;
      }
      if (ui.inspReason) ui.inspReason.textContent = m.validation.reason;
      if (ui.inspArea) ui.inspArea.textContent = m.areaText;
      if (ui.inspPerim) ui.inspPerim.textContent = m.perimText;
      if (ui.inspWinding) ui.inspWinding.textContent = m.windingLabel;
      if (ui.inspCentroid) {
        ui.inspCentroid.textContent = m.verticesCount >= 1
          ? `(${PlanimeterEngine.formatNumber(m.centroid.x, 1)}, ${PlanimeterEngine.formatNumber(m.centroid.y, 1)})`
          : '—';
      }
      if (ui.inspBounds) ui.inspBounds.textContent = m.boundsText;
      if (ui.inspCompact) {
        ui.inspCompact.textContent = (m.verticesCount >= 3 && m.absAreaGrid > 1e-4)
          ? m.compactness.toFixed(2)
          : '—';
      }
      if (ui.inspShoelace) {
        const xy = PlanimeterEngine.formatNumber(m.shoelace.sumXY * m.unit.areaScale, Math.min(1, this.save.precision));
        const yx = PlanimeterEngine.formatNumber(m.shoelace.sumYX * m.unit.areaScale, Math.min(1, this.save.precision));
        ui.inspShoelace.textContent = `½(${xy} − ${yx}) = ${m.areaText}`;
      }
    }

    syncMarimbaTelemetry() {
      if (!this.marimba) return;
      const k = this.marimba.getSelectedKey();
      if (!k) return;
      if (this.ui.msNote) this.ui.msNote.textContent = k.note;
      if (this.ui.msFreq) this.ui.msFreq.textContent = `${k.freq.toFixed(2)} Hz`;
      if (this.ui.msWave) this.ui.msWave.textContent = `λ ${k.wavelengthCm.toFixed(1)} cm`;
    }

    setMode(newMode) {
      if (newMode !== 'LEVEL_COMPLETE' && newMode !== 'FINAL_VICTORY') {
        this.cancelPendingWin();
      }
      if (this.marimba) this.marimba.cancelSequences();
      this.prevMode = this.mode;
      this.mode = newMode;

      const s = this.ui;
      const inMenuChrome =
        newMode === 'MENU' ||
        newMode === 'LEVEL_SELECT' ||
        newMode === 'INSTRUCTIONS' ||
        newMode === 'SETTINGS';
      const showBoardHud =
        newMode === 'PLAYING' ||
        newMode === 'FREEPLAY' ||
        newMode === 'PAUSED' ||
        newMode === 'LEVEL_COMPLETE' ||
        newMode === 'FINAL_VICTORY' ||
        newMode === 'GAME_OVER' ||
        newMode === 'FAILED' ||
        newMode === 'MARIMBA';

      s.hudTop.classList.toggle('hidden', !showBoardHud);
      s.hudBottom.classList.toggle('hidden', !showBoardHud);
      if (s.cameraDock) s.cameraDock.classList.toggle('hidden', newMode !== 'PLAYING' && newMode !== 'FREEPLAY');
      if (s.mobileActionBar) s.mobileActionBar.classList.toggle('hidden', newMode !== 'PLAYING' && newMode !== 'FREEPLAY');
      if (s.marimbaStudioBar) s.marimbaStudioBar.classList.toggle('hidden', newMode !== 'MARIMBA');
      if (s.marimbaDrawer && newMode !== 'PLAYING' && newMode !== 'FREEPLAY') {
        s.marimbaDrawer.classList.add('hidden');
        if (s.btnHudMarimba) s.btnHudMarimba.classList.remove('active');
      }
      if (s.inspectorDrawer && newMode !== 'PLAYING' && newMode !== 'FREEPLAY') {
        s.inspectorDrawer.classList.add('hidden');
        if (s.btnHudInspector) s.btnHudInspector.classList.remove('active');
      }
      if (s.missionCard) s.missionCard.classList.toggle('hidden', newMode !== 'PLAYING');
      if (s.tutorialBanner && newMode !== 'PLAYING') s.tutorialBanner.classList.add('hidden');
      if (newMode !== 'PLAYING') {
        clearTimeout(this.phaseBannerTimer);
        if (s.phaseBanner) s.phaseBanner.classList.add('hidden');
      }
      s.freeplayBar.classList.toggle('hidden', newMode !== 'FREEPLAY');
      s.overlayMenu.classList.toggle('hidden', newMode !== 'MENU');
      s.overlayLevels.classList.toggle('hidden', newMode !== 'LEVEL_SELECT');
      s.overlayInstructions.classList.toggle('hidden', newMode !== 'INSTRUCTIONS');
      s.overlaySettings.classList.toggle('hidden', newMode !== 'SETTINGS');
      s.overlayPause.classList.toggle('hidden', newMode !== 'PAUSED');
      if (s.overlayFailed) s.overlayFailed.classList.toggle('hidden', newMode !== 'GAME_OVER' && newMode !== 'FAILED');
      if (s.overlayFinalVictory) s.overlayFinalVictory.classList.toggle('hidden', newMode !== 'FINAL_VICTORY');
      s.overlayComplete.classList.toggle('hidden', newMode !== 'LEVEL_COMPLETE');

      // Sync visual states of HUD pause/resume, help, and settings controls
      if (s.btnPause) {
        const paused = newMode === 'PAUSED';
        s.btnPause.classList.toggle('active', paused);
        s.btnPause.title = paused ? 'Resume (Esc)' : 'Pause (Esc)';
        s.btnPause.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
        if (s.iconPause) s.iconPause.classList.toggle('hidden', paused);
        if (s.iconResume) s.iconResume.classList.toggle('hidden', !paused);
      }
      if (s.btnHudHelp) s.btnHudHelp.classList.toggle('active', newMode === 'INSTRUCTIONS');
      if (s.btnHudSettings) s.btnHudSettings.classList.toggle('active', newMode === 'SETTINGS');

      if (this.audio && this.audio.setMusicDucked) {
        this.audio.setMusicDucked(newMode === 'PAUSED' || newMode === 'GAME_OVER' || newMode === 'FAILED');
      }
      if (inMenuChrome) {
        s.hintBanner.classList.add('hidden');
      }
      if (newMode === 'MENU') {
        this.syncMenuSummary();
      }
      if (newMode === 'LEVEL_SELECT') {
        this.renderLevelSelectGrid();
      }
      if (newMode === 'SETTINGS') {
        this.syncSettingsUI();
      }
      this.syncHUD();
    }

    /** Clones a level or phase object so moving targets oscillate safely without mutating frozen config */
    instantiatePhase(baseLevel, phaseIndex = 0) {
      const hasPhases = Array.isArray(baseLevel.phases) && baseLevel.phases.length > 0;
      const src = hasPhases ? baseLevel.phases[MathUtil.clamp(phaseIndex, 0, baseLevel.phases.length - 1)] : baseLevel;
      const activeBars = (src.bars || []).map(b => ({
        ...b,
        motion: b.motion ? { ...b.motion } : null
      }));
      return {
        ...baseLevel,
        shapeType: src.label || baseLevel.shapeType,
        tolerance: typeof src.tolerance === 'number' ? src.tolerance : baseLevel.tolerance,
        missionText: src.missionText || baseLevel.missionText,
        targetArea: src.targetArea,
        parPerimeter: src.parPerimeter,
        L1: src.L1,
        L2: src.L2,
        poles: src.poles,
        defaultPole: src.defaultPole || 0,
        bars: activeBars,
        dampeners: src.dampeners || [],
        phaseTitle: src.title || baseLevel.title
      };
    }

    showPhaseBanner(eyebrow, title) {
      if (!this.ui.phaseBanner) return;
      if (this.ui.pbEyebrow) this.ui.pbEyebrow.textContent = eyebrow;
      if (this.ui.pbTitle) this.ui.pbTitle.textContent = title;
      this.ui.phaseBanner.classList.remove('hidden');
      clearTimeout(this.phaseBannerTimer);
      this.phaseBannerTimer = setTimeout(() => {
        if (this.ui.phaseBanner) this.ui.phaseBanner.classList.add('hidden');
      }, 2200);
    }

    startLevel(index) {
      this.levelIndex = MathUtil.clamp(index, 0, LevelLibrary.length - 1);
      this.baseLevel = LevelLibrary[this.levelIndex];
      this.save.lastPlayedIndex = this.levelIndex;
      this.persistSave();
      this.phaseIndex = 0;
      this.totalPhases = Array.isArray(this.baseLevel.phases) ? this.baseLevel.phases.length : 1;
      const baseMaxAtt = typeof this.baseLevel.maxAttempts === 'number' ? this.baseLevel.maxAttempts : 0;
      const diffSpec = this.getDifficultySpec();
      this.maxAttempts = baseMaxAtt > 0 ? Math.max(3, baseMaxAtt + diffSpec.attDelta) : 0;
      this.attemptsLeft = this.maxAttempts;
      this._lastAttKey = '';
      this.lastFailReason = '';
      this.motionTime = 0;
      this.level = this.instantiatePhase(this.baseLevel, 0);
      this.poleIndex = this.level.defaultPole || 0;
      const pole = this.level.poles[this.poleIndex];
      this.polePos = { x: pole.x, y: pole.y };
      this.L1 = this.level.L1;
      this.L2 = this.level.L2;
      this.vertices = [];
      this.closed = false;
      this.tracerTrail = [];
      this.undoCount = 0;
      this.mistakes = 0;
      this.chordAuditioned = false;
      this.marimbaSuccessCount = 0;
      this.marimbaErrorCount = 0;
      this.levelElapsedSec = 0;
      this._lastTimerText = '';
      if (this.scoreAnimRaf) {
        cancelAnimationFrame(this.scoreAnimRaf);
        this.scoreAnimRaf = null;
      }
      if (this.ui.gaugeTimer) this.ui.gaugeTimer.classList.remove('timer-warn', 'timer-crit');
      if (this.ui.mcTimer) this.ui.mcTimer.classList.remove('timer-warn', 'timer-crit');
      this.tutorialActive = (this.level.id === 1);
      this.tutorialStep = 0;
      this.tutorialDismissed = false;
      this.tutorialGuidePath = [
        { x: 4, y: 2 }, { x: 7, y: 2 }, { x: 7, y: 5 }, { x: 4, y: 5 }
      ];
      this.activeBars = new Set();
      this.selectedVertex = -1;
      this.hoverVertex = -1;
      this.hoverMidpoint = null;
      this.blockedDampener = null;
      this.blockedFlash = 0;
      this.movingPoleMode = false;
      if (this.ui.mcFeedback) this.ui.mcFeedback.classList.add('hidden');
      if (this.ui.phaseBanner) this.ui.phaseBanner.classList.add('hidden');
      this.wheelAngle = 0;
      this.displayArea = 0;
      this.lastTickUnit = 0;
      this.cancelPendingWin();
      this.fx.reset();
      this.stopBoundarySweep();
      if (this.onResetView) this.onResetView();
      if (this.marimba) {
        this.marimba.setTargetNotes(this.level.bars.map(b => b.note));
        this.marimba.setLitNotes([]);
      }
      this.ui.hintBanner.classList.add('hidden');
      this.setMode('PLAYING');
      if (this.tutorialActive && this.ui.marimbaDrawer) {
        this.ui.marimbaDrawer.classList.remove('hidden');
        if (this.ui.btnHudMarimba) this.ui.btnHudMarimba.classList.add('active');
      }
      if (this.totalPhases > 1) {
        this.showPhaseBanner(`FOLIO ${Config.ROMAN[this.levelIndex]} · ${this.totalPhases} PHASES`, this.level.phaseTitle);
      }
      this.syncTutorial();
      this.ui.footerStatus.textContent =
        this.level.poles.length > 1
          ? 'Tip: Click brass pole sockets (or press P) to reposition the anchor.'
          : 'Select a starting brass peg to begin tracing.';
    }

    startFreeplay() {
      this.cancelPendingWin();
      this.baseLevel = null;
      this.phaseIndex = 0;
      this.totalPhases = 1;
      this.maxAttempts = 0;
      this.attemptsLeft = 0;
      this.levelElapsedSec = 0;
      this.tutorialActive = false;
      this.level = {
        id: 0,
        title: 'Freeplay Lab',
        targetArea: 0,
        parPerimeter: 0,
        poles: this.freeplayPoles,
        bars: FREEPLAY_BARS,
        dampeners: [],
        hint: 'Trace any closed loop to measure its exact Green\'s Theorem signed area, or click bars directly to play!'
      };
      this.poleIndex = 0;
      this.polePos = { x: this.freeplayPoles[0].x, y: this.freeplayPoles[0].y };
      this.L1 = parseFloat(this.ui.sliderL1.value) || 7;
      this.L2 = parseFloat(this.ui.sliderL2.value) || 6.5;
      this.vertices = [];
      this.closed = false;
      this.tracerTrail = [];
      this.activeBars = new Set();
      this.movingPoleMode = false;
      this.fx.reset();
      this.stopBoundarySweep();
      if (this.onResetView) this.onResetView();
      if (this.marimba) {
        this.marimba.setTargetNotes([]);
        this.marimba.setLitNotes([]);
      }
      this.ui.hintBanner.classList.add('hidden');
      this.setMode('FREEPLAY');
      this.ui.footerStatus.textContent = 'Freeplay: Tap rosewood bars to jam, or trace loops to measure area.';
    }

    togglePause() {
      if (this.mode === 'PLAYING' || this.mode === 'FREEPLAY') {
        this.resumeTarget = this.mode;
        this.setMode('PAUSED');
      } else if (this.mode === 'PAUSED') {
        this.setMode(this.resumeTarget || 'PLAYING');
      }
    }

    toggleHint() {
      if (this.mode !== 'PLAYING' && this.mode !== 'FREEPLAY') return;
      const hidden = this.ui.hintBanner.classList.contains('hidden');
      if (hidden) {
        this.ui.hintText.textContent = this.level.hint;
        this.ui.hintBanner.classList.remove('hidden');
        this.ui.btnHint.classList.add('active');
      } else {
        this.ui.hintBanner.classList.add('hidden');
        this.ui.btnHint.classList.remove('active');
      }
    }

    toggleMute() {
      this.save.muted = !this.save.muted;
      this.audio.setMuted(this.save.muted);
      this.persistSave();
      this.syncMuteUI();
      this.syncSettingsUI();
    }

    syncMuteUI() {
      this.ui.iconSoundOn.classList.toggle('hidden', this.save.muted);
      this.ui.iconSoundOff.classList.toggle('hidden', !this.save.muted);
      this.ui.btnMute.classList.toggle('active', !this.save.muted);
      this.ui.btnMute.classList.toggle('is-muted', !!this.save.muted);
      this.ui.btnMute.title = this.save.muted ? 'Sound Muted — Click to Unmute (M)' : 'Sound Active — Click to Mute (M)';
    }

    switchPole(targetIndex = null) {
      if (this.mode !== 'PLAYING' && this.mode !== 'FREEPLAY') return;
      const poles = this.getActivePoles();
      if (!poles || poles.length <= 1) {
        this.fx.spawnLabel(this.polePos.x, this.polePos.y, '1 socket', '#e5c17b', 0.9);
        return;
      }
      const next = targetIndex !== null ? targetIndex : (this.poleIndex + 1) % poles.length;
      if (next === this.poleIndex) return;
      this.poleIndex = next;
      this.polePos = { x: poles[next].x, y: poles[next].y };
      // Clear current trace since switching anchor resets measurement reference
      if (this.vertices.length > 0) {
        this.cancelPendingWin();
        this.vertices = [];
        this.closed = false;
        this.selectedVertex = -1;
        this.hoverVertex = -1;
        this.hoverMidpoint = null;
        this.activeBars.clear();
      }
      this.audio.playPoleClack();
      this.fx.spawnRipple(this.polePos.x, this.polePos.y, '#f6d88a', 1.2);
      this.fx.spawnLabel(this.polePos.x, this.polePos.y, `Pole ${poles[next].id}`, '#f6d88a', 0.95);
      this.ui.footerStatus.textContent = `Anchored at brass socket ${poles[next].id}.`;
      this.syncHUD();
    }

    clearLoop() {
      if (this.mode !== 'PLAYING' && this.mode !== 'FREEPLAY') return;
      this.cancelPendingWin();
      this.stopBoundarySweep();
      this.vertices = [];
      this.closed = false;
      this.tracerTrail = [];
      this.selectedVertex = -1;
      this.hoverVertex = -1;
      this.hoverMidpoint = null;
      this.blockedDampener = null;
      this.activeBars.clear();
      this.lastTickUnit = 0;
      this.winTimer = null;
      this.audio.playPoleClack();
      this.ui.footerStatus.textContent = 'Loop cleared. Pick a starting peg.';
      this.syncHUD();
    }

    recordMistake(reason) {
      if (this.mode !== 'PLAYING') return;
      this.mistakes = (this.mistakes || 0) + 1;
      this.showMissionFeedback(reason, false);
      this.syncMissionCard();
    }

    showMissionFeedback(msg, ok = false) {
      const el = this.ui.mcFeedback;
      if (!el) return;
      el.textContent = msg;
      el.classList.remove('hidden', 'ok');
      if (ok) el.classList.add('ok');
    }

    syncTutorial() {
      const ui = this.ui;
      if (!ui.tutorialBanner) return;
      if (this.mode !== 'PLAYING' || !this.tutorialActive || this.tutorialDismissed) {
        ui.tutorialBanner.classList.add('hidden');
        return;
      }

      if (this.tutorialStep === 0 && this.chordAuditioned) {
        this.tutorialStep = 1;
      }
      if (this.tutorialStep === 1 && (this.vertices.length >= 1 || (this.hoverPeg && this.hoverPeg.x === 4 && this.hoverPeg.y === 2))) {
        this.tutorialStep = 2;
      }
      if (this.tutorialStep <= 2 && this.vertices.length >= 3) {
        this.tutorialStep = 3;
      }
      if (this.tutorialStep <= 3 && this.closed) {
        this.tutorialStep = 4;
      }

      const steps = [
        {
          title: 'Step 1 of 5 · Hear the Target Note',
          desc: 'Tap the glowing <b>C4</b> key on the marimba below (or press <b>♪ Chord</b>) to hear your note.'
        },
        {
          title: 'Step 2 of 5 · Aim the Planimeter Pointer',
          desc: 'Glide your pointer to the pulsing corner peg <b>(4, 2)</b> — watch both brass arms track smoothly.'
        },
        {
          title: 'Step 3 of 5 · Trace the Square',
          desc: 'Follow the dashed blueprint corners <b>1 → 2 → 3 → 4</b> around the C4 rosewood bar.'
        },
        {
          title: 'Step 4 of 5 · Seal the Boundary',
          desc: 'Click back on gold anchor <b>1</b> (or tap <b>E4 · BND</b>) to close the loop &amp; measure area!'
        },
        {
          title: 'Step 5 of 5 · Area Verified!',
          desc: 'Tap <b>F4 · AREA</b> (or press <b>I</b>) to inspect the Shoelace breakdown as Folio II unlocks!'
        }
      ];

      const info = steps[MathUtil.clamp(this.tutorialStep, 0, steps.length - 1)];
      ui.tutorialBanner.classList.remove('hidden');
      if (ui.tutTitle) ui.tutTitle.textContent = info.title;
      if (ui.tutDesc) ui.tutDesc.innerHTML = info.desc;
      if (ui.tutSteps) {
        const dots = ui.tutSteps.querySelectorAll('.tut-dot');
        dots.forEach((d, idx) => {
          d.classList.toggle('done', idx < this.tutorialStep);
          d.classList.toggle('active', idx === this.tutorialStep);
        });
      }

      if (this.marimba) {
        if (this.tutorialStep === 0) this.marimba.selectKey('C4');
        else if (this.tutorialStep === 3) this.marimba.selectKey('E4');
        else if (this.tutorialStep === 4) this.marimba.selectKey('F4');
      }
    }

    dismissTutorial() {
      this.tutorialDismissed = true;
      if (this.ui.tutorialBanner) this.ui.tutorialBanner.classList.add('hidden');
    }

    auditionMissionChord() {
      if (!this.level || !this.level.bars) return;
      const notes = this.level.bars.map(b => b.note);
      if (!this.chordAuditioned) {
        this.marimbaSuccessCount = (this.marimbaSuccessCount || 0) + 1;
      }
      this.chordAuditioned = true;
      if (this.marimba) this.marimba.playChord(notes);
      else this.audio.playVictoryChord(notes);
      this.showMissionFeedback(`♪ Target chord: ${notes.join(' · ')}`, true);
      this.syncMissionCard();
      this.syncTutorial();
    }

    computeAccuracyPct(absArea, targetArea) {
      if (!targetArea || targetArea <= 0) return 100;
      const err = Math.abs(absArea - targetArea);
      return MathUtil.clamp(100 - (err / targetArea) * 100, 0, 100);
    }

    formatDuration(sec) {
      const total = Math.max(0, Math.floor(sec || 0));
      const m = Math.floor(total / 60);
      const s = total % 60;
      return `${m}:${String(s).padStart(2, '0')}`;
    }

    getLevelParTime() {
      if (this.baseLevel && typeof this.baseLevel.parTime === 'number') return this.baseLevel.parTime;
      const phases = this.totalPhases || 1;
      const perim = (this.level && this.level.parPerimeter) ? this.level.parPerimeter : 14;
      return Math.round(phases > 1 ? 90 : 28 + perim * 1.4);
    }

    getDifficultySpec() {
      const key = (this.save && Config.DIFFICULTY[this.save.difficulty]) ? this.save.difficulty : 'standard';
      return Config.DIFFICULTY[key];
    }

    getEffectiveTolerance(lvl = this.level) {
      const base = (lvl && typeof lvl.tolerance === 'number') ? lvl.tolerance : 0.02;
      const scaled = base * this.getDifficultySpec().tolMult;
      return Math.max(0.02, Math.round(scaled * 100) / 100);
    }

    getLevelTimeLimit() {
      if (this.mode !== 'PLAYING' || !this.baseLevel || this.baseLevel.id === 1) return 0;
      const diffSpec = this.getDifficultySpec();
      if (this.save && this.save.difficulty === 'relaxed' && (this.totalPhases || 1) === 1) return 0;
      const baseLimit = (typeof this.baseLevel.timeLimitSec === 'number')
        ? this.baseLevel.timeLimitSec
        : ((this.totalPhases || 1) > 1 ? 360 : Math.round(180 + ((this.level && this.level.parPerimeter) ? this.level.parPerimeter : 14) * 3.0));
      return Math.round(baseLimit * diffSpec.timeMult);
    }

    triggerGameOver(kind, title, note) {
      this.cancelPendingWin();
      this.stopBoundarySweep();
      this.audio.playCommandError();
      const ui = this.ui;
      const eyebrowMap = {
        ATTEMPTS: 'EXHAUSTED ATTEMPTS',
        TIMEOUT: 'CHALLENGE TIMEOUT',
        MEASUREMENT: 'MEASUREMENT ERROR'
      };
      if (ui.failEyebrow) ui.failEyebrow.textContent = eyebrowMap[kind] || 'CALIBRATION FAILED';
      if (ui.failTitle) ui.failTitle.textContent = title;
      if (ui.failNote) ui.failNote.textContent = note;
      const m = this.getCurrentMetrics();
      if (ui.failStatArea) {
        ui.failStatArea.textContent = this.vertices.length >= 3
          ? PlanimeterEngine.formatArea(m.absArea, this.save.unit, this.save.precision)
          : '—';
      }
      if (ui.failStatTime) ui.failStatTime.textContent = this.formatDuration(this.levelElapsedSec || 0);
      if (ui.failStatMistakes) ui.failStatMistakes.textContent = String(this.mistakes || 0);
      this.setMode('GAME_OVER');
    }

    computePerformanceGrade(accuracyPct, marimbaRatio, timeRatio, mistakes, parBonus) {
      const cleanRatio = MathUtil.clamp(1 - (mistakes || 0) * 0.22, 0, 1);
      const idx = accuracyPct * 0.42 + (marimbaRatio * 100) * 0.20 + (timeRatio * 100) * 0.18 + (cleanRatio * 100) * 0.14 + (parBonus ? 6 : 0);
      if (idx >= 95 && mistakes === 0) return { grade: 'S+', cls: 'grade-sp', label: 'Virtuoso Laureate' };
      if (idx >= 88) return { grade: 'S',  cls: 'grade-s',  label: 'Master Planimetrist' };
      if (idx >= 77) return { grade: 'A',  cls: 'grade-a',  label: 'Precision Scholar' };
      if (idx >= 64) return { grade: 'B',  cls: 'grade-b',  label: 'Lab Apprentice' };
      return { grade: 'C', cls: 'grade-c', label: 'Calibration Pass' };
    }

    animateScoreResults(targetScore, bars) {
      if (this.scoreAnimRaf) {
        cancelAnimationFrame(this.scoreAnimRaf);
        this.scoreAnimRaf = null;
      }
      const el = this.ui.statScore;
      const reduced = !!(this.save && this.save.reducedMotion);
      if (el) {
        if (reduced) {
          el.textContent = targetScore.toLocaleString();
        } else {
          const start = performance.now();
          const dur = 820;
          const step = now => {
            const t = MathUtil.clamp((now - start) / dur, 0, 1);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = Math.round(targetScore * eased).toLocaleString();
            if (t < 1) {
              this.scoreAnimRaf = requestAnimationFrame(step);
            } else {
              el.textContent = targetScore.toLocaleString();
              this.scoreAnimRaf = null;
            }
          };
          el.textContent = '0';
          this.scoreAnimRaf = requestAnimationFrame(step);
        }
      }
      bars.forEach((b, idx) => {
        if (!b.fill) return;
        const pct = MathUtil.clamp(Math.round(b.pct), 0, 100);
        if (reduced) {
          b.fill.style.width = `${pct}%`;
        } else {
          b.fill.style.width = '0%';
          setTimeout(() => {
            if (b.fill) b.fill.style.width = `${pct}%`;
          }, 90 + idx * 85);
        }
      });
    }

    syncMissionCard() {
      const ui = this.ui;
      if (this.mode !== 'PLAYING' || !ui.missionCard) return;
      const lvl = this.level;
      const tol = this.getEffectiveTolerance(lvl);
      const unitCode = this.save ? this.save.unit : 'u';
      const prec = this.save ? this.save.precision : 2;

      if (ui.mcChallengeBar) {
        const showBar = this.totalPhases > 1 || this.maxAttempts > 0;
        ui.mcChallengeBar.classList.toggle('hidden', !showBar);
        if (showBar) {
          if (ui.mcPhasePill) {
            ui.mcPhasePill.textContent = `PHASE ${(this.phaseIndex || 0) + 1} / ${this.totalPhases || 1}`;
          }
          if (ui.mcAttemptsPips && this.maxAttempts > 0) {
            const attKey = `${this.attemptsLeft}/${this.maxAttempts}`;
            if (this._lastAttKey !== attKey) {
              this._lastAttKey = attKey;
              let pips = '';
              for (let i = 0; i < this.maxAttempts; i++) {
                const alive = i < this.attemptsLeft;
                const warn = alive && this.attemptsLeft === 1;
                pips += `<span class="att-pip${alive ? (warn ? ' warn' : '') : ' used'}"></span>`;
              }
              ui.mcAttemptsPips.innerHTML = pips;
            }
          }
        }
      }

      if (ui.mcShapeBadge) ui.mcShapeBadge.textContent = lvl.shapeType || 'POLYGON';
      if (ui.mcTol) {
        ui.mcTol.textContent = tol <= 0.03
          ? 'EXACT'
          : `±${PlanimeterEngine.formatArea(tol, unitCode, Math.min(2, Math.max(1, prec)))}`;
      }
      if (ui.mcBrief) ui.mcBrief.textContent = lvl.missionText || lvl.hint;

      const m = this.getCurrentMetrics();
      const hasArea = this.vertices.length >= 3;
      const boundaryDone = this.closed && m.absArea > 1e-4;
      const areaOk = hasArea && Math.abs(m.absArea - lvl.targetArea) <= tol;
      const allBarsDone = lvl.bars.every(b => this.activeBars.has(b.id));
      const chordDone = !!this.chordAuditioned;

      const acc = hasArea ? this.computeAccuracyPct(m.absArea, lvl.targetArea) : null;
      if (ui.mcAccuracy) {
        ui.mcAccuracy.textContent = acc !== null ? `${acc.toFixed(acc === 100 ? 0 : 1)}%` : '—';
        ui.mcAccuracy.className = 'mc-acc';
        if (acc !== null) {
          ui.mcAccuracy.classList.add(acc >= 98 ? 'acc-good' : acc >= 80 ? 'acc-mid' : 'acc-low');
        }
      }

      if (ui.chkBoundary) ui.chkBoundary.classList.toggle('done', boundaryDone);
      if (ui.chkArea) ui.chkArea.classList.toggle('done', boundaryDone && areaOk);
      if (ui.chkAreaLbl) {
        const tgtStr = PlanimeterEngine.formatArea(lvl.targetArea, unitCode, Math.min(1, prec));
        if (!hasArea) {
          ui.chkAreaLbl.textContent = `Target area ${tgtStr}`;
        } else {
          const diff = m.absArea - lvl.targetArea;
          const dStr = Math.abs(diff) <= tol
            ? 'IN SPEC'
            : `${diff > 0 ? '+' : '−'}${PlanimeterEngine.formatArea(Math.abs(diff), unitCode, Math.min(1, prec), false)}`;
          ui.chkAreaLbl.textContent = `Area ${tgtStr} (${dStr})`;
        }
      }
      if (ui.chkBars) ui.chkBars.classList.toggle('done', allBarsDone);
      if (ui.chkBarsLbl) {
        const litCount = lvl.bars.filter(b => this.activeBars.has(b.id)).length;
        ui.chkBarsLbl.textContent = `Chimes ${litCount}/${lvl.bars.length} (${lvl.bars.map(b => b.note).join(' ')})`;
      }
      if (ui.chkChord) ui.chkChord.classList.toggle('done', chordDone);

      if (ui.mcMistakes) {
        ui.mcMistakes.innerHTML = `Mistakes: <strong>${this.mistakes || 0}</strong>`;
        ui.mcMistakes.classList.toggle('has-err', (this.mistakes || 0) > 0);
      }

      const prog =
        (boundaryDone ? 25 : Math.min(18, this.vertices.length * 5)) +
        (areaOk ? (boundaryDone ? 35 : 20) : 0) +
        (lvl.bars.length ? (lvl.bars.filter(b => this.activeBars.has(b.id)).length / lvl.bars.length) * 30 : 30) +
        (chordDone ? 10 : 0);
      if (ui.mcProgressFill) ui.mcProgressFill.style.width = `${Math.min(100, Math.round(prog))}%`;
    }

    flashBlocked(check, gx, gy) {
      this.audio.playMuteThud();
      this.fx.shake(5, 0.16);
      this.blockedDampener = check.dampener || null;
      this.blockedFlash = 1.0;
      this.fx.spawnErrorBurst(gx, gy);
      this.fx.spawnLabel(gx, gy, check.reason, '#ff9885', 0.95);
      this.ui.footerStatus.textContent = check.reason;
      this.recordMistake(check.reason);
    }

    validateVertexMove(idx, target) {
      const n = this.vertices.length;
      if (idx < 0 || idx >= n) return { ok: false, reason: 'No vertex' };
      const reach = CollisionSystem.isPointInReach(target, this.polePos, this.L1, this.L2);
      if (!reach.ok) return reach;
      const damp = this.getActiveDampeners();
      const prevIdx = idx > 0 ? idx - 1 : (this.closed ? n - 1 : -1);
      const nextIdx = idx < n - 1 ? idx + 1 : (this.closed ? 0 : -1);
      if (prevIdx >= 0 && prevIdx !== idx) {
        const c1 = CollisionSystem.validateSegment(this.vertices[prevIdx], target, this.polePos, this.L1, this.L2, damp);
        if (!c1.ok) return c1;
      }
      if (nextIdx >= 0 && nextIdx !== idx) {
        const c2 = CollisionSystem.validateSegment(target, this.vertices[nextIdx], this.polePos, this.L1, this.L2, damp);
        if (!c2.ok) return c2;
      }
      return { ok: true, reason: '' };
    }

    moveVertex(idx, target, finalize = false) {
      const n = this.vertices.length;
      if (idx < 0 || idx >= n) return false;
      const cur = this.vertices[idx];
      if (cur.x === target.x && cur.y === target.y) return true;
      const check = this.validateVertexMove(idx, target);
      if (!check.ok) {
        this.flashBlocked(check, target.x, target.y);
        return false;
      }
      this.cancelPendingWin();
      this.vertices[idx] = { x: target.x, y: target.y };
      this.selectedVertex = idx;
      this.recomputeActiveBars(true);
      this.audio.playPeg(idx);
      this.fx.spawnRipple(target.x, target.y, '#4fd1c5', 0.55);
      if (this.closed && finalize) {
        this.onLoopClosed();
      } else if (this.closed) {
        const m = this.getCurrentMetrics();
        this.ui.footerStatus.textContent = `Editing P${idx + 1} (${target.x}, ${target.y}) · Area ${MathUtil.formatArea(m.absArea)} u²`;
      }
      this.syncHUD();
      return true;
    }

    insertVertexAtEdge(edgeIndex, gx, gy) {
      const n = this.vertices.length;
      if (edgeIndex < 0 || edgeIndex >= n) return -1;
      const snap = {
        x: MathUtil.clamp(Math.round(gx), 0, Config.GRID_COLS),
        y: MathUtil.clamp(Math.round(gy), 0, Config.GRID_ROWS)
      };
      const a = this.vertices[edgeIndex];
      const b = this.vertices[(edgeIndex + 1) % n];
      const damp = this.getActiveDampeners();
      const c1 = CollisionSystem.validateSegment(a, snap, this.polePos, this.L1, this.L2, damp);
      const c2 = CollisionSystem.validateSegment(snap, b, this.polePos, this.L1, this.L2, damp);
      if (!c1.ok || !c2.ok) {
        this.flashBlocked(!c1.ok ? c1 : c2, snap.x, snap.y);
        return -1;
      }
      this.cancelPendingWin();
      const insertIdx = edgeIndex + 1;
      this.vertices.splice(insertIdx, 0, snap);
      this.selectedVertex = insertIdx;
      this.recomputeActiveBars(true);
      this.audio.playPeg(insertIdx);
      this.fx.spawnRipple(snap.x, snap.y, '#4fd1c5', 0.72);
      this.ui.footerStatus.textContent = `Inserted anchor P${insertIdx + 1} at (${snap.x}, ${snap.y}) — drag or press Arrows to shape.`;
      this.syncHUD();
      return insertIdx;
    }

    deleteSelectedVertex() {
      const idx = this.selectedVertex;
      const minVerts = this.closed ? 3 : 1;
      if (idx < 0 || idx >= this.vertices.length) return false;
      if (this.vertices.length <= minVerts) {
        this.fx.spawnLabel(this.vertices[idx].x, this.vertices[idx].y, this.closed ? 'Need 3+ anchors' : 'Use R to clear', '#ffe6a3', 0.88);
        return false;
      }
      if (this.vertices.length >= 3) {
        const n = this.vertices.length;
        const prev = this.vertices[(idx - 1 + n) % n];
        const next = this.vertices[(idx + 1) % n];
        if (this.closed || (idx > 0 && idx < n - 1)) {
          const check = CollisionSystem.validateSegment(prev, next, this.polePos, this.L1, this.L2, this.getActiveDampeners());
          if (!check.ok) {
            this.flashBlocked(check, prev.x, prev.y);
            return false;
          }
        }
      }
      this.cancelPendingWin();
      const removed = this.vertices.splice(idx, 1)[0];
      this.selectedVertex = this.vertices.length ? Math.min(idx, this.vertices.length - 1) : -1;
      this.recomputeActiveBars(true);
      this.audio.playPeg(0);
      this.fx.spawnRipple(removed.x, removed.y, '#e56d57', 0.65);
      this.ui.footerStatus.textContent = `Removed anchor (${removed.x}, ${removed.y}).`;
      this.syncHUD();
      return true;
    }

    cycleSelectedVertex(dir = 1) {
      if (!this.vertices.length) return;
      const n = this.vertices.length;
      if (this.selectedVertex < 0) this.selectedVertex = dir > 0 ? 0 : n - 1;
      else this.selectedVertex = (this.selectedVertex + dir + n) % n;
      const v = this.vertices[this.selectedVertex];
      this.cursorGrid.x = v.x;
      this.cursorGrid.y = v.y;
      this.ui.footerStatus.textContent = `Selected P${this.selectedVertex + 1} (${v.x}, ${v.y}) · Arrows to move · Del to remove.`;
    }

    undoVertex() {
      if (this.mode !== 'PLAYING' && this.mode !== 'FREEPLAY') return;
      this.cancelPendingWin();
      if (this.closed) {
        this.closed = false;
      } else if (this.vertices.length > 0) {
        this.vertices.pop();
        this.undoCount++;
      } else {
        return;
      }
      this.recomputeActiveBars(false);
      this.audio.playPeg(Math.max(0, this.vertices.length - 1));
      this.syncHUD();
    }

    /** Current signed area & perimeter */
    getCurrentMetrics() {
      const closedLoop = this.closed && this.vertices.length >= 3;
      const previewArea = this.vertices.length >= 3 ? MathUtil.polygonSignedArea(this.vertices) : 0;
      const perim = MathUtil.polygonPerimeter(this.vertices, closedLoop);
      return {
        signedArea: previewArea,
        absArea: Math.abs(previewArea),
        perimeter: perim,
        closed: closedLoop
      };
    }

    /** Projected metrics if cursor hovers over a valid peg */
    getProjectedMetrics() {
      if (this.closed || !this.hoverPeg || this.vertices.length === 0) return null;
      const last = this.vertices[this.vertices.length - 1];
      if (last.x === this.hoverPeg.x && last.y === this.hoverPeg.y) return null;
      const isClosing = this.vertices.length >= 3 &&
        this.hoverPeg.x === this.vertices[0].x &&
        this.hoverPeg.y === this.vertices[0].y;
      const pts = isClosing ? this.vertices : [...this.vertices, this.hoverPeg];
      const area = pts.length >= 3 ? MathUtil.polygonSignedArea(pts) : 0;
      const perim = MathUtil.polygonPerimeter(pts, true);
      return { signedArea: area, absArea: Math.abs(area), perimeter: perim, isClosing };
    }

    recomputeActiveBars(playAudio = true) {
      const bars = this.getActiveBarsList();
      const prev = this.activeBars;
      const next = CollisionSystem.evaluateBars(this.vertices, bars, this.closed);
      let changed = prev.size !== next.size;
      if (!changed) {
        for (const id of next) {
          if (!prev.has(id)) { changed = true; break; }
        }
      }
      if (playAudio) {
        for (const id of next) {
          if (!prev.has(id)) {
            const b = bars.find(x => x.id === id);
            if (b) {
              this.audio.playNote(b.note, 0.52);
              if (this.marimba) this.marimba.strikeNote(b.note, 0.78, 'planimeter', 0.5);
              this.fx.triggerBarVibration(b.id, 1.15);
              this.fx.spawnRipple(b.x, b.y, '#f6d88a', 1.15);
              this.fx.spawnSparks(b.x, b.y, 10, '#f6d88a');
              this.fx.spawnNoteParticles(b.x, b.y, 2, '#ffe8a3');
              this.fx.spawnLabel(b.x, b.y, b.note, '#fff0c2', 1.0);
            }
          }
        }
      }
      this.activeBars = next;
      if (changed && this.marimba) {
        const litNotes = [...next].map(id => {
          const found = bars.find(x => x.id === id);
          return found ? found.note : null;
        }).filter(Boolean);
        this.marimba.setLitNotes(litNotes);
      }
      return changed;
    }

    handlePegClick(peg) {
      if (this.mode !== 'PLAYING' && this.mode !== 'FREEPLAY') return;
      this.audio.unlock();

      // If previous loop is closed, clicking a new peg starts a fresh trace cleanly
      if (this.closed) {
        this.vertices = [];
        this.closed = false;
        this.activeBars.clear();
      }

      // Check reachability for first peg
      if (this.vertices.length === 0) {
        const reach = CollisionSystem.isPointInReach(peg, this.polePos, this.L1, this.L2);
        if (!reach.ok) {
          this.audio.playMuteThud();
          this.fx.shake(4, 0.14);
          this.fx.spawnLabel(peg.x, peg.y, reach.reason, '#e87a64', 0.92);
          this.ui.footerStatus.textContent = reach.reason;
          return;
        }
        this.vertices.push({ x: peg.x, y: peg.y });
        this.audio.playPeg(0);
        this.fx.spawnRipple(peg.x, peg.y, '#f2cf7e', 0.7);
        this.ui.footerStatus.textContent = 'Continue tracing pegs, then click the gold start peg to close.';
        this.syncHUD();
        return;
      }

      const last = this.vertices[this.vertices.length - 1];
      if (last.x === peg.x && last.y === peg.y) {
        // Clicking the last peg gently undoes it
        this.undoVertex();
        return;
      }

      // Validate segment against planimeter annulus, pole pin, and felt dampeners
      const check = CollisionSystem.validateSegment(
        last, peg, this.polePos, this.L1, this.L2, this.getActiveDampeners()
      );
      if (!check.ok) {
        this.flashBlocked(check, peg.x, peg.y);
        return;
      }

      // Closing the loop onto starting peg!
      const start = this.vertices[0];
      if (this.vertices.length >= 3 && peg.x === start.x && peg.y === start.y) {
        this.closed = true;
        this.recomputeActiveBars(true);
        this.onLoopClosed();
        this.syncHUD();
        return;
      }

      // Prevent adding duplicate consecutive vertices or revisiting start too early
      if (this.vertices.length < 3 && peg.x === start.x && peg.y === start.y) {
        this.fx.spawnLabel(peg.x, peg.y, 'Need 3+ pegs', '#f2cf7e', 0.85);
        return;
      }

      this.vertices.push({ x: peg.x, y: peg.y });
      this.audio.playPeg(this.vertices.length - 1);
      this.fx.spawnRipple(peg.x, peg.y, '#c99b49', 0.6);

      // Immediate feedback for any Strike Bars crossed by this segment!
      const bars = this.getActiveBarsList();
      for (let i = 0; i < bars.length; i++) {
        const b = bars[i];
        if ((b.type === 'strike' || b.type === 'free') && CollisionSystem.doesSegmentStrikeBar(last, peg, b)) {
          this.audio.playNote(b.note, 0.56);
          this.fx.triggerBarVibration(b.id, 1.3);
          this.fx.spawnRipple(b.x, b.y, '#49c496', 1.2);
          this.fx.spawnSparks(b.x, b.y, 10, '#f6d88a');
          this.fx.spawnNoteParticles(b.x, b.y, 2, '#72ffd0');
          this.fx.spawnLabel(b.x, b.y, b.note, '#a8f5d6', 1.0);
          this.activeBars.add(b.id);
        }
      }

      this.recomputeActiveBars(true);
      this.syncHUD();
    }

    onLoopClosed() {
      const m = this.getCurrentMetrics();
      const absA = m.absArea;
      const center = this.computeCentroid();

      if (this.mode === 'FREEPLAY') {
        const signStr = m.signedArea >= 0 ? '+' : '−';
        this.startBoundarySweep();
        this.fx.spawnLabel(center.x, center.y, `${signStr}${MathUtil.formatArea(absA)} u²`, '#f6d88a', 1.25);
        this.audio.playVictoryChord([...this.activeBars].map(id => {
          const b = FREEPLAY_BARS.find(x => x.id === id);
          return b ? b.note : 'C4';
        }));
        this.ui.footerStatus.textContent = `Measured signed area: ${signStr}${MathUtil.formatArea(absA)} u² · Perimeter ${MathUtil.formatArea(m.perimeter)}`;
        return;
      }

      const target = this.level.targetArea;
      const tol = this.getEffectiveTolerance(this.level);
      const areaMatch = Math.abs(absA - target) <= tol;
      const requiredBars = this.level.bars;
      const allBarsLit = requiredBars.every(b => this.activeBars.has(b.id));
      const accuracyPct = this.computeAccuracyPct(absA, target);

      if (areaMatch && allBarsLit) {
        // Multi-phase progression (e.g. Level 2 Harmonic Gauntlet: Phase 1 -> 2 -> 3!)
        if (this.totalPhases > 1 && this.phaseIndex < this.totalPhases - 1) {
          const finishedPhase = this.phaseIndex + 1;
          const notes = requiredBars.map(b => b.note);
          this.audio.playMeasurementComplete(notes, true);
          this.fx.spawnConfettiBurst(center.x, center.y, 26);
          this.fx.spawnLabel(center.x, center.y, `PHASE ${finishedPhase} CLEAR!`, '#a8ffe0', 1.3);

          this.phaseIndex++;
          if (this.maxAttempts > 0 && this.attemptsLeft < this.maxAttempts) {
            this.attemptsLeft = Math.min(this.maxAttempts, this.attemptsLeft + 1);
            this._lastAttKey = '';
          }
          this.level = this.instantiatePhase(this.baseLevel, this.phaseIndex);
          this.poleIndex = this.level.defaultPole || 0;
          const np = this.level.poles[this.poleIndex];
          this.polePos = { x: np.x, y: np.y };
          this.L1 = this.level.L1;
          this.L2 = this.level.L2;
          this.vertices = [];
          this.closed = false;
          this.selectedVertex = -1;
          this.hoverVertex = -1;
          this.hoverMidpoint = null;
          this.activeBars = new Set();
          this.chordAuditioned = false;
          this.stopBoundarySweep();
          if (this.marimba) {
            this.marimba.setTargetNotes(this.level.bars.map(b => b.note));
            this.marimba.setLitNotes([]);
          }
          this.showPhaseBanner(`PHASE ${finishedPhase} COMPLETE`, this.level.phaseTitle);
          this.showMissionFeedback(`✓ Advancing to ${this.level.phaseTitle}!`, true);
          this.syncHUD();
          return;
        }

        const perim = m.perimeter;
        const elapsedSec = Math.max(1, Math.round(this.levelElapsedSec || 0));
        const parTime = this.getLevelParTime();
        const barHits = requiredBars.length;
        const marimbaHits = (this.marimbaSuccessCount || 0) + barHits;
        const marimbaErrs = this.marimbaErrorCount || 0;
        const marimbaRatio = MathUtil.clamp(
          (marimbaHits / Math.max(1, marimbaHits + marimbaErrs)) * (this.chordAuditioned ? 1 : 0.85),
          0, 1
        );
        const timeRatio = MathUtil.clamp(1 - (elapsedSec - parTime * 0.5) / (parTime * 1.6), 0.15, 1);

        let stars = 1;
        if (perim <= this.level.parPerimeter + 4.0 && (this.mistakes || 0) <= 5) stars = 2;
        if (Math.abs(absA - target) <= 0.25 && perim <= this.level.parPerimeter + 1.5 && (this.mistakes || 0) <= 2) stars = 3;

        const basePts = this.totalPhases > 1 ? 1500 : 1000;
        const accPts = Math.round(accuracyPct * 5);
        const parPts = perim <= this.level.parPerimeter + 0.15 ? 250 : 0;
        const marimbaPts = Math.max(0, Math.min(250, marimbaHits * 45 - marimbaErrs * 25));
        const timePts = Math.round(300 * timeRatio);
        const attPts = this.maxAttempts > 0 ? this.attemptsLeft * 100 : 0;
        const mCount = this.mistakes || 0;
        const cleanPts = mCount === 0 ? 250 : (mCount === 1 ? 120 : -Math.min(200, (mCount - 1) * 40));
        const diffMult = this.getDifficultySpec().scoreMult;
        const totalScore = Math.max(basePts, Math.round((basePts + accPts + parPts + marimbaPts + timePts + cleanPts + attPts) * diffMult));
        const perf = this.computePerformanceGrade(accuracyPct, marimbaRatio, timeRatio, mCount, parPts > 0);

        const lvlId = this.level.id;
        const isReplay = this.isLevelCompleted(lvlId);
        const prevBest = this.save.stars[lvlId] || 0;
        const prevBestScore = this.save.bestScores[lvlId] || 0;
        const prevBestAcc = typeof this.save.bestAccuracy[lvlId] === 'number' ? this.save.bestAccuracy[lvlId] : -1;
        const prevBestPerim = typeof this.save.bestPerimeter[lvlId] === 'number' ? this.save.bestPerimeter[lvlId] : Infinity;
        const prevBestTime = typeof this.save.bestTimes[lvlId] === 'number' ? this.save.bestTimes[lvlId] : Infinity;
        const gradeOrder = { 'S+': 5, 'S': 4, 'A': 3, 'B': 2, 'C': 1 };
        const prevGrade = this.save.bestGrades[lvlId];
        const wasLockedNext = this.levelIndex < LevelLibrary.length - 1 && !this.isLevelUnlocked(this.levelIndex + 1);
        const isNewBestScore = totalScore > prevBestScore && prevBestScore > 0;
        const improvedScore = totalScore > prevBestScore;

        this.save.completed[lvlId] = true;
        this.save.replays[lvlId] = (this.save.replays[lvlId] || 0) + 1;
        if (stars > prevBest) this.save.stars[lvlId] = stars;
        if (totalScore > prevBestScore) this.save.bestScores[lvlId] = totalScore;
        if (accuracyPct > prevBestAcc) this.save.bestAccuracy[lvlId] = Math.round(accuracyPct * 10) / 10;
        if (perim < prevBestPerim) this.save.bestPerimeter[lvlId] = Math.round(perim * 100) / 100;
        if (elapsedSec < prevBestTime) this.save.bestTimes[lvlId] = elapsedSec;
        if (!prevGrade || (gradeOrder[perf.grade] || 0) > (gradeOrder[prevGrade] || 0)) {
          this.save.bestGrades[lvlId] = perf.grade;
        }
        this.persistSave();

        const newAchievements = this.evaluateAchievements({
          levelId: lvlId,
          accuracyPct,
          mistakes: mCount,
          stars,
          isReplay,
          improvedScore: isNewBestScore
        });
        this.syncMenuSummary();
        this.showMissionFeedback(`✓ Challenge complete · ${accuracyPct.toFixed(accuracyPct === 100 ? 0 : 1)}% accuracy · ${perf.grade}!`, true);

        const notes = requiredBars.map(b => b.note);
        this.audio.playVictoryChord(notes);
        if (this.marimba) {
          notes.forEach((n, i) => {
            setTimeout(() => this.marimba.strikeNote(n, 0.88, 'planimeter', 0.5), i * 95);
          });
        }
        this.fx.spawnConfettiBurst(center.x, center.y, 44);
        this.fx.spawnNoteParticles(center.x, center.y, 6, '#ffe8a3');
        this.fx.spawnRipple(center.x, center.y, '#72ffd0', 2.4);
        for (const b of requiredBars) {
          this.fx.triggerBarVibration(b.id, 1.55);
          this.fx.spawnRipple(b.x, b.y, '#f6d88a', 1.8);
          this.fx.spawnSparks(b.x, b.y, 18, '#f6d88a');
          this.fx.spawnNoteParticles(b.x, b.y, 3, '#72ffd0');
        }
        this.fx.spawnLabel(center.x, center.y, `EXACT ${target} u²!`, '#a8f5d6', 1.35);

        this.ui.completeEyebrow.textContent =
          this.level.id === 1 ? 'Tutorial Complete!' :
          (this.levelIndex === LevelLibrary.length - 1 ? 'Grand Concerto Complete!' : (isReplay ? 'Replay Complete!' : 'Folio Harmonized'));
        this.ui.completeTitle.textContent = this.level.title;
        this.ui.completeStars.innerHTML = [1, 2, 3].map(s =>
          s <= stars ? '<span class="star-on">★</span>' : '<span>★</span>'
        ).join('');
        if (this.ui.completeGradePill) {
          this.ui.completeGradePill.textContent = perf.grade;
          this.ui.completeGradePill.className = `grade-pill ${perf.cls}`;
        }
        if (this.ui.completeGradeLabel) this.ui.completeGradeLabel.textContent = perf.label;
        if (this.ui.completeUnlockBadge) {
          const showUnlock = wasLockedNext && this.levelIndex < LevelLibrary.length - 1;
          this.ui.completeUnlockBadge.classList.toggle('hidden', !showUnlock);
          if (showUnlock && this.ui.completeUnlockText) {
            this.ui.completeUnlockText.textContent = `FOLIO ${Config.ROMAN[this.levelIndex + 1]} UNLOCKED!`;
          }
        }
        if (this.ui.statNewBest) this.ui.statNewBest.classList.toggle('hidden', !improvedScore);
        if (this.ui.statScoreBreak) {
          const parts = [`Base ${basePts}`, `Acc +${accPts}`, `Marimba +${marimbaPts}`, `Time +${timePts}`];
          if (parPts) parts.push(`Par +${parPts}`);
          if (attPts) parts.push(`Left +${attPts}`);
          if (cleanPts !== 0) parts.push(`Clean ${cleanPts > 0 ? `+${cleanPts}` : cleanPts}`);
          this.ui.statScoreBreak.textContent = parts.join(' · ');
        }
        if (this.ui.statRecordMeta) {
          const bestSc = this.save.bestScores[lvlId] || totalScore;
          const bestTm = this.save.bestTimes[lvlId] || elapsedSec;
          const plays = this.save.replays[lvlId] || 1;
          this.ui.statRecordMeta.textContent =
            `Best: ${bestSc.toLocaleString()} · Best Time: ${this.formatDuration(bestTm)} · Plays: ${plays}`;
        }
        if (this.ui.sbpAccPts) this.ui.sbpAccPts.textContent = `+${accPts}`;
        if (this.ui.sbpMarimbaPts) this.ui.sbpMarimbaPts.textContent = `+${marimbaPts}`;
        if (this.ui.sbpTimePts) this.ui.sbpTimePts.textContent = `+${timePts}`;
        if (this.ui.sbpCleanPts) this.ui.sbpCleanPts.textContent = cleanPts >= 0 ? `+${cleanPts}` : `${cleanPts}`;
        if (this.ui.completeAchievements) {
          this.ui.completeAchievements.classList.toggle('hidden', newAchievements.length === 0);
          this.ui.completeAchievements.innerHTML = newAchievements.map(a =>
            `<span class="complete-ach-chip">${a.icon} ${a.title}</span>`
          ).join('');
        }
        this.ui.statArea.textContent = PlanimeterEngine.formatArea(absA, this.save.unit, this.save.precision);
        if (this.ui.statAccuracy) this.ui.statAccuracy.textContent = `${accuracyPct.toFixed(accuracyPct === 100 ? 0 : 1)}%`;
        if (this.ui.statTime) this.ui.statTime.textContent = this.formatDuration(elapsedSec);
        if (this.ui.statMistakes) this.ui.statMistakes.textContent = String(mCount);
        if (this.ui.statMarimba) this.ui.statMarimba.textContent = `${marimbaHits} hit${marimbaHits === 1 ? '' : 's'}`;
        this.ui.statLen.textContent = `${PlanimeterEngine.formatLength(perim, this.save.unit, Math.min(1, this.save.precision), false)} / ${PlanimeterEngine.formatLength(this.level.parPerimeter, this.save.unit, Math.min(1, this.save.precision), false)}`;
        this.ui.statChord.textContent = notes.join(' · ');
        this.ui.btnNextLevel.textContent =
          this.levelIndex === LevelLibrary.length - 1 ? 'Play Again' : `Play Folio ${Config.ROMAN[this.levelIndex + 1]} →`;

        this.cancelPendingWin();
        const wonLevelId = this.level.id;
        const isFinalCampaign = (this.levelIndex === LevelLibrary.length - 1);
        this.winTimer = setTimeout(() => {
          this.winTimer = null;
          if (this.mode === 'PLAYING' && this.closed && this.level.id === wonLevelId) {
            if (isFinalCampaign) {
              const ui = this.ui;
              if (ui.fvStars) {
                ui.fvStars.innerHTML = [1, 2, 3].map(s =>
                  s <= stars ? '<span class="star-on">★</span>' : '<span>★</span>'
                ).join('');
              }
              if (ui.fvTotalScore) ui.fvTotalScore.textContent = this.getTotalBestScore().toLocaleString();
              if (ui.fvRunSummary) {
                ui.fvRunSummary.textContent = `Final Folio: +${totalScore.toLocaleString()} · Grade ${perf.grade} (${this.formatDuration(elapsedSec)})`;
              }
              if (ui.fvTotalStars) ui.fvTotalStars.textContent = `${this.getTotalStars()} / ${LevelLibrary.length * 3}`;
              if (ui.fvCleared) ui.fvCleared.textContent = `${this.getCompletedCount()} / ${LevelLibrary.length}`;
              const avg = this.getAverageBestAccuracy();
              if (ui.fvAvgAcc) ui.fvAvgAcc.textContent = avg === null ? '100%' : `${avg.toFixed(avg === 100 ? 0 : 1)}%`;
              if (ui.fvAch) ui.fvAch.textContent = `${this.getUnlockedAchievementCount()} / ${Config.ACHIEVEMENTS.length}`;
              this.fx.spawnConfettiBurst(6, 3.5, 64);
              this.setMode('FINAL_VICTORY');
            } else {
              this.setMode('LEVEL_COMPLETE');
              this.animateScoreResults(totalScore, [
                { fill: this.ui.sbpAccFill,     pct: accuracyPct },
                { fill: this.ui.sbpMarimbaFill, pct: (marimbaPts / 250) * 100 },
                { fill: this.ui.sbpTimeFill,    pct: (timePts / 300) * 100 },
                { fill: this.ui.sbpCleanFill,   pct: cleanPts >= 0 ? (cleanPts / 250) * 100 : 8 }
              ]);
            }
          }
        }, 780);
      } else {
        this.audio.playIncompleteClose();
        this.fx.shake(4, 0.14);
        this.fx.spawnErrorBurst(center.x, center.y);
        if (!areaMatch && !allBarsLit) {
          const diff = MathUtil.roundClean(absA - target);
          const sign = diff > 0 ? `+${MathUtil.formatArea(diff)}` : MathUtil.formatArea(diff);
          const msg = `Area ${MathUtil.formatArea(absA)} (${sign}) & missing bar chimes — press Z or drag a corner.`;
          this.lastFailReason = `Measured ${MathUtil.formatArea(absA)} u² (needed ${target} ±${tol} u²) with missing marimba bars.`;
          this.ui.footerStatus.textContent = msg;
          this.recordMistake(`Area off by ${sign} u² & missing chime`);
          this.fx.spawnLabel(center.x, center.y, `${MathUtil.formatArea(absA)} / ${target} u²`, '#f2cf7e', 1.15);
        } else if (!areaMatch) {
          const diff = MathUtil.roundClean(absA - target);
          const sign = diff > 0 ? `+${MathUtil.formatArea(diff)}` : MathUtil.formatArea(diff);
          const msg = `Bars harmonized! Adjust area by ${sign} u² (drag an anchor or press Z).`;
          this.lastFailReason = `Measured ${MathUtil.formatArea(absA)} u² instead of ${target} ±${tol} u².`;
          this.ui.footerStatus.textContent = msg;
          this.recordMistake(`Area off by ${sign} u² (tol ±${tol})`);
          this.fx.spawnLabel(center.x, center.y, `Need ${target} u² (${sign})`, '#f2cf7e', 1.15);
        } else {
          const missing = requiredBars.filter(b => !this.activeBars.has(b.id)).map(b => b.note).join(', ');
          const msg = `Area in spec! Still need chime: ${missing}.`;
          this.lastFailReason = `Area matched ${target} u², but missed marimba bar(s): ${missing}.`;
          this.ui.footerStatus.textContent = msg;
          this.recordMistake(`Missing marimba chime: ${missing}`);
          this.fx.spawnLabel(center.x, center.y, `Miss: ${missing}`, '#e87a64', 1.1);
        }
        // Consume limited attempt on failed closed loop when maxAttempts is active!
        if (this.maxAttempts > 0) {
          this.attemptsLeft = Math.max(0, this.attemptsLeft - 1);
          this.syncMissionCard();
          if (this.attemptsLeft <= 0) {
            clearTimeout(this.failTimer);
            this.failTimer = setTimeout(() => {
              this.failTimer = null;
              if (this.mode === 'PLAYING' && this.attemptsLeft <= 0) {
                this.triggerGameOver(
                  'ATTEMPTS',
                  `${this.baseLevel.title} · Out of Attempts`,
                  this.lastFailReason || `Out of attempts during ${this.level.phaseTitle || 'this challenge'}.`
                );
              }
            }, 520);
          }
        }
      }
    }

    computeCentroid() {
      if (!this.vertices.length) return { x: 6, y: 4 };
      let sx = 0, sy = 0;
      for (const p of this.vertices) { sx += p.x; sy += p.y; }
      return { x: sx / this.vertices.length, y: sy / this.vertices.length };
    }

    startBoundarySweep() {
      if (!this.closed || this.vertices.length < 3) return false;
      this.sweepActive = true;
      this.sweepProgress = 0;
      this.sweepAccumArea = 0;
      this.sweepPrevPt = { x: this.vertices[0].x, y: this.vertices[0].y };
      this.sweepTrail = [{ x: this.vertices[0].x, y: this.vertices[0].y }];
      this.ui.footerStatus.textContent = 'Sweeping mechanical planimeter around traced boundary...';
      return true;
    }

    stopBoundarySweep() {
      if (!this.sweepActive) return;
      this.sweepActive = false;
      this.sweepTrail = [];
    }

    /** Smoothly animates tracer tip, boundary sweep traversal & spinning measuring wheel */
    update(dt) {
      if (this.blockedFlash > 0) {
        this.blockedFlash = Math.max(0, this.blockedFlash - dt * 2.2);
        if (this.blockedFlash <= 0.01) this.blockedDampener = null;
      }

      if (this.mode === 'PLAYING' || this.mode === 'FREEPLAY') {
        const lastTr = this.tracerTrail[this.tracerTrail.length - 1];
        if (!lastTr || MathUtil.dist(lastTr.x, lastTr.y, this.tracerGrid.x, this.tracerGrid.y) > 0.05) {
          this.tracerTrail.push({ x: this.tracerGrid.x, y: this.tracerGrid.y, age: 0 });
          if (this.tracerTrail.length > 22) this.tracerTrail.shift();
        }
        for (let i = this.tracerTrail.length - 1; i >= 0; i--) {
          this.tracerTrail[i].age += dt;
          if (this.tracerTrail[i].age > 0.45) this.tracerTrail.splice(i, 1);
        }
      }

      if (this.mode === 'PLAYING' && !this.winTimer) {
        this.levelElapsedSec = (this.levelElapsedSec || 0) + dt;
        const limit = this.getLevelTimeLimit();
        const remaining = limit > 0 ? Math.max(0, limit - this.levelElapsedSec) : this.levelElapsedSec;
        const timerStr = this.formatDuration(remaining);
        if (this._lastTimerText !== timerStr) {
          this._lastTimerText = timerStr;
          if (this.ui.mcTimer) this.ui.mcTimer.textContent = timerStr;
          if (this.ui.hudTimerVal) this.ui.hudTimerVal.textContent = timerStr;
          if (limit > 0) {
            const warn = remaining <= 25 && remaining > 10;
            const crit = remaining <= 10;
            if (this.ui.gaugeTimer) {
              this.ui.gaugeTimer.classList.toggle('timer-warn', warn);
              this.ui.gaugeTimer.classList.toggle('timer-crit', crit);
            }
            if (this.ui.mcTimer) {
              this.ui.mcTimer.classList.toggle('timer-warn', warn);
              this.ui.mcTimer.classList.toggle('timer-crit', crit);
            }
          }
        }
        if (limit > 0 && this.levelElapsedSec >= limit) {
          this.triggerGameOver(
            'TIMEOUT',
            `${this.baseLevel.title} · Time Expired`,
            `The ${this.formatDuration(limit)} calibration timer expired before completing the trace.`
          );
          return;
        }
      }

      // Advance moving measurement target bars smoothly using delta-time!
      if (this.mode === 'PLAYING' && this.level && this.level.bars) {
        const speedScale = (this.save && this.save.reducedMotion) ? 0.45 : 1.0;
        this.motionTime = (this.motionTime || 0) + dt * speedScale;
        let movedAny = false;
        for (let i = 0; i < this.level.bars.length; i++) {
          const b = this.level.bars[i];
          if (!b.motion) continue;
          const m = b.motion;
          const val = m.origin + Math.sin(this.motionTime * m.speed + (m.phase || 0)) * m.amp;
          if (m.axis === 'x') b.x = val; else b.y = val;
          movedAny = true;
        }
        if (movedAny && this.vertices.length >= 3) {
          if (this.recomputeActiveBars(false)) {
            this.syncMissionCard();
            this.syncHUD();
          }
        }
      }

      if (this.sweepActive && this.closed && this.vertices.length >= 3) {
        // Compute total perimeter to glide at uniform real-world stylus velocity!
        const n = this.vertices.length;
        const perim = Math.max(1, MathUtil.polygonPerimeter(this.vertices, true));
        const speed = this.save && this.save.reducedMotion ? 8.5 : 4.2; // grid units / sec
        this.sweepProgress += (dt * speed) / perim;

        if (this.sweepProgress >= 1) {
          this.sweepProgress = 1;
          this.sweepActive = false;
          this.sweepTrail = [];
          this.audio.playWheelTick(true);
        } else {
          // Interpolate point at exact arc-length fraction along closed polygon
          const targetDist = this.sweepProgress * perim;
          let acc = 0;
          let pt = this.vertices[0];
          for (let i = 0; i < n; i++) {
            const a = this.vertices[i];
            const b = this.vertices[(i + 1) % n];
            const segLen = MathUtil.dist(a.x, a.y, b.x, b.y);
            if (acc + segLen >= targetDist || i === n - 1) {
              const frac = segLen > 1e-6 ? MathUtil.clamp((targetDist - acc) / segLen, 0, 1) : 0;
              pt = { x: MathUtil.lerp(a.x, b.x, frac), y: MathUtil.lerp(a.y, b.y, frac) };
              break;
            }
            acc += segLen;
          }
          // Accumulate true incremental Green's Theorem signed area as stylus glides!
          if (this.sweepPrevPt) {
            this.sweepAccumArea += 0.5 * (this.sweepPrevPt.x * pt.y - pt.x * this.sweepPrevPt.y);
          }
          this.sweepPrevPt = pt;
          this.tracerGrid.x = pt.x;
          this.tracerGrid.y = pt.y;
          this.sweepTrail.push(pt);
          if (this.sweepTrail.length > 26) this.sweepTrail.shift();

          this.displayArea = this.sweepAccumArea;
          this.wheelAngle = this.displayArea * 1.15;
          const tickUnit = Math.floor(Math.abs(this.displayArea) + 0.05);
          if (tickUnit !== this.lastTickUnit) {
            this.audio.playWheelTick(this.displayArea >= 0);
            this.lastTickUnit = tickUnit;
          }
          return;
        }
      }

      // Smoothly move tracer tip towards snapped hover peg or cursor
      const target = (this.hoverPeg && !this.movingPoleMode) ? this.hoverPeg : this.cursorGrid;
      const k = Math.min(1, dt * 18);
      this.tracerGrid.x = MathUtil.lerp(this.tracerGrid.x, target.x, k);
      this.tracerGrid.y = MathUtil.lerp(this.tracerGrid.y, target.y, k);

      // Update measuring wheel smoothly to match accumulated signed area
      const targetArea = this.vertices.length >= 3
        ? MathUtil.polygonSignedArea(this.vertices)
        : 0;
      this.displayArea = MathUtil.lerp(this.displayArea, targetArea, Math.min(1, dt * 12));
      this.wheelAngle = this.displayArea * 1.15;

      // Subtle mechanical wheel tick every integer unit crossed
      const tickUnit = Math.floor(Math.abs(targetArea) + 0.05);
      if (this.mode === 'PLAYING' || this.mode === 'FREEPLAY') {
        if (tickUnit !== this.lastTickUnit && this.vertices.length >= 3) {
          this.audio.playWheelTick(targetArea >= 0);
          this.lastTickUnit = tickUnit;
        }
      }
    }

    syncHUD() {
      const ui = this.ui;
      const unitCode = this.save ? this.save.unit : 'u';
      const prec = this.save ? this.save.precision : 2;
      const uInfo = PlanimeterEngine.getUnit(unitCode);
      const areaUnitEl = ui.gaugeArea && ui.gaugeArea.querySelector('.gauge-unit');
      if (areaUnitEl) areaUnitEl.textContent = uInfo.areaUnit;

      if (this.mode === 'FREEPLAY') {
        ui.hudLevelNum.textContent = '∞';
        ui.hudLevelName.textContent = 'Freeplay Lab';
        const m = this.getCurrentMetrics();
        ui.hudAreaVal.textContent = `${m.signedArea >= 0 ? '' : '−'}${PlanimeterEngine.formatArea(m.absArea, unitCode, prec, false)}`;
        ui.hudAreaTarget.textContent = '∞';
        ui.gaugeArea.className = 'gauge';
        if (ui.hudAccVal) ui.hudAccVal.textContent = 'FREE';
        if (ui.gaugeAcc) ui.gaugeAcc.className = 'gauge';
        ui.hudLenVal.textContent = PlanimeterEngine.formatLength(m.perimeter, unitCode, prec, false);
        ui.hudLenPar.textContent = '∞';
        ui.gaugeLen.className = 'gauge';
        if (ui.hudScoreVal) ui.hudScoreVal.textContent = '—';
        if (ui.hudTimerVal) ui.hudTimerVal.textContent = '0:00';
        if (ui.hudProgressFill) ui.hudProgressFill.style.width = m.closed ? '100%' : '0%';
        ui.hudChimes.innerHTML = '';
        ui.btnPole.disabled = false;
        ui.btnUndo.disabled = this.vertices.length === 0;
        ui.btnClear.disabled = this.vertices.length === 0;
        if (ui.btnHudRestart) ui.btnHudRestart.disabled = true;
        this.syncInspector();
        return;
      }

      const lvl = this.level;
      ui.hudLevelNum.textContent = Config.ROMAN[lvl.id - 1] || lvl.id;
      ui.hudLevelName.textContent = lvl.title;

      const m = this.getCurrentMetrics();
      const target = lvl.targetArea;
      const tol = this.getEffectiveTolerance(lvl);
      const hasArea = this.vertices.length >= 3;
      const boundaryDone = this.closed && m.absArea > 1e-4;
      const areaOk = hasArea && Math.abs(m.absArea - target) <= tol;
      const acc = hasArea ? this.computeAccuracyPct(m.absArea, target) : null;

      ui.hudAreaVal.textContent = PlanimeterEngine.formatArea(m.absArea, unitCode, prec, false);
      ui.hudAreaTarget.textContent = PlanimeterEngine.formatArea(target, unitCode, Math.min(1, prec), false);
      ui.gaugeArea.classList.toggle('match', areaOk);
      ui.gaugeArea.classList.toggle('over', m.absArea > target + tol);

      if (ui.hudAccVal) {
        ui.hudAccVal.textContent = acc !== null ? `${acc.toFixed(acc === 100 ? 0 : 1)}%` : '—';
      }
      if (ui.gaugeAcc) {
        ui.gaugeAcc.className = 'gauge';
        if (acc !== null) {
          ui.gaugeAcc.classList.add(acc >= 98 ? 'acc-good' : acc >= 80 ? 'acc-mid' : 'acc-low');
        }
      }

      ui.hudLenVal.textContent = PlanimeterEngine.formatLength(m.perimeter, unitCode, prec, false);
      ui.hudLenPar.textContent = PlanimeterEngine.formatLength(lvl.parPerimeter, unitCode, Math.min(1, prec), false);
      ui.gaugeLen.classList.toggle('over', m.perimeter > lvl.parPerimeter + 0.15);

      if (ui.hudScoreVal) {
        const basePts = (this.totalPhases || 1) > 1 ? 1500 : 1000;
        const accPts = acc !== null ? Math.round(acc * 5) : 0;
        const marimbaPts = Math.max(0, Math.min(250, ((this.marimbaSuccessCount || 0) + this.activeBars.size) * 45 - (this.marimbaErrorCount || 0) * 25));
        const cleanPts = (this.mistakes || 0) === 0 ? 250 : ((this.mistakes || 0) === 1 ? 120 : -Math.min(200, ((this.mistakes || 0) - 1) * 40));
        const liveScore = hasArea ? Math.max(0, basePts + accPts + marimbaPts + cleanPts) : (this.save.bestScores[lvl.id] || 0);
        ui.hudScoreVal.textContent = liveScore.toLocaleString();
      }
      if (ui.hudTimerVal) {
        const limit = this.getLevelTimeLimit();
        const dispSec = limit > 0 ? Math.max(0, limit - (this.levelElapsedSec || 0)) : (this.levelElapsedSec || 0);
        ui.hudTimerVal.textContent = this.formatDuration(dispSec);
      }
      if (ui.hudProgressFill) {
        const barsTotal = Math.max(1, lvl.bars.length);
        const barsDone = lvl.bars.filter(b => this.activeBars.has(b.id)).length;
        const prog =
          (boundaryDone ? 25 : (this.vertices.length > 0 ? 10 : 0)) +
          (boundaryDone && areaOk ? 25 : 0) +
          (barsDone / barsTotal) * 35 +
          (this.chordAuditioned ? 15 : 0);
        ui.hudProgressFill.style.width = `${Math.round(MathUtil.clamp(prog, 0, 100))}%`;
      }

      const chimesKey = `${lvl.id}:${lvl.bars.map(b => `${b.id}${this.activeBars.has(b.id) ? '1' : '0'}`).join(',')}`;
      if (this._lastChimesKey !== chimesKey) {
        this._lastChimesKey = chimesKey;
        ui.hudChimes.innerHTML = lvl.bars.map(b => {
          const lit = this.activeBars.has(b.id) ? 'lit' : '';
          const sym = b.type === 'strike' ? '◆' : '●';
          return `<span class="chime-pill ${lit}" title="${b.type === 'strike' ? 'Strike bar' : 'Chamber bar'}"><span class="chime-kind">${sym}</span>${b.note}</span>`;
        }).join('');
      }

      ui.btnUndo.disabled = this.vertices.length === 0;
      ui.btnClear.disabled = this.vertices.length === 0;
      if (ui.btnHudRestart) ui.btnHudRestart.disabled = false;
      ui.btnPole.disabled = !lvl.poles || lvl.poles.length <= 1;
      if (ui.btnMobConfirm) ui.btnMobConfirm.disabled = (!this.closed && this.vertices.length < 3);
      if (ui.btnMobUndo) ui.btnMobUndo.disabled = this.vertices.length === 0;
      if (ui.btnMobClear) ui.btnMobClear.disabled = this.vertices.length === 0;
      if (ui.btnMobPole) ui.btnMobPole.disabled = !lvl.poles || lvl.poles.length <= 1;
      this.syncInspector();
      this.syncMissionCard();
      this.syncTutorial();
    }

    renderLevelSelectGrid() {
      const ui = this.ui;
      const doneCount = this.getCompletedCount();
      const totalStars = this.getTotalStars();
      const maxStars = LevelLibrary.length * 3;
      const totalScore = this.getTotalBestScore();
      const avgAcc = this.getAverageBestAccuracy();
      const achCount = this.getUnlockedAchievementCount();
      const pct = Math.round((doneCount / LevelLibrary.length) * 100);

      if (ui.totalStarsBadge) ui.totalStarsBadge.textContent = `★ ${totalStars} / ${maxStars}`;
      if (ui.catCompleted) ui.catCompleted.textContent = `${doneCount} / ${LevelLibrary.length}`;
      if (ui.catTotalScore) ui.catTotalScore.textContent = totalScore.toLocaleString();
      if (ui.catAvgAcc) ui.catAvgAcc.textContent = avgAcc === null ? '—' : `${avgAcc.toFixed(avgAcc === 100 ? 0 : 1)}%`;
      if (ui.catAchCount) ui.catAchCount.textContent = `${achCount} / ${Config.ACHIEVEMENTS.length}`;
      if (ui.catProgressFill) ui.catProgressFill.style.width = `${pct}%`;
      if (ui.tabAchCount) ui.tabAchCount.textContent = `${achCount}/${Config.ACHIEVEMENTS.length}`;
      if (ui.tabFoliosCount) ui.tabFoliosCount.textContent = `${doneCount}/${LevelLibrary.length}`;
      if (ui.btnUnlockAll) {
        ui.btnUnlockAll.textContent = this.save.unlockedAll ? 'Lock Mode' : 'Unlock All';
        ui.btnUnlockAll.classList.toggle('active', !!this.save.unlockedAll);
      }

      const showAch = this.catalogTab === 'achievements';
      if (ui.catalogHeading) ui.catalogHeading.textContent = showAch ? 'Achievements' : 'Level Selection';
      if (ui.tabFolios) {
        ui.tabFolios.classList.toggle('active', !showAch);
        ui.tabFolios.setAttribute('aria-selected', String(!showAch));
      }
      if (ui.tabAchievements) {
        ui.tabAchievements.classList.toggle('active', showAch);
        ui.tabAchievements.setAttribute('aria-selected', String(showAch));
      }
      if (ui.catalogFilters) ui.catalogFilters.classList.toggle('hidden', showAch);
      if (ui.levelsGrid) ui.levelsGrid.classList.toggle('hidden', showAch);
      if (ui.achievementsGrid) ui.achievementsGrid.classList.toggle('hidden', !showAch);

      if (showAch) {
        this.renderAchievementsGrid();
        return;
      }

      const filter = this.catalogFilter || 'all';
      if (ui.catalogFilters) {
        ui.catalogFilters.querySelectorAll('.filter-chip').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.filter === filter);
        });
      }

      const entries = LevelLibrary.map((lvl, idx) => ({
        lvl,
        idx,
        stars: this.save.stars[lvl.id] || 0,
        done: this.isLevelCompleted(lvl.id),
        unlocked: this.isLevelUnlocked(idx)
      })).filter(e => {
        if (filter === 'unlocked') return e.unlocked && !e.done;
        if (filter === 'completed') return e.done;
        if (filter === 'locked') return !e.unlocked;
        return true;
      });

      const grid = ui.levelsGrid;
      if (!entries.length) {
        grid.innerHTML = `<div class="catalog-empty">No folios match the <strong>${filter}</strong> filter yet.</div>`;
        return;
      }

      const nextPlayable = this.getNextPlayableIndex();
      grid.innerHTML = entries.map((e, visIdx) => {
        const { lvl, idx, stars, done, unlocked } = e;
        const classes = ['level-tile'];
        if (done) classes.push('completed');
        if (idx === nextPlayable && unlocked && !done) classes.push('current');
        if (!unlocked) classes.push('locked');

        const starHtml = [1, 2, 3].map(s =>
          `<span class="${s <= stars ? 'earned' : ''}">★</span>`
        ).join('');
        const statusPill = done
          ? '<span class="tile-status-pill pill-done">DONE</span>'
          : (unlocked
            ? '<span class="tile-status-pill pill-open">OPEN</span>'
            : '<span class="tile-status-pill pill-lock">LOCK</span>');
        const bestSc = this.save.bestScores[lvl.id] || 0;
        const bestAcc = this.save.bestAccuracy[lvl.id];
        const bestGr = this.save.bestGrades[lvl.id];
        const plays = this.save.replays[lvl.id] || 0;
        const hasPhases = Array.isArray(lvl.phases) && lvl.phases.length > 1;
        const recordRow = done ? `
          <div class="tile-records">
            <span class="tile-rec-chip rec-gold">BEST ${bestSc.toLocaleString()}</span>
            ${bestGr ? `<span class="tile-rec-chip rec-gold">${bestGr}</span>` : ''}
            ${typeof bestAcc === 'number' ? `<span class="tile-rec-chip">${bestAcc}%</span>` : ''}
            ${plays > 0 ? `<span class="tile-rec-chip">${plays}×</span>` : ''}
          </div>
        ` : (hasPhases ? `<div class="tile-records"><span class="tile-rec-chip rec-gold">${lvl.phases.length} PHASES</span><span class="tile-rec-chip">${lvl.maxAttempts} TRIES</span></div>` : '');
        const actionLine = !unlocked
          ? `<span>Complete Folio ${Config.ROMAN[idx - 1]}</span><span>🔒</span>`
          : (done
            ? `<span>Replay Folio</span><span>↻</span>`
            : `<span>Begin Folio</span><span>→</span>`);

        return `
          <button class="${classes.join(' ')}" style="--card-idx:${visIdx}" data-level-idx="${idx}" ${unlocked ? '' : 'disabled'}>
            <div class="level-tile-top">
              <div class="tile-num-wrap">
                <span class="tile-num">${Config.ROMAN[idx]}</span>
                ${statusPill}
              </div>
              ${unlocked ? `<span class="tile-stars">${starHtml}</span>` : `<span class="tile-lock">🔒</span>`}
            </div>
            <div class="tile-title">${lvl.title}</div>
            <div class="tile-meta">${unlocked ? `Area ${lvl.targetArea} u² · ${lvl.shapeType}` : `Sequential unlock`}</div>
            ${recordRow}
            <div class="tile-action">${actionLine}</div>
          </button>
        `;
      }).join('');

      grid.querySelectorAll('.level-tile:not(.locked)').forEach(btn => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.playPeg(2);
          this.startLevel(parseInt(btn.dataset.levelIdx, 10));
        });
      });
    }

    renderAchievementsGrid() {
      const grid = this.ui.achievementsGrid;
      if (!grid) return;
      grid.innerHTML = Config.ACHIEVEMENTS.map((ach, idx) => {
        const earned = !!this.save.achievements[ach.id];
        return `
          <div class="ach-card${earned ? ' earned' : ''}" style="--card-idx:${idx}">
            <div class="ach-icon">${ach.icon}</div>
            <div class="ach-body">
              <span class="ach-title">${ach.title}</span>
              <span class="ach-desc">${ach.desc}</span>
              <span class="ach-meta">${this.getAchievementProgress(ach)}</span>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  /* -------------------------------------------------------------------
     8. INPUT CONTROLLER — Mouse, Touch Pinch/Pan, Wheel Zoom & Keyboard
     ------------------------------------------------------------------- */
  class InputController {
    constructor(canvas, state, renderer, camera) {
      this.canvas = canvas;
      this.state = state;
      this.renderer = renderer;
      this.camera = camera;
      this.draggedLastPegKey = null;

      // Camera interaction state
      this.panMode = false;
      this.isPanning = false;
      this.panPointerId = null;
      this.lastPanScreen = { x: 0, y: 0 };
      this.activeTouches = new Map();
      this.lastPinchDist = 0;
      this.activePointerId = null;
      this.isTouchPointer = false;
      this.draggingVertexIdx = -1;
      this.vertexMovedDuringDrag = false;
      this.actionCooldowns = new Map();

      this.bindEvents();
    }

    /** Debounce / cooldown guard to prevent double-triggers or key-repeat spam */
    canTriggerAction(tag, cooldownMs = 110) {
      const now = performance.now();
      const prev = this.actionCooldowns.get(tag) || 0;
      if (now - prev < cooldownMs) return false;
      this.actionCooldowns.set(tag, now);
      return true;
    }

    setPanMode(enabled) {
      this.panMode = !!enabled;
      if (this.state.ui.btnCamPan) {
        this.state.ui.btnCamPan.classList.toggle('active', this.panMode);
      }
      if (this.state.ui.btnMobPan) {
        this.state.ui.btnMobPan.classList.toggle('active', this.panMode);
      }
      this.refreshCursor();
    }

    refreshCursor() {
      const st = this.state;
      this.canvas.classList.toggle('cursor-grabbing', this.isPanning);
      const shouldGrab = !this.isPanning && (this.panMode || (
        (st.mode === 'PLAYING' || st.mode === 'FREEPLAY') &&
        !st.hoverPeg && st.hoverPole < 0 && !st.movingPoleMode
      ));
      this.canvas.classList.toggle('cursor-grab', shouldGrab);
    }

    screenPos(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = rect.width > 0 ? (this.camera.viewW / rect.width) : 1;
      const scaleY = rect.height > 0 ? (this.camera.viewH / rect.height) : 1;
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY
      };
    }

    pointerToGrid(clientX, clientY) {
      const s = this.screenPos(clientX, clientY);
      const world = this.camera.screenToWorld(s.x, s.y);
      return worldToGrid(world.x, world.y);
    }

    updateCoordReadout(gx, gy) {
      const el = this.state.ui.camCoords;
      if (!el) return;
      el.textContent = `(${gx.toFixed(1)}, ${gy.toFixed(1)})`;
    }

    updateHover(gx, gy) {
      const st = this.state;
      st.cursorGrid.x = MathUtil.clamp(gx, -1.6, Config.GRID_COLS + 1.6);
      st.cursorGrid.y = MathUtil.clamp(gy, -1.5, Config.GRID_ROWS + 1.5);
      this.updateCoordReadout(gx, gy);

      if (st.movingPoleMode && st.mode === 'FREEPLAY') {
        st.polePos.x = MathUtil.clamp(gx, -1.3, Config.GRID_COLS + 1.3);
        st.polePos.y = MathUtil.clamp(gy, -1.2, Config.GRID_ROWS + 1.2);
        return;
      }

      const touch = !!this.isTouchPointer;
      st.hoverPole = CollisionSystem.findHitPole(gx, gy, st.getActivePoles(), touch ? 0.62 : 0.5);
      st.hoverVertex = (st.hoverPole < 0 && st.vertices.length > 0)
        ? CollisionSystem.findHitVertex(gx, gy, st.vertices, touch ? 0.58 : 0.44)
        : -1;
      st.hoverMidpoint = (st.hoverPole < 0 && st.hoverVertex < 0 && st.vertices.length >= 2)
        ? CollisionSystem.findHitMidpoint(gx, gy, st.vertices, st.closed, touch ? 0.46 : 0.34)
        : null;
      const prevHoverKey = st.hoverPeg ? `${st.hoverPeg.x},${st.hoverPeg.y}` : null;
      st.hoverPeg = st.hoverPole >= 0 ? null : CollisionSystem.findNearestPeg(gx, gy, touch ? 0.56 : 0.48);
      const nextHoverKey = st.hoverPeg ? `${st.hoverPeg.x},${st.hoverPeg.y}` : null;
      if (nextHoverKey && nextHoverKey !== prevHoverKey && st.vertices.length > 0 && !st.closed && (st.mode === 'PLAYING' || st.mode === 'FREEPLAY')) {
        const segOk = CollisionSystem.validateSegment(
          st.vertices[st.vertices.length - 1], st.hoverPeg, st.polePos, st.L1, st.L2, st.getActiveDampeners()
        ).ok;
        st.audio.playTraceHover(segOk);
      }

      if (this.draggingVertexIdx >= 0 && st.hoverPeg) {
        st.hoverStatus = st.validateVertexMove(this.draggingVertexIdx, st.hoverPeg);
      } else if (st.hoverPeg) {
        if (st.vertices.length > 0 && !st.closed) {
          const last = st.vertices[st.vertices.length - 1];
          st.hoverStatus = CollisionSystem.validateSegment(
            last, st.hoverPeg, st.polePos, st.L1, st.L2, st.getActiveDampeners()
          );
        } else {
          st.hoverStatus = CollisionSystem.isPointInReach(
            st.hoverPeg, st.polePos, st.L1, st.L2
          );
        }
      } else {
        st.hoverStatus = { ok: true, reason: '' };
      }
      this.refreshCursor();
    }

    bindEvents() {
      this.canvas.addEventListener('contextmenu', e => e.preventDefault());

      // Mouse wheel zoom anchored accurately at the pointer position
      this.canvas.addEventListener('wheel', e => {
        const st = this.state;
        if (st.mode !== 'PLAYING' && st.mode !== 'FREEPLAY') return;
        e.preventDefault();
        this.isTouchPointer = (e.pointerType === 'touch');
        const sp = this.screenPos(e.clientX, e.clientY);
        const factor = Math.exp(-e.deltaY * 0.0014);
        this.camera.zoomAt(factor, sp.x, sp.y);
      }, { passive: false });

      // Double-click empty space resets camera cleanly
      this.canvas.addEventListener('dblclick', e => {
        const st = this.state;
        if (st.mode !== 'PLAYING' && st.mode !== 'FREEPLAY') return;
        const g = this.pointerToGrid(e.clientX, e.clientY);
        if (!CollisionSystem.findNearestPeg(g.x, g.y, 0.48) &&
            CollisionSystem.findHitPole(g.x, g.y, st.getActivePoles(), 0.5) < 0) {
          this.camera.reset();
        }
      });

      this.canvas.addEventListener('pointerdown', e => {
        const st = this.state;
        // Full-size interactive 20-key Marimba Studio click / target mark
        if (st.mode === 'MARIMBA' && st.marimba) {
          st.audio.unlock();
          this.isTouchPointer = (e.pointerType === 'touch');
        const sp = this.screenPos(e.clientX, e.clientY);
          const s = this.camera.baseScale;
          const wx = (sp.x - (this.camera.viewW - Config.WORLD_W * s) * 0.5) / s;
          const wy = (sp.y - (this.camera.viewH - Config.WORLD_H * s) * 0.5) / s;
          const hit = st.marimba.hitTest(wx, wy, false);
          if (hit) {
            if (e.button === 2 || st.marimba.targetMode) {
              st.marimba.toggleTargetNote(hit.key.note);
              st.marimba.selectKey(hit.key.note);
              st.marimba.strikeNote(hit.key.note, 0.72, 'user', hit.hitRatio);
            } else {
              st.marimba.strikeNote(hit.key.note, 0.9, 'user', hit.hitRatio);
              this.lastMarimbaNote = hit.key.note;
              st.isDragging = true;
            }
            st.syncMarimbaTelemetry();
            st.fx.spawnRipple(worldToGrid(wx, wy).x, worldToGrid(wx, wy).y, '#ffe6a3', 0.85);
          }
          return;
        }
        if (st.mode !== 'PLAYING' && st.mode !== 'FREEPLAY') return;
        st.audio.unlock();

        // Guard against simultaneous conflicting mouse buttons while a drag/pan is active
        if (this.activePointerId !== null && e.pointerId !== this.activePointerId && e.pointerType !== 'touch') {
          return;
        }

        this.isTouchPointer = (e.pointerType === 'touch');
        const sp = this.screenPos(e.clientX, e.clientY);
        if (e.pointerType === 'touch') {
          this.activeTouches.set(e.pointerId, sp);
          if (this.activeTouches.size === 2) {
            const pts = [...this.activeTouches.values()];
            this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            st.isDragging = false;
            this.draggingVertexIdx = -1;
            return;
          }
        }
        this.activePointerId = e.pointerId;

        // Middle-click, Shift+Left, or Pan Tool mode pans immediately anywhere
        if (e.button === 1 || (e.button === 0 && (e.shiftKey || this.panMode))) {
          this.isPanning = true;
          this.panPointerId = e.pointerId;
          this.lastPanScreen = sp;
          this.refreshCursor();
          try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
          return;
        }

        // Cancel boundary sweep cleanly as soon as player interacts
        if (st.sweepActive) st.stopBoundarySweep();

        if (e.button === 2) {
          st.undoVertex();
          return;
        }

        const g = this.pointerToGrid(e.clientX, e.clientY);
        this.updateHover(g.x, g.y);
        if (st.tutorialActive && st.tutorialStep === 1 && st.hoverPeg && st.hoverPeg.x === 4 && st.hoverPeg.y === 2) {
          st.syncTutorial();
        }

        // Freeplay custom pole placement mode
        if (st.movingPoleMode && st.mode === 'FREEPLAY') {
          st.polePos.x = MathUtil.clamp(g.x, -1.3, Config.GRID_COLS + 1.3);
          st.polePos.y = MathUtil.clamp(g.y, -1.2, Config.GRID_ROWS + 1.2);
          st.movingPoleMode = false;
          st.ui.btnFpPole.classList.remove('active');
          st.audio.playPoleClack();
          st.fx.spawnRipple(st.polePos.x, st.polePos.y, '#f6d88a', 1.1);
          st.ui.footerStatus.textContent = 'Pole anchored! Trace any loop or tap rosewood bars.';
          return;
        }

        // Click on a brass pole socket to switch anchor
        if (st.hoverPole >= 0) {
          st.switchPole(st.hoverPole);
          return;
        }

        // Freeplay direct bar tapping when not near a peg
        if (st.mode === 'FREEPLAY' && (!st.hoverPeg || st.vertices.length === 0)) {
          const hitBar = CollisionSystem.findHitBar(g.x, g.y, FREEPLAY_BARS);
          if (hitBar && (!st.hoverPeg || st.hoverPeg.dist > 0.24)) {
            st.audio.playNote(hitBar.note, 0.65);
            st.fx.triggerBarVibration(hitBar.id, 1.5);
            st.fx.spawnRipple(hitBar.x, hitBar.y, '#f6d88a', 1.2);
            st.fx.spawnSparks(hitBar.x, hitBar.y, 12, '#f6d88a');
            st.fx.spawnLabel(hitBar.x, hitBar.y, hitBar.note, '#fff0c2', 1.05);
            return;
          }
        }

        // Click / drag midpoint `+` handle to insert a new editable anchor vertex!
        if (st.hoverMidpoint) {
          const newIdx = st.insertVertexAtEdge(st.hoverMidpoint.edgeIndex, st.hoverMidpoint.x, st.hoverMidpoint.y);
          if (newIdx >= 0) {
            this.draggingVertexIdx = newIdx;
            this.vertexMovedDuringDrag = false;
            try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
          }
          return;
        }

        // Click / drag an existing anchor vertex on a closed polygon (or Shift+click on open) to select & edit!
        if (st.hoverVertex >= 0 && (st.closed || e.shiftKey)) {
          st.selectedVertex = st.hoverVertex;
          this.draggingVertexIdx = st.hoverVertex;
          this.vertexMovedDuringDrag = false;
          const v = st.vertices[st.hoverVertex];
          st.ui.footerStatus.textContent = `Selected P${st.hoverVertex + 1} (${v.x}, ${v.y}) · Drag or Arrow keys to move · Del to remove.`;
          try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
          return;
        }

        // Click / begin drag on a grid peg
        if (st.hoverPeg) {
          st.selectedVertex = -1;
          st.isDragging = true;
          this.draggedLastPegKey = `${st.hoverPeg.x},${st.hoverPeg.y}`;
          st.handlePegClick({ x: st.hoverPeg.x, y: st.hoverPeg.y });
          try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
          return;
        }

        // Dragging on open space outside pegs/poles pans the camera smoothly!
        this.isPanning = true;
        this.panPointerId = e.pointerId;
        this.lastPanScreen = sp;
        this.refreshCursor();
        try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
      });

      this.canvas.addEventListener('pointermove', e => {
        const st = this.state;
        this.isTouchPointer = (e.pointerType === 'touch');
        const sp = this.screenPos(e.clientX, e.clientY);

        // Hover & glissando sweep across full-size Marimba Studio
        if (st.mode === 'MARIMBA' && st.marimba) {
          const s = this.camera.baseScale;
          const wx = (sp.x - (this.camera.viewW - Config.WORLD_W * s) * 0.5) / s;
          const wy = (sp.y - (this.camera.viewH - Config.WORLD_H * s) * 0.5) / s;
          const hit = st.marimba.hitTest(wx, wy, false);
          st.marimba.hoveredNote = hit ? hit.key.note : null;
          this.canvas.style.cursor = hit ? 'pointer' : 'default';
          if (st.isDragging && hit && hit.key.note !== this.lastMarimbaNote) {
            this.lastMarimbaNote = hit.key.note;
            st.marimba.strikeNote(hit.key.note, 0.8, 'user', hit.hitRatio);
            st.syncMarimbaTelemetry();
          }
          return;
        }
        this.canvas.style.cursor = '';

        // Two-finger pinch-to-zoom on touch screens
        if (e.pointerType === 'touch' && this.activeTouches.has(e.pointerId)) {
          this.activeTouches.set(e.pointerId, sp);
          if (this.activeTouches.size === 2) {
            const pts = [...this.activeTouches.values()];
            const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            const midX = (pts[0].x + pts[1].x) * 0.5;
            const midY = (pts[0].y + pts[1].y) * 0.5;
            if (this.lastPinchDist > 8) {
              this.camera.zoomAt(dist / this.lastPinchDist, midX, midY);
            }
            this.lastPinchDist = dist;
            return;
          }
        }

        // Camera drag-to-pan
        if (this.isPanning && e.pointerId === this.panPointerId) {
          const dx = sp.x - this.lastPanScreen.x;
          const dy = sp.y - this.lastPanScreen.y;
          this.lastPanScreen = sp;
          this.camera.panByScreenDelta(dx, dy);
          return;
        }

        const g = this.pointerToGrid(e.clientX, e.clientY);
        this.updateHover(g.x, g.y);
        if (st.tutorialActive && st.tutorialStep === 1 && st.hoverPeg && st.hoverPeg.x === 4 && st.hoverPeg.y === 2) {
          st.syncTutorial();
        }

        // Live anchor vertex dragging (updates shape, area, angles, wheel & chimes in real time!)
        if (this.draggingVertexIdx >= 0 && (st.mode === 'PLAYING' || st.mode === 'FREEPLAY')) {
          if (st.hoverPeg) {
            const moved = st.moveVertex(this.draggingVertexIdx, { x: st.hoverPeg.x, y: st.hoverPeg.y }, false);
            if (moved) this.vertexMovedDuringDrag = true;
          }
          return;
        }

        if (st.isDragging && !this.panMode && (st.mode === 'PLAYING' || st.mode === 'FREEPLAY') && !st.closed) {
          const dragSnap = this.isTouchPointer ? 0.42 : 0.34;
          if (st.hoverPeg && st.hoverPeg.dist <= dragSnap) {
            const key = `${st.hoverPeg.x},${st.hoverPeg.y}`;
            if (key !== this.draggedLastPegKey) {
              this.draggedLastPegKey = key;
              st.handlePegClick({ x: st.hoverPeg.x, y: st.hoverPeg.y });
            }
          }
        }
      });

      const endDrag = e => {
        if (e && e.pointerType === 'touch') {
          this.activeTouches.delete(e.pointerId);
          if (this.activeTouches.size < 2) this.lastPinchDist = 0;
        }
        if (!e || e.pointerId === this.activePointerId) {
          this.activePointerId = null;
        }
        if (this.isPanning && (!e || e.pointerId === this.panPointerId)) {
          this.isPanning = false;
          this.panPointerId = null;
          this.refreshCursor();
        }
        if (this.draggingVertexIdx >= 0) {
          if (this.vertexMovedDuringDrag && this.state.closed) {
            this.state.onLoopClosed();
          }
          this.draggingVertexIdx = -1;
          this.vertexMovedDuringDrag = false;
        }
        this.state.isDragging = false;
        this.draggedLastPegKey = null;
        this.lastMarimbaNote = null;
      };
      this.canvas.addEventListener('pointerup', endDrag);
      this.canvas.addEventListener('pointercancel', endDrag);
      window.addEventListener('blur', () => endDrag(null));

      // Keyboard navigation & shortcuts
      window.addEventListener('keydown', e => {
        const st = this.state;
        const key = e.key.toLowerCase();
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if ((tag === 'input' || tag === 'select' || tag === 'textarea') && key !== 'escape') {
          return;
        }

        // Interactive Controls Guide live key preview when Instructions is open
        if (st.mode === 'INSTRUCTIONS' && st.ui.cgLiveReadout) {
          const pretty = e.key === ' ' ? 'Space' : e.key;
          st.ui.cgLiveReadout.textContent = `Key detected: "${pretty}"`;
        }

        if (key === 'm' && !e.repeat) {
          st.toggleMute();
          return;
        }
        if (key === 'escape' && !e.repeat) {
          if (st.mode === 'PLAYING' || st.mode === 'FREEPLAY' || st.mode === 'PAUSED') {
            st.togglePause();
          } else if (st.mode === 'INSTRUCTIONS' || st.mode === 'SETTINGS' || st.mode === 'LEVEL_SELECT') {
            st.closeOverlay();
          }
          return;
        }
        if (st.mode === 'MARIMBA' && st.marimba) {
          const kbdNote = st.marimba.kbdMap.get(key);
          if (kbdNote && !e.repeat) {
            e.preventDefault();
            st.marimba.strikeNote(kbdNote, 0.88, 'user', 0.5);
            if (st.marimba.targetMode) st.marimba.toggleTargetNote(kbdNote);
            st.syncMarimbaTelemetry();
          }
          return;
        }
        if (st.mode !== 'PLAYING' && st.mode !== 'FREEPLAY') return;

        if (key === 'k' && !e.repeat && this.canTriggerAction('drawer_k', 120)) {
          st.toggleMarimbaDrawer();
          return;
        }
        if (key === 'i' && !e.repeat && this.canTriggerAction('drawer_i', 120)) {
          st.toggleInspectorDrawer();
          return;
        }
        if (key === 'q' && !e.repeat && this.canTriggerAction('audition_q', 180)) {
          st.auditionMissionChord();
          return;
        }
        if (key === 't' && !e.repeat && this.canTriggerAction('sweep_t', 180)) {
          st.startBoundarySweep();
          return;
        }
        if (key === 'c' && !e.repeat && this.canTriggerAction('confirm_c', 160)) {
          e.preventDefault();
          if (st.closed) {
            st.onLoopClosed();
          } else if (st.vertices.length >= 3) {
            st.handlePegClick({ x: st.vertices[0].x, y: st.vertices[0].y });
          } else {
            st.fx.spawnLabel(st.cursorGrid.x, st.cursorGrid.y, 'Need 3+ pegs', '#f2cf7e', 0.9);
          }
          return;
        }

        if (key === 'tab') {
          e.preventDefault();
          st.cycleSelectedVertex(e.shiftKey ? -1 : 1);
        } else if (key === 'delete' && !e.repeat) {
          e.preventDefault();
          st.deleteSelectedVertex();
        } else if ((key === 'z' || key === 'backspace') && this.canTriggerAction('undo', 70)) {
          e.preventDefault();
          if (st.selectedVertex >= 0 && st.closed) st.deleteSelectedVertex();
          else st.undoVertex();
        } else if (key === 'r' && !e.repeat && this.canTriggerAction('clear', 160)) {
          st.clearLoop();
        } else if (key === 'p' && !e.repeat && this.canTriggerAction('pole', 140)) {
          st.switchPole();
        } else if (key === 'h' && !e.repeat && this.canTriggerAction('hint', 120)) {
          st.toggleHint();
        } else if (key === 'v' && !e.repeat) {
          this.setPanMode(!this.panMode);
        } else if (key === '0' || key === 'home') {
          e.preventDefault();
          this.camera.reset();
        } else if (key === '=' || key === '+') {
          e.preventDefault();
          this.camera.zoomAt(1.18, this.camera.viewW * 0.5, this.camera.viewH * 0.5);
        } else if (key === '-' || key === '_') {
          e.preventDefault();
          this.camera.zoomAt(1 / 1.18, this.camera.viewW * 0.5, this.camera.viewH * 0.5);
        } else if (key === 'arrowleft' || key === 'a') {
          e.preventDefault();
          if (st.selectedVertex >= 0) {
            const v = st.vertices[st.selectedVertex];
            st.moveVertex(st.selectedVertex, { x: v.x - 1, y: v.y }, true);
          } else this.nudgeKeyboardPeg(-1, 0);
        } else if (key === 'arrowright' || key === 'd') {
          e.preventDefault();
          if (st.selectedVertex >= 0) {
            const v = st.vertices[st.selectedVertex];
            st.moveVertex(st.selectedVertex, { x: v.x + 1, y: v.y }, true);
          } else this.nudgeKeyboardPeg(1, 0);
        } else if (key === 'arrowup' || key === 'w') {
          e.preventDefault();
          if (st.selectedVertex >= 0) {
            const v = st.vertices[st.selectedVertex];
            st.moveVertex(st.selectedVertex, { x: v.x, y: v.y - 1 }, true);
          } else this.nudgeKeyboardPeg(0, -1);
        } else if (key === 'arrowdown' || key === 's') {
          e.preventDefault();
          if (st.selectedVertex >= 0) {
            const v = st.vertices[st.selectedVertex];
            st.moveVertex(st.selectedVertex, { x: v.x, y: v.y + 1 }, true);
          } else this.nudgeKeyboardPeg(0, 1);
        } else if ((key === ' ' || key === 'enter') && !e.repeat && this.canTriggerAction('place_kbd', 90)) {
          e.preventDefault();
          const peg = st.hoverPeg || CollisionSystem.findNearestPeg(st.cursorGrid.x, st.cursorGrid.y, 1.0);
          if (peg) st.handlePegClick({ x: peg.x, y: peg.y });
        }
      });
    }

    nudgeKeyboardPeg(dx, dy) {
      const st = this.state;
      const base = st.hoverPeg || {
        x: MathUtil.clamp(Math.round(st.cursorGrid.x), 0, Config.GRID_COLS),
        y: MathUtil.clamp(Math.round(st.cursorGrid.y), 0, Config.GRID_ROWS)
      };
      const nx = MathUtil.clamp(base.x + dx, 0, Config.GRID_COLS);
      const ny = MathUtil.clamp(base.y + dy, 0, Config.GRID_ROWS);
      this.updateHover(nx, ny);
    }
  }

  /* -------------------------------------------------------------------
     9. RENDERING SYSTEM — Procedural Textures + Brass Planimeter Art
     ------------------------------------------------------------------- */
  class RenderingSystem {
    constructor(canvas, state, fx, camera) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.state = state;
      this.fx = fx;
      this.camera = camera;

      // Responsive transform
      this.dpr = 1;
      this.viewW = Config.WORLD_W;
      this.viewH = Config.WORLD_H;

      // Offscreen procedural textures for 60fps rich laboratory craft look
      this.textures = {};
      this.constellation = this.createConstellationNodes(28);
      this.buildProceduralTextures();
    }

    createConstellationNodes(count) {
      const nodes = [];
      for (let i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * Config.WORLD_W,
          y: Math.random() * Config.WORLD_H,
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 14,
          r: 1.5 + Math.random() * 2.1,
          gold: i % 3 === 0
        });
      }
      return nodes;
    }

    buildProceduralTextures() {
      const gridStyle = (this.state && this.state.save && this.state.save.gridStyle) || 'standard';
      const gridAlpha = gridStyle === 'subtle' ? 0.08 : gridStyle === 'blueprint' ? 0.24 : 0.14;
      const subAlpha = gridStyle === 'subtle' ? 0.0 : gridStyle === 'blueprint' ? 0.08 : 0.04;

      // 1. Dark Navy Scientific Optical Plate & Drafting Frame (cached once per grid setting!)
      const pc = document.createElement('canvas');
      pc.width = Config.WORLD_W;
      pc.height = Config.WORLD_H;
      const pctx = pc.getContext('2d');

      const matX = Config.ORIGIN_X - 48;
      const matY = Config.ORIGIN_Y - 42;
      const matW = Config.GRID_COLS * Config.CELL + 96;
      const matH = Config.GRID_ROWS * Config.CELL + 84;

      // Reusable background, board, coordinate grid, dual rulers & scientific decorations
      this.drawLabBackground(pctx, Config.WORLD_W, Config.WORLD_H);
      this.drawMeasurementBoard(pctx, matX, matY, matW, matH);
      this.drawScientificDecorations(pctx, matX, matY, matW, matH);
      this.drawCoordinateGrid(pctx, Config.ORIGIN_X, Config.ORIGIN_Y, Config.GRID_COLS, Config.GRID_ROWS, Config.CELL, gridStyle, gridAlpha, subAlpha);

      // Four precision calibrated rulers framing the coordinate plate
      this.drawRuler(pctx, Config.ORIGIN_X, Config.ORIGIN_Y - 30, Config.GRID_COLS * Config.CELL, 22, 'top', Config.GRID_COLS, 'u');
      this.drawRuler(pctx, Config.ORIGIN_X, Config.ORIGIN_Y + Config.GRID_ROWS * Config.CELL + 8, Config.GRID_COLS * Config.CELL, 22, 'bottom', Config.GRID_COLS, 'u');
      this.drawRuler(pctx, Config.ORIGIN_X - 36, Config.ORIGIN_Y, Config.GRID_ROWS * Config.CELL, 26, 'left', Config.GRID_ROWS, 'u');
      this.drawRuler(pctx, Config.ORIGIN_X + Config.GRID_COLS * Config.CELL + 10, Config.ORIGIN_Y, Config.GRID_ROWS * Config.CELL, 26, 'right', Config.GRID_ROWS, 'u');

      // Four decorative brass hex-socket screws at board corners
      const screwPts = [
        [matX + 14, matY + 14],
        [matX + matW - 14, matY + 14],
        [matX + matW - 14, matY + matH - 14],
        [matX + 14, matY + matH - 14]
      ];
      for (const [sx, sy] of screwPts) {
        this.drawBrassScrew(pctx, sx, sy, 5.2);
      }

      this.textures.board = pc;

      // 2. Coral Diagonal Hatch Pattern for negative winding lobes!
      const hc = document.createElement('canvas');
      hc.width = 16;
      hc.height = 16;
      const hctx = hc.getContext('2d');
      hctx.fillStyle = 'rgba(229, 109, 87, 0.18)';
      hctx.fillRect(0, 0, 16, 16);
      hctx.strokeStyle = 'rgba(255, 138, 114, 0.48)';
      hctx.lineWidth = 1.8;
      hctx.beginPath();
      hctx.moveTo(-4, 16);
      hctx.lineTo(16, -4);
      hctx.moveTo(4, 20);
      hctx.lineTo(20, 4);
      hctx.stroke();
      this.textures.coralHatch = this.ctx.createPattern(hc, 'repeat');

      // 3. Dead-zone crimson-gold crosshatch
      const dc = document.createElement('canvas');
      dc.width = 14;
      dc.height = 14;
      const dctx = dc.getContext('2d');
      dctx.fillStyle = 'rgba(229, 109, 87, 0.08)';
      dctx.fillRect(0, 0, 14, 14);
      dctx.strokeStyle = 'rgba(229, 109, 87, 0.28)';
      dctx.lineWidth = 1;
      dctx.beginPath();
      dctx.moveTo(0, 14);
      dctx.lineTo(14, 0);
      dctx.stroke();
      this.textures.deadZoneHatch = this.ctx.createPattern(dc, 'repeat');
    }

    /* -----------------------------------------------------------------
       REUSABLE DRAWING PRIMITIVES
       (Background · Board · Grids · Rulers · Shapes · Measurements ·
        Instrument Components · Shadows · Highlights · Live FX)
       ----------------------------------------------------------------- */

    /** Shadow helper that scopes elevation shadows cleanly without leaking state */
    withDropShadow(ctx, { color = 'rgba(0, 4, 14, 0.55)', blur = 18, offsetX = 0, offsetY = 6 } = {}, drawFn) {
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = blur;
      ctx.shadowOffsetX = offsetX;
      ctx.shadowOffsetY = offsetY;
      drawFn();
      ctx.restore();
    }

    /** Top-edge specular glass highlight strip */
    drawGlassHighlight(ctx, x, y, w, h, r = 12, alpha = 0.08) {
      ctx.save();
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, `rgba(180, 212, 255, ${alpha})`);
      grad.addColorStop(1, 'rgba(180, 212, 255, 0)');
      ctx.fillStyle = grad;
      this.roundRectPath(ctx, x, y, w, h, r);
      ctx.fill();
      ctx.restore();
    }

    /** Reusable Geometric Shape Primitives */
    drawPolygonShape(ctx, pts, { fill = null, stroke = null, lineWidth = 1.5, dash = null } = {}) {
      if (!pts || pts.length < 2) return;
      ctx.save();
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
      ctx.restore();
    }

    drawCircleShape(ctx, cx, cy, r, { fill = null, stroke = null, lineWidth = 1.4, dash = null } = {}) {
      ctx.save();
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
      ctx.restore();
    }

    drawArcShape(ctx, cx, cy, r, a0, a1, { stroke = '#d9aa4c', lineWidth = 1.4, dash = null } = {}) {
      ctx.save();
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
      ctx.restore();
    }

    /** 1. Reusable Laboratory Desk Surface */
    drawLabBackground(ctx, w, h) {
      const deskGrad = ctx.createRadialGradient(w * 0.5, h * 0.46, 140, w * 0.5, h * 0.5, w * 0.65);
      deskGrad.addColorStop(0, '#102445');
      deskGrad.addColorStop(0.54, '#071122');
      deskGrad.addColorStop(1, '#040811');
      ctx.fillStyle = deskGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural mat grid on bench surround
      ctx.save();
      ctx.strokeStyle = 'rgba(79, 209, 197, 0.045)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= w; x += 48) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y <= h; y += 48) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      // Subtle bench corner registration crosshairs
      ctx.strokeStyle = 'rgba(228, 185, 92, 0.14)';
      const marks = [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]];
      for (const [mx, my] of marks) {
        ctx.beginPath();
        ctx.moveTo(mx - 10, my); ctx.lineTo(mx + 10, my);
        ctx.moveTo(mx, my - 10); ctx.lineTo(mx, my + 10);
        ctx.stroke();
      }
      ctx.restore();

      // Decorative drafting triangle set-square silhouette in bottom-left bench corner
      this.drawPolygonShape(ctx, [
        { x: 18, y: h - 18 }, { x: 108, y: h - 18 }, { x: 18, y: h - 108 }
      ], { fill: 'rgba(79, 209, 197, 0.035)', stroke: 'rgba(79, 209, 197, 0.16)', lineWidth: 1.2 });
      this.drawPolygonShape(ctx, [
        { x: 34, y: h - 34 }, { x: 76, y: h - 34 }, { x: 34, y: h - 76 }
      ], { stroke: 'rgba(228, 185, 92, 0.14)', lineWidth: 1 });

      // Decorative engraved bench plaque on top-left corner margin
      ctx.save();
      ctx.fillStyle = 'rgba(228, 185, 92, 0.34)';
      ctx.font = '600 9.5px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('LAB BENCH · A-04', 22, 48);
      ctx.fillStyle = 'rgba(79, 209, 197, 0.28)';
      ctx.fillText('SCALE 1 : 72 PX', 22, 62);
      ctx.restore();
    }

    /** 2. Reusable Precision Measurement Board */
    drawMeasurementBoard(ctx, x, y, w, h) {
      this.withDropShadow(ctx, { color: 'rgba(0, 3, 12, 0.78)', blur: 42, offsetY: 14 }, () => {
        const matGrad = ctx.createLinearGradient(x, y, x + w, y + h);
        matGrad.addColorStop(0, '#0d1e3a');
        matGrad.addColorStop(0.5, '#091529');
        matGrad.addColorStop(1, '#061020');
        ctx.fillStyle = matGrad;
        this.roundRectPath(ctx, x, y, w, h, 18);
        ctx.fill();
      });

      this.drawGlassHighlight(ctx, x + 2, y + 2, w - 4, 130, 16, 0.075);

      // Brushed gold outer bezel + subtle cyan inner seal
      ctx.save();
      ctx.strokeStyle = 'rgba(228, 185, 92, 0.62)';
      ctx.lineWidth = 2;
      this.roundRectPath(ctx, x + 3, y + 3, w - 6, h - 6, 16);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(79, 209, 197, 0.22)';
      ctx.lineWidth = 1;
      this.roundRectPath(ctx, x + 9, y + 9, w - 18, h - 18, 12);
      ctx.stroke();
      ctx.restore();
    }

    /** 3. Reusable Coordinate Grid & Principal Axes */
    drawCoordinateGrid(ctx, ox, oy, cols, rows, cell, gridStyle, gridAlpha, subAlpha) {
      const gw = cols * cell;
      const gh = rows * cell;

      // Subtle inner glass fill for active drafting zone
      ctx.save();
      ctx.fillStyle = 'rgba(4, 10, 22, 0.36)';
      ctx.fillRect(ox, oy, gw, gh);

      // Fine sub-grid (half-cell divisions)
      if (subAlpha > 0) {
        ctx.strokeStyle = `rgba(79, 209, 197, ${subAlpha})`;
        ctx.lineWidth = 0.8;
        const half = cell * 0.5;
        for (let c = 0; c < cols; c++) {
          const x = ox + c * cell + half;
          ctx.beginPath(); ctx.moveTo(x, oy); ctx.lineTo(x, oy + gh); ctx.stroke();
        }
        for (let r = 0; r < rows; r++) {
          const y = oy + r * cell + half;
          ctx.beginPath(); ctx.moveTo(ox, y); ctx.lineTo(ox + gw, y); ctx.stroke();
        }
      }

      // Primary integer gridlines
      ctx.strokeStyle = gridStyle === 'blueprint'
        ? `rgba(79, 209, 197, ${gridAlpha})`
        : `rgba(228, 185, 92, ${gridAlpha})`;
      ctx.lineWidth = 1;
      for (let c = 0; c <= cols; c++) {
        const x = ox + c * cell;
        ctx.beginPath(); ctx.moveTo(x, oy); ctx.lineTo(x, oy + gh); ctx.stroke();
      }
      for (let r = 0; r <= rows; r++) {
        const y = oy + r * cell;
        ctx.beginPath(); ctx.moveTo(ox, y); ctx.lineTo(ox + gw, y); ctx.stroke();
      }

      // Crisp border & central reference crosshair axes (x=6, y=4)
      ctx.strokeStyle = 'rgba(228, 185, 92, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(ox, oy, gw, gh);

      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(79, 209, 197, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ox, oy + gh * 0.5); ctx.lineTo(ox + gw, oy + gh * 0.5);
      ctx.moveTo(ox + gw * 0.5, oy); ctx.lineTo(ox + gw * 0.5, oy + gh);
      ctx.stroke();
      ctx.setLineDash([]);

      // Tiny axis direction tags
      ctx.fillStyle = 'rgba(79, 209, 197, 0.42)';
      ctx.font = '700 10px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('X+', ox + gw - 6, oy + gh * 0.5 - 8);
      ctx.textAlign = 'left';
      ctx.fillText('Y+', ox + gw * 0.5 + 8, oy + gh - 8);
      ctx.restore();
    }

    /** 4. Reusable Calibrated Vernier Ruler (top / bottom / left / right) */
    drawRuler(ctx, x, y, length, thickness, side, units, unitLabel = 'u') {
      const isHoriz = side === 'top' || side === 'bottom';
      ctx.save();
      const rw = isHoriz ? length : thickness;
      const rh = isHoriz ? thickness : length;
      const grad = isHoriz
        ? ctx.createLinearGradient(x, y, x, y + rh)
        : ctx.createLinearGradient(x, y, x + rw, y);
      grad.addColorStop(0, 'rgba(18, 34, 62, 0.76)');
      grad.addColorStop(1, 'rgba(8, 17, 34, 0.88)');
      ctx.fillStyle = grad;
      this.roundRectPath(ctx, x, y, rw, rh, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(228, 185, 92, 0.25)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      const step = length / units;
      ctx.font = '600 9.5px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i <= units; i++) {
        ctx.strokeStyle = 'rgba(242, 207, 120, 0.72)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        if (side === 'top') {
          const px = x + i * step;
          ctx.moveTo(px, y + rh); ctx.lineTo(px, y + rh - 8);
          ctx.stroke();
          ctx.fillStyle = 'rgba(242, 207, 120, 0.82)';
          ctx.fillText(String(i), px, y + 8);
        } else if (side === 'bottom') {
          const px = x + i * step;
          ctx.moveTo(px, y); ctx.lineTo(px, y + 8);
          ctx.stroke();
          ctx.fillStyle = 'rgba(79, 209, 197, 0.64)';
          ctx.fillText(i === units ? `${i}${unitLabel}` : String(i), px, y + rh - 7);
        } else if (side === 'left') {
          const py = y + i * step;
          ctx.moveTo(x + rw, py); ctx.lineTo(x + rw - 8, py);
          ctx.stroke();
          ctx.fillStyle = 'rgba(242, 207, 120, 0.82)';
          ctx.fillText(String(i), x + 9, py);
        } else {
          const py = y + i * step;
          ctx.moveTo(x, py); ctx.lineTo(x + 8, py);
          ctx.stroke();
          ctx.fillStyle = 'rgba(79, 209, 197, 0.64)';
          ctx.fillText(String(i), x + rw - 9, py);
        }

        if (i < units) {
          for (let q = 1; q < 4; q++) {
            const subLen = q === 2 ? 5.5 : 3.2;
            ctx.strokeStyle = q === 2 ? 'rgba(228, 185, 92, 0.42)' : 'rgba(79, 209, 197, 0.28)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            const frac = (i + q * 0.25) * step;
            if (side === 'top') {
              ctx.moveTo(x + frac, y + rh); ctx.lineTo(x + frac, y + rh - subLen);
            } else if (side === 'bottom') {
              ctx.moveTo(x + frac, y); ctx.lineTo(x + frac, y + subLen);
            } else if (side === 'left') {
              ctx.moveTo(x + rw, y + frac); ctx.lineTo(x + rw - subLen, y + frac);
            } else {
              ctx.moveTo(x, y + frac); ctx.lineTo(x + subLen, y + frac);
            }
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    /** 5. Reusable Scientific Decorations (Protractor, Inscribed Polygons, Compass Rosette & Nameplate) */
    drawScientificDecorations(ctx, matX, matY, matW, matH) {
      const cx = Config.ORIGIN_X + Config.GRID_COLS * Config.CELL * 0.5;
      const cy = Config.ORIGIN_Y + Config.GRID_ROWS * Config.CELL * 0.5;

      // Central engraved metrology compass rosette
      this.drawCircleShape(ctx, cx, cy, 196, { stroke: 'rgba(228, 185, 92, 0.085)', lineWidth: 1.2 });
      this.drawCircleShape(ctx, cx, cy, 152, { stroke: 'rgba(79, 209, 197, 0.075)', lineWidth: 1, dash: [5, 7] });
      ctx.save();
      ctx.translate(cx, cy);
      for (let i = 0; i < 36; i++) {
        const ang = (i * Math.PI) / 18;
        const rIn = i % 3 === 0 ? 182 : 189;
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(228, 185, 92, 0.14)' : 'rgba(228, 185, 92, 0.07)';
        ctx.lineWidth = i % 3 === 0 ? 1.2 : 0.8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
        ctx.lineTo(Math.cos(ang) * 196, Math.sin(ang) * 196);
        ctx.stroke();
      }
      ctx.restore();

      // Subtle inscribed regular hexagon blueprint watermark inside the compass ring
      const hexPts = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        hexPts.push({ x: cx + Math.cos(a) * 152, y: cy + Math.sin(a) * 152 });
      }
      this.drawPolygonShape(ctx, hexPts, { stroke: 'rgba(79, 209, 197, 0.065)', lineWidth: 1, dash: [4, 6] });

      // Subtle golden logarithmic / Fibonacci quarter arcs in top-left drafting zone
      const ax = Config.ORIGIN_X + 72;
      const ay = Config.ORIGIN_Y + 72;
      this.drawArcShape(ctx, ax, ay, 54, 0, Math.PI * 0.5, { stroke: 'rgba(228, 185, 92, 0.09)', lineWidth: 1 });
      this.drawArcShape(ctx, ax, ay, 34, Math.PI * 0.5, Math.PI, { stroke: 'rgba(228, 185, 92, 0.09)', lineWidth: 1 });
      this.drawArcShape(ctx, ax, ay, 21, Math.PI, Math.PI * 1.5, { stroke: 'rgba(79, 209, 197, 0.09)', lineWidth: 1 });

      // Engraved Quarter-Protractor Arc in upper-right corner margin of the board
      this.drawProtractorArc(ctx, Config.ORIGIN_X + Config.GRID_COLS * Config.CELL - 12, Config.ORIGIN_Y + 12, 96);

      // Subtle engraved Instrument Nameplate Plaque along bottom-left bench margin
      ctx.save();
      const px = matX;
      const py = matY + matH + 10;
      ctx.fillStyle = 'rgba(10, 22, 42, 0.72)';
      ctx.strokeStyle = 'rgba(228, 185, 92, 0.34)';
      ctx.lineWidth = 1;
      this.roundRectPath(ctx, px, py, 248, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(242, 207, 120, 0.78)';
      ctx.font = '700 9.5px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText("MP-IV  ·  GREEN'S THEOREM INTEGRATOR", px + 11, py + 11.5);
      ctx.restore();

      // Subtle Formula Legend Plaque along top-right bench margin
      ctx.save();
      const fx = matX + matW - 216;
      const fy = matY - 30;
      ctx.fillStyle = 'rgba(10, 22, 42, 0.65)';
      ctx.strokeStyle = 'rgba(79, 209, 197, 0.28)';
      ctx.lineWidth = 1;
      this.roundRectPath(ctx, fx, fy, 216, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(174, 242, 234, 0.8)';
      ctx.font = '600 10px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('A = ½ ∮ (x dy − y dx)', fx + 108, fy + 11.5);
      ctx.restore();
    }

    drawProtractorArc(ctx, ox, oy, r) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.strokeStyle = 'rgba(228, 185, 92, 0.14)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, r, Math.PI * 0.5, Math.PI);
      ctx.stroke();
      for (let deg = 90; deg <= 180; deg += 15) {
        const rad = (deg * Math.PI) / 180;
        const tLen = deg % 45 === 0 ? 9 : 5;
        ctx.strokeStyle = deg % 45 === 0 ? 'rgba(228, 185, 92, 0.22)' : 'rgba(79, 209, 197, 0.14)';
        ctx.beginPath();
        ctx.moveTo(Math.cos(rad) * (r - tLen), Math.sin(rad) * (r - tLen));
        ctx.lineTo(Math.cos(rad) * r, Math.sin(rad) * r);
        ctx.stroke();
      }
      ctx.restore();
    }

    /** 6. Reusable Brass Hex-Socket Screw */
    drawBrassScrew(ctx, x, y, r = 5) {
      ctx.save();
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0.5, x, y, r);
      grad.addColorStop(0, '#fff0c2');
      grad.addColorStop(0.58, '#c9963d');
      grad.addColorStop(1, '#5d3e14');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(18, 12, 6, 0.72)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - r * 0.55, y - r * 0.32);
      ctx.lineTo(x + r * 0.55, y + r * 0.32);
      ctx.strokeStyle = 'rgba(42, 26, 8, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    /** 7. Live Acoustic Oscilloscope Strip (bottom-right bench margin) */
    drawLiveOscilloscope(ctx, matX, matY, matW, matH) {
      const w = 188;
      const h = 24;
      const x = matX + matW - w;
      const y = matY + matH + 9;
      ctx.save();
      ctx.fillStyle = 'rgba(6, 15, 30, 0.84)';
      ctx.strokeStyle = this.fx.waveEnergy > 0.08 ? 'rgba(79, 209, 197, 0.6)' : 'rgba(228, 185, 92, 0.28)';
      ctx.lineWidth = 1;
      this.roundRectPath(ctx, x, y, w, h, 6);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(79, 209, 197, 0.16)';
      ctx.beginPath();
      ctx.moveTo(x + 8, y + h * 0.5);
      ctx.lineTo(x + w - 8, y + h * 0.5);
      ctx.stroke();

      const amp = 2.0 + this.fx.waveEnergy * 6.6;
      const phase = this.fx.wavePhase;
      ctx.beginPath();
      const samples = 44;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const env = Math.sin(u * Math.PI);
        const val = (Math.sin(u * Math.PI * 6 - phase) * 0.72 + Math.sin(u * Math.PI * 12 - phase * 1.4) * 0.28) * amp * env;
        const px = x + 10 + u * (w - 20);
        const py = y + h * 0.5 + val;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = this.fx.waveEnergy > 0.1 ? '#72f2e4' : 'rgba(79, 209, 197, 0.52)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    /** 8. Live Spirit-Level Bubble Vial (top-left bench margin) */
    drawSpiritLevel(ctx, matX, matY) {
      const w = 104;
      const h = 18;
      const x = matX;
      const y = matY - 28;
      ctx.save();
      ctx.fillStyle = 'rgba(6, 18, 34, 0.82)';
      ctx.strokeStyle = 'rgba(228, 185, 92, 0.36)';
      ctx.lineWidth = 1;
      this.roundRectPath(ctx, x, y, w, h, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(72, 213, 163, 0.14)';
      this.roundRectPath(ctx, x + 2, y + 2, w - 4, h - 4, 7);
      ctx.fill();

      const cx = x + w * 0.5;
      ctx.strokeStyle = 'rgba(242, 207, 120, 0.45)';
      ctx.beginPath();
      ctx.moveTo(cx - 10, y + 2); ctx.lineTo(cx - 10, y + h - 2);
      ctx.moveTo(cx + 10, y + 2); ctx.lineTo(cx + 10, y + h - 2);
      ctx.stroke();

      const bx = cx + this.fx.bubbleX * 32;
      const by = y + h * 0.5;
      const bg = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, 7);
      bg.addColorStop(0, 'rgba(220, 255, 240, 0.92)');
      bg.addColorStop(1, 'rgba(72, 213, 163, 0.32)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(bx, by, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    /** 9. Reusable Engineering Dimension Line (with extension ticks, arrows & label) */
    drawDimensionLine(ctx, ax, ay, bx, by, label, { offset = 16, color = 'rgba(242, 207, 120, 0.84)', bg = 'rgba(7, 17, 34, 0.88)' } = {}) {
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy);
      if (len < 18) return;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;

      const x1 = ax + nx * offset;
      const y1 = ay + ny * offset;
      const x2 = bx + nx * offset;
      const y2 = by + ny * offset;
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.88;

      ctx.beginPath();
      ctx.moveTo(ax + nx * 4, ay + ny * 4);
      ctx.lineTo(x1 + nx * 4, y1 + ny * 4);
      ctx.moveTo(bx + nx * 4, by + ny * 4);
      ctx.lineTo(x2 + nx * 4, y2 + ny * 4);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      const drawArrow = (px, py, dirX, dirY) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + dirX * 6 - dirY * 2.5, py + dirY * 6 + dirX * 2.5);
        ctx.lineTo(px + dirX * 6 + dirY * 2.5, py + dirY * 6 - dirX * 2.5);
        ctx.closePath();
        ctx.fill();
      };
      drawArrow(x1, y1, ux, uy);
      drawArrow(x2, y2, -ux, -uy);

      ctx.font = '700 9.5px ui-monospace, Consolas, monospace';
      const tw = ctx.measureText(label).width + 10;
      ctx.fillStyle = bg;
      this.roundRectPath(ctx, mx - tw * 0.5, my - 7.5, tw, 15, 7);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, mx, my + 0.5);
      ctx.restore();
    }

    /** 10. Reusable Corner Angle Arc Callout */
    drawAngleArc(ctx, vx, vy, ax, ay, bx, by, radius = 22) {
      const a1 = Math.atan2(ay - vy, ax - vx);
      const a2 = Math.atan2(by - vy, bx - vx);
      let diff = a2 - a1;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const deg = Math.round(Math.abs(diff) * (180 / Math.PI));
      if (deg < 5 || deg > 175) return;

      const start = diff >= 0 ? a1 : a2;
      const end = diff >= 0 ? a2 : a1;
      const mid = (start + end) * 0.5;

      ctx.save();
      ctx.strokeStyle = 'rgba(79, 209, 197, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(vx, vy, radius, start, end);
      ctx.stroke();

      ctx.fillStyle = 'rgba(162, 245, 236, 0.92)';
      ctx.font = '700 9.5px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${deg}°`, vx + Math.cos(mid) * (radius + 14), vy + Math.sin(mid) * (radius + 14));
      ctx.restore();
    }

    /** Live Engineering Measurement Lines on Active Trace & Hovered Preview Edge */
    renderLiveMeasurements(ctx) {
      const st = this.state;
      const pts = st.vertices;
      if (pts.length === 0) return;

      if (pts.length >= 2 && pts.length <= 12) {
        const count = st.closed ? pts.length : pts.length - 1;
        for (let i = 0; i < count; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          const d = MathUtil.dist(a.x, a.y, b.x, b.y);
          if (d >= 1.4) {
            const wa = gridToWorld(a.x, a.y);
            const wb = gridToWorld(b.x, b.y);
            const unitCode = st.save ? st.save.unit : 'u';
            const prec = st.save ? Math.min(1, st.save.precision) : 1;
            const lbl = PlanimeterEngine.formatLength(d, unitCode, (Math.abs(d * PlanimeterEngine.getUnit(unitCode).lengthScale - Math.round(d * PlanimeterEngine.getUnit(unitCode).lengthScale)) < 0.01 ? 0 : prec), false) + unitCode;
            this.drawDimensionLine(ctx, wa.x, wa.y, wb.x, wb.y, lbl, {
              offset: 17,
              color: st.closed ? 'rgba(114, 242, 204, 0.78)' : 'rgba(242, 207, 120, 0.65)',
              bg: 'rgba(6, 15, 30, 0.84)'
            });
          }
        }
      }

      if (!st.closed && st.hoverPeg) {
        const last = pts[pts.length - 1];
        if (last.x !== st.hoverPeg.x || last.y !== st.hoverPeg.y) {
          const wa = gridToWorld(last.x, last.y);
          const wb = gridToWorld(st.hoverPeg.x, st.hoverPeg.y);
          const d = MathUtil.dist(last.x, last.y, st.hoverPeg.x, st.hoverPeg.y);
          const unitCode = st.save ? st.save.unit : 'u';
          const prec = st.save ? st.save.precision : 2;
          const lbl = PlanimeterEngine.formatLength(d, unitCode, prec, true);
          this.drawDimensionLine(ctx, wa.x, wa.y, wb.x, wb.y, lbl, {
            offset: -20,
            color: st.hoverStatus.ok ? 'rgba(79, 209, 197, 0.92)' : 'rgba(255, 134, 114, 0.95)',
            bg: 'rgba(6, 15, 30, 0.92)'
          });

          if (pts.length >= 2) {
            const prev = pts[pts.length - 2];
            const wp = gridToWorld(prev.x, prev.y);
            this.drawAngleArc(ctx, wa.x, wa.y, wp.x, wp.y, wb.x, wb.y, 24);
          }
        }
      }
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.viewW = Math.max(1, rect.width);
      this.viewH = Math.max(1, rect.height);
      this.canvas.width = Math.floor(this.viewW * this.dpr);
      this.canvas.height = Math.floor(this.viewH * this.dpr);
      this.camera.setViewport(this.viewW, this.viewH);
      const bg = this.ctx.createRadialGradient(
        this.viewW * 0.5, this.viewH * 0.42, 60,
        this.viewW * 0.5, this.viewH * 0.5, Math.max(this.viewW, this.viewH) * 0.78
      );
      bg.addColorStop(0, '#0d1f3c');
      bg.addColorStop(0.6, '#060e1d');
      bg.addColorStop(1, '#03060e');
      this.backdropGrad = bg;
    }

    screenToWorld(sx, sy) {
      return this.camera.screenToWorld(sx, sy);
    }

    roundRectPath(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }

    render(time, ambientDemo = null) {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Ambient midnight navy laboratory backdrop outside letterbox (cached on resize)
      ctx.fillStyle = this.backdropGrad || '#060e1d';
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      const shake = this.fx.getShakeOffset();
      const isMenuBg =
        this.state.mode === 'MENU' ||
        this.state.mode === 'LEVEL_SELECT' ||
        this.state.mode === 'INSTRUCTIONS' ||
        this.state.mode === 'SETTINGS';

      if (isMenuBg) {
        const s = this.camera.baseScale;
        ctx.translate(
          (this.viewW - Config.WORLD_W * s) * 0.5 + shake.x * s,
          (this.viewH - Config.WORLD_H * s) * 0.5 + shake.y * s
        );
        ctx.scale(s, s);
      } else if (this.state.mode === 'MARIMBA') {
        const s = this.camera.baseScale;
        ctx.translate(
          (this.viewW - Config.WORLD_W * s) * 0.5 + shake.x * s,
          (this.viewH - Config.WORLD_H * s) * 0.5 + shake.y * s
        );
        ctx.scale(s, s);
        this.drawLabBackground(ctx, Config.WORLD_W, Config.WORLD_H);
        const mb = this.state.marimba.studioBounds;
        this.drawLiveOscilloscope(ctx, mb.x, mb.y - 34, mb.w, mb.h + 50);
        this.state.marimba.render(ctx, time, { compact: false, showKbd: true });
        this.renderFX(ctx);
        ctx.restore();
        return;
      } else {
        this.camera.applyTransform(ctx, shake.x, shake.y);
      }

      if (isMenuBg && ambientDemo) {
        this.renderAmbientDemo(ctx, time, ambientDemo);
      } else {
        // 1. Cached Dark-Navy Optical Plate, Rulers, Grids & Scientific Decor
        ctx.drawImage(this.textures.board, 0, 0);

        // 1b. Live Reacting Bench Instruments (Oscilloscope Wave & Spirit-Level Bubble)
        const matX = Config.ORIGIN_X - 48;
        const matY = Config.ORIGIN_Y - 42;
        const matW = Config.GRID_COLS * Config.CELL + 96;
        const matH = Config.GRID_ROWS * Config.CELL + 84;
        this.drawLiveOscilloscope(ctx, matX, matY, matW, matH);
        this.drawSpiritLevel(ctx, matX, matY);

        // 2. Planimeter Reachability Annulus & Inner Dead Zone (respects Settings toggle)
        if (this.state.save.showGuides !== false) {
          this.renderReachability(ctx, time);
        }

        // 3. Felt Dampener Obstacles
        this.renderDampeners(ctx);

        // 4. Signed Enclosed Area Fill (emerald + vs coral hatched -)
        this.renderAreaFill(ctx);

        // 5. Grid Peg Nodes
        this.renderPegs(ctx, time);

        // 6. Rosewood Marimba Bars (with nodal pins & damped vibration!)
        this.renderMarimbaBars(ctx, time);

        // 7. Traced Loop Edges, Closing Preview Line, Live Dimensions & Level 1 Tutorial Guide
        this.renderTutorialGuide(ctx, time);
        this.renderLoopPath(ctx, time);
        this.renderLiveMeasurements(ctx);

        // 8. Expanding Ripple Rings & Sparkles
        this.renderFX(ctx);

        // 9. Brass Pole Sockets
        this.renderPoleSockets(ctx, time);

        // 10. Articulated Polar Planimeter Mechanism (2-Bone IK + Spinning Wheel!)
        this.renderPlanimeter(
          ctx,
          this.state.polePos,
          this.state.tracerGrid,
          this.state.L1,
          this.state.L2,
          this.state.wheelAngle,
          this.state.displayArea
        );

        // 11. Floating Live Projection Badge near Hover Peg
        this.renderHoverBadge(ctx);
      }

      ctx.restore();
    }

    renderAmbientDemo(ctx, time, demo) {
      const calm = !!this.state.save.reducedMotion;
      const t = calm ? time * 0.18 : time;

      // Full-frame subtle scientific blueprint coordinate field
      ctx.save();
      const grad = ctx.createRadialGradient(600, 360, 80, 600, 380, 740);
      grad.addColorStop(0, '#0f2344');
      grad.addColorStop(0.55, '#071224');
      grad.addColorStop(1, '#040914');
      ctx.fillStyle = grad;
      ctx.fillRect(-200, -160, Config.WORLD_W + 400, Config.WORLD_H + 320);

      ctx.strokeStyle = 'rgba(79, 209, 197, 0.06)';
      ctx.lineWidth = 1;
      for (let x = -120; x <= Config.WORLD_W + 120; x += 60) {
        ctx.beginPath(); ctx.moveTo(x, -120); ctx.lineTo(x, Config.WORLD_H + 120); ctx.stroke();
      }
      for (let y = -120; y <= Config.WORLD_H + 120; y += 60) {
        ctx.beginPath(); ctx.moveTo(-120, y); ctx.lineTo(Config.WORLD_W + 120, y); ctx.stroke();
      }
      ctx.restore();

      // Rotating concentric golden & teal metrology rings + vernier degree ticks
      ctx.save();
      ctx.translate(600, 380);

      // Outer golden compass ring
      ctx.save();
      ctx.rotate(t * 0.06);
      ctx.strokeStyle = 'rgba(228, 185, 92, 0.2)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([12, 10]);
      ctx.beginPath(); ctx.arc(0, 0, 355, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 72; i++) {
        const ang = (i * Math.PI) / 36;
        const rIn = i % 6 === 0 ? 336 : 346;
        ctx.strokeStyle = i % 6 === 0 ? 'rgba(255, 224, 148, 0.34)' : 'rgba(228, 185, 92, 0.14)';
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
        ctx.lineTo(Math.cos(ang) * 355, Math.sin(ang) * 355);
        ctx.stroke();
      }
      ctx.restore();

      // Counter-rotating teal harmonic ring
      ctx.save();
      ctx.rotate(-t * 0.09);
      ctx.strokeStyle = 'rgba(79, 209, 197, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, 0, 268, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([4, 12]);
      ctx.strokeStyle = 'rgba(228, 185, 92, 0.16)';
      ctx.beginPath(); ctx.arc(0, 0, 220, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Subtle Lissajous acoustic resonance curve
      ctx.beginPath();
      for (let i = 0; i <= 220; i++) {
        const u = (i / 220) * Math.PI * 2;
        const x = Math.sin(u * 2 + t * 0.25) * 460;
        const y = Math.sin(u * 3 + t * 0.18) * 190;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(79, 209, 197, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i <= 180; i++) {
        const u = (i / 180) * Math.PI * 2;
        const x = Math.sin(u * 3 - t * 0.14) * 320;
        const y = Math.sin(u * 2 + t * 0.22) * 260;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(242, 207, 120, 0.11)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Drifting geometric constellation vectors
      const nodes = this.constellation;
      const spd = calm ? 0.004 : 0.014;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx * spd;
        n.y += n.vy * spd;
        if (n.x < 0) n.x += Config.WORLD_W;
        if (n.x > Config.WORLD_W) n.x -= Config.WORLD_W;
        if (n.y < 0) n.y += Config.WORLD_H;
        if (n.y > Config.WORLD_H) n.y -= Config.WORLD_H;
      }
      ctx.save();
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(b.x - a.x, b.y - a.y);
          if (d < 165) {
            const alpha = (1 - d / 165) * 0.16;
            ctx.strokeStyle = a.gold ? `rgba(228, 185, 92, ${alpha})` : `rgba(79, 209, 197, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = a.gold ? 'rgba(255, 224, 148, 0.45)' : 'rgba(79, 209, 197, 0.38)';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Subtle animated figure-8 bowtie & planimeter mechanism in deep background
      ctx.save();
      ctx.globalAlpha = 0.56;
      const pts = demo.path;
      const lobes = MathUtil.extractSignedLobes(pts);
      for (const lobe of lobes) {
        if (lobe.points.length < 3) continue;
        ctx.beginPath();
        lobe.points.forEach((p, idx) => {
          const w = gridToWorld(p.x, p.y);
          if (idx === 0) ctx.moveTo(w.x, w.y); else ctx.lineTo(w.x, w.y);
        });
        ctx.closePath();
        ctx.fillStyle = lobe.area >= 0 ? 'rgba(64, 210, 168, 0.14)' : this.textures.coralHatch;
        ctx.fill();
        ctx.strokeStyle = lobe.area >= 0 ? 'rgba(79, 209, 197, 0.48)' : 'rgba(229, 109, 87, 0.45)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      this.renderPlanimeter(ctx, demo.pole, demo.tracer, demo.L1, demo.L2, demo.wheelAngle, demo.area);
      ctx.restore();
    }

    renderReachability(ctx, time) {
      this.renderReachabilityCustom(ctx, this.state.polePos, this.state.L1, this.state.L2, time);
    }

    renderReachabilityCustom(ctx, pole, L1, L2) {
      const pw = gridToWorld(pole.x, pole.y);
      const rOut = (L1 + L2) * Config.CELL;
      const rIn = Math.abs(L1 - L2) * Config.CELL;

      ctx.save();
      // Clip subtle compass arcs to the parchment mat
      const matX = Config.ORIGIN_X - 36;
      const matY = Config.ORIGIN_Y - 32;
      const matW = Config.GRID_COLS * Config.CELL + 72;
      const matH = Config.GRID_ROWS * Config.CELL + 64;
      this.roundRectPath(ctx, matX, matY, matW, matH, 12);
      ctx.clip();

      // Shade outside outer reach gently
      ctx.beginPath();
      ctx.rect(matX - 10, matY - 10, matW + 20, matH + 20);
      ctx.arc(pw.x, pw.y, rOut, 0, Math.PI * 2, true);
      ctx.fillStyle = 'rgba(2, 6, 16, 0.42)';
      ctx.fill();

      // Dashed outer brass reach circle
      ctx.setLineDash([8, 7]);
      ctx.strokeStyle = 'rgba(228, 185, 92, 0.56)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pw.x, pw.y, rOut, 0, Math.PI * 2);
      ctx.stroke();

      // Inner dead zone (when L1 !== L2)
      if (rIn > 12) {
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(pw.x, pw.y, rIn, 0, Math.PI * 2);
        ctx.fillStyle = this.textures.deadZoneHatch;
        ctx.fill();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = 'rgba(229, 109, 87, 0.68)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // Subtle "DEAD ZONE" label
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255, 164, 146, 0.8)';
        ctx.font = '700 10px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('DEAD ZONE', pw.x, pw.y + rIn * 0.62);
      }

      ctx.restore();
    }

    renderDampeners(ctx) {
      const dampeners = this.state.getActiveDampeners();
      if (!dampeners || !dampeners.length) return;
      for (const d of dampeners) {
        const tl = gridToWorld(d.x, d.y);
        const w = d.w * Config.CELL;
        const h = d.h * Config.CELL;
        ctx.save();
        ctx.shadowColor = 'rgba(20, 10, 8, 0.35)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        const grad = ctx.createLinearGradient(tl.x, tl.y, tl.x, tl.y + h);
        grad.addColorStop(0, '#4c3836');
        grad.addColorStop(1, '#2c1f1e');
        ctx.fillStyle = grad;
        this.roundRectPath(ctx, tl.x, tl.y, w, h, 10);
        ctx.fill();
        ctx.restore();

        // Stitched crimson felt border (flashes brighter when blocking an edge or drag!)
        const isFlashing = this.state.blockedDampener === d && this.state.blockedFlash > 0.05;
        ctx.save();
        ctx.strokeStyle = isFlashing ? '#ff9d8a' : '#c95842';
        ctx.lineWidth = isFlashing ? 3.5 : 2;
        if (isFlashing) {
          ctx.shadowColor = 'rgba(255, 110, 82, 0.85)';
          ctx.shadowBlur = 16;
        }
        this.roundRectPath(ctx, tl.x + 2, tl.y + 2, w - 4, h - 4, 8);
        ctx.stroke();

        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(245, 210, 195, 0.35)';
        ctx.lineWidth = 1.2;
        this.roundRectPath(ctx, tl.x + 8, tl.y + 8, w - 16, h - 16, 5);
        ctx.stroke();
        ctx.setLineDash([]);

        // Center mute X icon
        const cx = tl.x + w * 0.5;
        const cy = tl.y + h * 0.5;
        ctx.strokeStyle = 'rgba(232, 132, 110, 0.58)';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy - 10);
        ctx.lineTo(cx + 10, cy + 10);
        ctx.moveTo(cx + 10, cy - 10);
        ctx.lineTo(cx - 10, cy + 10);
        ctx.stroke();
        ctx.restore();
      }
    }

    renderAreaFill(ctx) {
      const st = this.state;
      const pts = st.vertices;
      if (pts.length < 3) return;

      const totalArea = MathUtil.polygonSignedArea(pts);
      const primarySign = totalArea >= 0 ? 1 : -1;
      const lobes = MathUtil.extractSignedLobes(pts);

      for (const lobe of lobes) {
        if (lobe.points.length < 3 || Math.abs(lobe.area) < 0.01) continue;
        const isPrimary = (lobe.area >= 0 ? 1 : -1) === primarySign;
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < lobe.points.length; i++) {
          const w = gridToWorld(lobe.points[i].x, lobe.points[i].y);
          if (i === 0) ctx.moveTo(w.x, w.y); else ctx.lineTo(w.x, w.y);
        }
        ctx.closePath();
        ctx.fillStyle = isPrimary ? Config.PALETTE.emeraldFill : this.textures.coralHatch;
        ctx.fill();

        // Small lobe signed area badge when figure-8 has >= 2 lobes!
        if (lobes.length > 1) {
          let sx = 0, sy = 0;
          for (const p of lobe.points) { sx += p.x; sy += p.y; }
          const cw = gridToWorld(sx / lobe.points.length, sy / lobe.points.length);
          const lbl = `${isPrimary ? '+' : '−'}${MathUtil.formatArea(Math.abs(lobe.area))}`;
          const ly = cw.y - 52;
          ctx.fillStyle = isPrimary ? 'rgba(22, 92, 68, 0.9)' : 'rgba(154, 48, 30, 0.9)';
          this.roundRectPath(ctx, cw.x - 24, ly - 11, 48, 22, 11);
          ctx.fill();
          ctx.fillStyle = '#fff8ea';
          ctx.font = '700 11.5px ui-monospace, Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(lbl, cw.x, ly + 0.5);
        }
        ctx.restore();
      }
    }

    renderPegs(ctx, time) {
      const st = this.state;
      const start = st.vertices[0];
      for (let r = 0; r <= Config.GRID_ROWS; r++) {
        for (let c = 0; c <= Config.GRID_COLS; c++) {
          const w = gridToWorld(c, r);
          const reach = CollisionSystem.isPointInReach({ x: c, y: r }, st.polePos, st.L1, st.L2);
          const isHover = st.hoverPeg && st.hoverPeg.x === c && st.hoverPeg.y === r;
          const isStart = start && start.x === c && start.y === r && st.vertices.length >= 3 && !st.closed;
          const inPath = st.vertices.some(v => v.x === c && v.y === r);

          if (isStart) {
            // Pulsing golden close target ring!
            const pulse = 1 + Math.sin(time * 5.2) * 0.16;
            ctx.save();
            ctx.strokeStyle = 'rgba(201, 148, 42, 0.85)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(w.x, w.y, 13 * pulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          ctx.beginPath();
          ctx.arc(w.x, w.y, isHover ? 6.8 : inPath ? 5.2 : 3.2, 0, Math.PI * 2);
          if (!reach.ok) {
            ctx.fillStyle = 'rgba(130, 148, 178, 0.2)';
          } else if (isHover) {
            ctx.fillStyle = st.hoverStatus.ok ? '#4fd1c5' : '#e56d57';
          } else if (inPath) {
            ctx.fillStyle = '#f2cf78';
          } else {
            ctx.fillStyle = 'rgba(228, 185, 92, 0.42)';
          }
          ctx.fill();

          if (isHover || inPath) {
            ctx.strokeStyle = '#081427';
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }
        }
      }
    }

    renderMarimbaBars(ctx, time) {
      const bars = this.state.getActiveBarsList();
      for (const b of bars) {
        // Draw dashed oscillation rail track behind moving measurement targets!
        if (b.motion) {
          const m = b.motion;
          const p1 = m.axis === 'x' ? gridToWorld(m.origin - m.amp, b.y) : gridToWorld(b.x, m.origin - m.amp);
          const p2 = m.axis === 'x' ? gridToWorld(m.origin + m.amp, b.y) : gridToWorld(b.x, m.origin + m.amp);
          ctx.save();
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = 'rgba(79, 209, 197, 0.48)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(79, 209, 197, 0.65)';
          ctx.beginPath(); ctx.arc(p1.x, p1.y, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(p2.x, p2.y, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        const lit = this.state.activeBars.has(b.id);
        const vib = this.fx.getBarOffset(b.id);
        const glow = this.fx.getBarGlow(b.id);
        this.drawMarimbaBar(ctx, b, lit, glow, vib, time);
      }
    }

    drawMarimbaBar(ctx, bar, lit, glowAmt, vibY, time) {
      const c = gridToWorld(bar.x, bar.y);
      const w = (bar.w || 1.2) * Config.CELL;
      const h = (bar.h || 0.66) * Config.CELL;
      const x = c.x - w * 0.5;
      const y = c.y - h * 0.5 + vibY;

      ctx.save();

      // Subtle glowing resonator halo underneath when active or pulsing target
      if (lit || glowAmt > 0.05) {
        ctx.shadowColor = lit ? 'rgba(246, 208, 108, 0.85)' : 'rgba(246, 208, 108, 0.45)';
        ctx.shadowBlur = 18 + glowAmt * 18;
      } else if (bar.type === 'chamber' || bar.type === 'strike') {
        const p = 0.5 + Math.sin(time * 2.8 + bar.x) * 0.5;
        ctx.shadowColor = bar.type === 'strike'
          ? `rgba(46, 178, 130, ${0.25 + p * 0.25})`
          : `rgba(218, 165, 62, ${0.22 + p * 0.25})`;
        ctx.shadowBlur = 10 + p * 8;
      }

      // Rosewood bar drop shadow
      ctx.fillStyle = 'rgba(22, 12, 8, 0.35)';
      this.roundRectPath(ctx, x, y + 4, w, h, 8);
      ctx.fill();

      // Carved rosewood gradient body
      const baseColor = Config.NOTE_COLORS[bar.note] || '#8b3722';
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      if (lit) {
        grad.addColorStop(0, '#c86c3d');
        grad.addColorStop(0.5, '#a24a28');
        grad.addColorStop(1, '#712e17');
      } else {
        grad.addColorStop(0, baseColor);
        grad.addColorStop(1, '#4f2014');
      }
      ctx.fillStyle = grad;
      this.roundRectPath(ctx, x, y, w, h, 8);
      ctx.fill();
      ctx.restore();

      // Subtle woodgrain highlight lines
      ctx.save();
      this.roundRectPath(ctx, x, y, w, h, 8);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 224, 180, 0.12)';
      ctx.lineWidth = 1.2;
      for (let i = 1; i <= 3; i++) {
        const ly = y + (h * i) / 4;
        ctx.beginPath();
        ctx.moveTo(x, ly);
        ctx.quadraticCurveTo(x + w * 0.5, ly + (i % 2 ? 2.5 : -2.5), x + w, ly);
        ctx.stroke();
      }
      ctx.restore();

      // Outer border (golden when lit, emerald for strike target, brass for chamber)
      ctx.save();
      ctx.lineWidth = lit ? 2.8 : 2;
      if (lit) {
        ctx.strokeStyle = '#ffebad';
      } else if (bar.type === 'strike') {
        ctx.strokeStyle = '#49c496';
      } else {
        ctx.strokeStyle = '#d4a652';
      }
      this.roundRectPath(ctx, x, y, w, h, 8);
      ctx.stroke();

      // Authentic acoustic nodal mounting pins (0.224 & 0.776 of bar length!)
      const isTall = h > w * 1.4;
      const pinOffsets = isTall
        ? [[c.x, y + h * 0.224], [c.x, y + h * 0.776]]
        : [[x + w * 0.224, c.y + vibY], [x + w * 0.776, c.y + vibY]];
      for (const [px, py] of pinOffsets) {
        ctx.fillStyle = '#e5be6a';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#5a3a14';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Note engraving & tiny type glyph
      ctx.fillStyle = lit ? '#fff8df' : 'rgba(255, 240, 210, 0.92)';
      ctx.font = '700 13.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bar.note, c.x, c.y + vibY);

      // Type badge pill at bottom edge of bar
      if (bar.type === 'strike') {
        ctx.fillStyle = lit ? '#d8ffe9' : '#49c496';
        ctx.beginPath();
        ctx.moveTo(c.x, y - 7);
        ctx.lineTo(c.x + 6, y - 1);
        ctx.lineTo(c.x, y + 5);
        ctx.lineTo(c.x - 6, y - 1);
        ctx.closePath();
        ctx.fill();
      } else if (bar.type === 'chamber') {
        ctx.fillStyle = lit ? '#fff0b3' : '#f2cf7e';
        ctx.beginPath();
        ctx.arc(c.x, y - 1, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4e2f12';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    renderLoopPath(ctx, time = 0) {
      const st = this.state;
      const pts = st.vertices;
      if (pts.length === 0) return;

      // 1. Committed edges
      if (pts.length >= 2) {
        const count = st.closed ? pts.length : pts.length - 1;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = st.closed ? 'rgba(90, 245, 192, 0.65)' : 'rgba(244, 207, 122, 0.52)';
        ctx.shadowBlur = st.closed ? 14 : 9;
        ctx.strokeStyle = st.closed ? '#1f6e52' : '#7b4f1d';
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const a = gridToWorld(pts[i].x, pts[i].y);
          const b = gridToWorld(pts[(i + 1) % pts.length].x, pts[(i + 1) % pts.length].y);
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
        ctx.stroke();

        // Inner golden highlight thread
        ctx.shadowBlur = 0;
        ctx.strokeStyle = st.closed ? '#9ef0c8' : '#f4cf7a';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Traveling luminous harmonic pulse along measurement path
        ctx.save();
        ctx.strokeStyle = st.closed ? 'rgba(182, 255, 226, 0.88)' : 'rgba(255, 244, 196, 0.75)';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([12, 28]);
        ctx.lineDashOffset = -time * 42;
        ctx.stroke();
        ctx.restore();

        // Directional arrowheads along each segment (shows Green's theorem winding!)
        for (let i = 0; i < count; i++) {
          const a = gridToWorld(pts[i].x, pts[i].y);
          const b = gridToWorld(pts[(i + 1) % pts.length].x, pts[(i + 1) % pts.length].y);
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(ang);
          ctx.fillStyle = st.closed ? '#e2fff1' : '#fff0c2';
          ctx.beginPath();
          ctx.moveTo(5, 0);
          ctx.lineTo(-4, -4);
          ctx.lineTo(-4, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // 2. Ghost preview segment from last vertex to hovered peg
      if (!st.closed && st.hoverPeg) {
        const last = pts[pts.length - 1];
        if (last.x !== st.hoverPeg.x || last.y !== st.hoverPeg.y) {
          const a = gridToWorld(last.x, last.y);
          const b = gridToWorld(st.hoverPeg.x, st.hoverPeg.y);
          ctx.save();
          ctx.setLineDash([7, 6]);
          ctx.strokeStyle = st.hoverStatus.ok ? 'rgba(40, 138, 102, 0.85)' : 'rgba(217, 74, 58, 0.9)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 3. Delicate dotted phantom closing edge when >= 2 vertices
      if (!st.closed && pts.length >= 2) {
        const end = pts[pts.length - 1];
        const start = pts[0];
        const a = gridToWorld(end.x, end.y);
        const b = gridToWorld(start.x, start.y);
        ctx.save();
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = 'rgba(228, 185, 92, 0.36)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Visual Shoelace Triangulation Vectors (connects calculated area to boundary!)
      const showVecs = st.save && st.save.showShoelace && pts.length >= 3;
      if (showVecs) {
        const snap = PlanimeterEngine.measure(pts, st.closed, st.save.unit, st.save.precision);
        const cW = gridToWorld(snap.centroid.x, snap.centroid.y);
        const n = pts.length;
        ctx.save();
        for (let i = 0; i < n; i++) {
          const a = gridToWorld(pts[i].x, pts[i].y);
          const b = gridToWorld(pts[(i + 1) % n].x, pts[(i + 1) % n].y);
          const triArea = 0.5 * ((pts[i].x - snap.centroid.x) * (pts[(i + 1) % n].y - snap.centroid.y) - (pts[i].y - snap.centroid.y) * (pts[(i + 1) % n].x - snap.centroid.x));
          // Delicate alternating signed triangle wedge tint
          ctx.beginPath();
          ctx.moveTo(cW.x, cW.y);
          ctx.lineTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.closePath();
          ctx.fillStyle = triArea >= 0
            ? (i % 2 === 0 ? 'rgba(79, 209, 197, 0.08)' : 'rgba(72, 213, 163, 0.04)')
            : 'rgba(229, 109, 87, 0.09)';
          ctx.fill();
          // Radial triangulation leader ray linking centroid to boundary anchor
          ctx.setLineDash([3, 5]);
          ctx.strokeStyle = 'rgba(242, 207, 120, 0.34)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cW.x, cW.y);
          ctx.lineTo(a.x, a.y);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        // Precision centroid marker (⊙)
        ctx.strokeStyle = '#ffe6a3';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(cW.x, cW.y, 4.5, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // 4b. Midpoint `+` insert handles along committed edges
      const edgeCount = st.closed ? pts.length : pts.length - 1;
      for (let i = 0; i < edgeCount; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if (MathUtil.dist(a.x, a.y, b.x, b.y) < 1.35) continue;
        const mw = gridToWorld((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
        const isMidHover = st.hoverMidpoint && st.hoverMidpoint.edgeIndex === i;
        ctx.save();
        ctx.fillStyle = isMidHover ? '#4fd1c5' : 'rgba(10, 22, 42, 0.65)';
        ctx.strokeStyle = isMidHover ? '#eafffb' : 'rgba(228, 185, 92, 0.36)';
        ctx.lineWidth = isMidHover ? 1.8 : 1;
        ctx.beginPath();
        ctx.arc(mw.x, mw.y, isMidHover ? 9 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = isMidHover ? '#061220' : 'rgba(242, 207, 120, 0.68)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(mw.x - 3, mw.y); ctx.lineTo(mw.x + 3, mw.y);
        ctx.moveTo(mw.x, mw.y - 3); ctx.lineTo(mw.x, mw.y + 3);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Numbered anchor point handles & pulsing selected-point indicator
      for (let i = 0; i < pts.length; i++) {
        const p = gridToWorld(pts[i].x, pts[i].y);
        const isStart = i === 0;
        const isSelected = i === st.selectedVertex;
        const isHover = i === st.hoverVertex;

        ctx.save();
        if (isSelected) {
          const pulse = 1 + Math.sin(time * 5.2) * 0.14;
          ctx.strokeStyle = '#4fd1c5';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 16 * pulse, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = isSelected ? '#4fd1c5' : isStart ? '#f6d88a' : '#0b1b33';
        ctx.strokeStyle = isHover || isSelected ? '#eafffb' : isStart ? '#5a3a14' : '#f2cf78';
        ctx.lineWidth = isSelected || isHover ? 2.4 : 1.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isSelected || isHover ? 10 : isStart ? 9 : 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = (isSelected || isStart) ? '#071424' : '#fff0c8';
        ctx.font = '700 9.5px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), p.x, p.y + 0.5);

        if (isSelected) {
          const tag = `P${i + 1} (${pts[i].x}, ${pts[i].y})`;
          ctx.font = '700 10px ui-monospace, Consolas, monospace';
          const tw = ctx.measureText(tag).width + 14;
          const tx = MathUtil.clamp(p.x - tw * 0.5, 16, Config.WORLD_W - tw - 16);
          const ty = p.y - 34 < 16 ? p.y + 18 : p.y - 34;
          ctx.fillStyle = 'rgba(6, 22, 42, 0.94)';
          ctx.strokeStyle = '#4fd1c5';
          ctx.lineWidth = 1.2;
          this.roundRectPath(ctx, tx, ty, tw, 20, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#a8fff2';
          ctx.fillText(tag, tx + tw * 0.5, ty + 10.5);
        }
        ctx.restore();
      }

      // 6. Completed simple polygon center visual measurement stamp (scaled units & precision!)
      if (st.closed && pts.length >= 3) {
        const snap = PlanimeterEngine.measure(pts, true, st.save.unit, st.save.precision);
        if (snap.lobes.length <= 1) {
          const cw = gridToWorld(snap.centroid.x, snap.centroid.y);
          const isDeg = !snap.validation.valid;
          const exact = !isDeg && st.mode === 'PLAYING' && Math.abs(snap.absAreaGrid - st.level.targetArea) < 0.02;
          const line1 = isDeg ? 'INVALID (0)' : snap.areaText;
          const line2 = isDeg
            ? 'COLLINEAR LOOP'
            : (st.mode === 'PLAYING'
              ? (exact ? `EXACT · P ${snap.perimText}` : `TGT ${PlanimeterEngine.formatArea(st.level.targetArea, st.save.unit, Math.min(1, st.save.precision), false)} · P ${snap.perimText}`)
              : `PERIM ${snap.perimText}`);
          ctx.save();
          ctx.fillStyle = isDeg ? 'rgba(96, 28, 26, 0.92)' : (exact ? 'rgba(12, 68, 56, 0.92)' : 'rgba(6, 16, 32, 0.88)');
          ctx.strokeStyle = isDeg ? '#ff9885' : (exact ? '#6ff5c8' : 'rgba(228, 185, 92, 0.65)');
          ctx.lineWidth = 1.5;
          const bw = Math.max(122, line2.length * 6.4 + 24);
          const bh = 38;
          this.roundRectPath(ctx, cw.x - bw * 0.5, cw.y - bh * 0.5, bw, bh, 11);
          ctx.fill();
          ctx.stroke();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isDeg ? '#ffc6ba' : (exact ? '#c2ffea' : '#ffe6a3');
          ctx.font = '700 13px ui-monospace, Consolas, monospace';
          ctx.fillText(line1, cw.x, cw.y - 6.5);
          ctx.fillStyle = 'rgba(205, 224, 240, 0.86)';
          ctx.font = '600 9px ui-monospace, Consolas, monospace';
          ctx.fillText(line2, cw.x, cw.y + 9.5);
          ctx.restore();
        }
      }
    }

    renderPoleSockets(ctx, time) {
      const poles = this.state.getActivePoles();
      if (!poles) return;
      for (let i = 0; i < poles.length; i++) {
        const p = poles[i];
        const w = gridToWorld(p.x, p.y);
        const isActive = i === this.state.poleIndex;
        const isHover = i === this.state.hoverPole;

        ctx.save();
        if (!isActive && poles.length > 1) {
          const pulse = 0.5 + Math.sin(time * 3.8 + i) * 0.5;
          ctx.strokeStyle = `rgba(242, 207, 126, ${0.35 + pulse * 0.45})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(w.x, w.y, 20 + pulse * 5, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Drilled brass socket plate
        ctx.fillStyle = isActive ? '#b88635' : '#4a3220';
        ctx.strokeStyle = isHover || isActive ? '#ffe49e' : '#c99b49';
        ctx.lineWidth = isHover ? 3 : 2;
        ctx.beginPath();
        ctx.arc(w.x, w.y, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner socket recess
        ctx.fillStyle = '#1b110b';
        ctx.beginPath();
        ctx.arc(w.x, w.y, 7, 0, Math.PI * 2);
        ctx.fill();

        // Socket letter label beside it (stays safely inside viewport margins)
        ctx.fillStyle = '#fff0c8';
        ctx.font = '700 10.5px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (w.y + 27 > Config.WORLD_H - 12) {
          ctx.textAlign = 'left';
          ctx.fillText(`POLE ${p.id}`, w.x + 25, w.y);
        } else {
          const labelY = p.y > Config.GRID_ROWS ? w.y + 26 : w.y - 26;
          ctx.fillText(`POLE ${p.id}`, w.x, labelY);
        }
        ctx.restore();
      }
    }

    /**
     * Signature Mechanical Polar Planimeter:
     * Knurled Brass Pole Pivot, Slotted Pole Arm + Tie Rod (L1),
     * Counterweight Ruby-Jewel Hinge, Inlaid Tracing Arm (L2),
     * Sliding Vernier Carriage, Spinning Spoked Measuring Wheel & Drum,
     * and Precision Optical Magnifying Pointer Reticle
     */
    renderPlanimeter(ctx, poleGrid, tracerGrid, L1, L2, wheelAngle, areaValue) {
      const poleW = gridToWorld(poleGrid.x, poleGrid.y);
      const targetW = gridToWorld(tracerGrid.x, tracerGrid.y);
      const L1px = L1 * Config.CELL;
      const L2px = L2 * Config.CELL;

      const elbowSign = poleGrid.x > 6 ? 1 : -1;
      const ik = MathUtil.solveTwoBoneIK(poleW, targetW, L1px, L2px, elbowSign);
      const elbow = ik.elbow;
      const tip = ik.target;

      // Live stylus drawing trail & glowing sweep ribbon behind the pointer
      const liveTrail = this.state && this.state.tracerTrail;
      if (liveTrail && liveTrail.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < liveTrail.length; i++) {
          const a = gridToWorld(liveTrail[i - 1].x, liveTrail[i - 1].y);
          const b = gridToWorld(liveTrail[i].x, liveTrail[i].y);
          const fade = Math.max(0, 1 - liveTrail[i].age / 0.45) * (i / liveTrail.length);
          ctx.strokeStyle = `rgba(246, 216, 138, ${fade * 0.55})`;
          ctx.lineWidth = 1.5 + fade * 3.0;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.restore();
      }
      const trail = this.state && this.state.sweepTrail;
      if (trail && trail.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const a = gridToWorld(trail[i - 1].x, trail[i - 1].y);
          const b = gridToWorld(trail[i].x, trail[i].y);
          const alpha = (i / trail.length) * 0.72;
          ctx.strokeStyle = `rgba(114, 245, 224, ${alpha})`;
          ctx.lineWidth = 2 + (i / trail.length) * 3.5;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Soft unified elevation shadows for mechanical linkage
      ctx.save();
      ctx.shadowColor = 'rgba(0, 4, 14, 0.44)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 7;

      // 1. Primary Connecting Rod / Pole Arm (L1) — Slotted Brushed Brass Truss + Parallel Tie-Rod
      this.drawArm(ctx, poleW, elbow, 12, '#c99b49', '#ffe399', '#6b4917', true);

      // 2. Tracing Arm (L2) — Inlaid Rosewood + Double Brass Rail
      this.drawArm(ctx, elbow, tip, 13, '#723820', '#c47548', '#38180c', false);
      ctx.restore();

      // 2b. Small brass counterweight stub extending behind the elbow joint
      const armAng = Math.atan2(tip.y - elbow.y, tip.x - elbow.x);
      ctx.save();
      ctx.translate(elbow.x, elbow.y);
      ctx.rotate(armAng);
      ctx.fillStyle = '#c99b49';
      ctx.strokeStyle = '#3d2812';
      ctx.lineWidth = 1.1;
      this.roundRectPath(ctx, -28, -5.5, 24, 11, 4);
      ctx.fill();
      ctx.stroke();
      // Knurled counterweight cylinder cap
      const cwG = ctx.createLinearGradient(0, -8, 0, 8);
      cwG.addColorStop(0, '#ffe8aa');
      cwG.addColorStop(0.5, '#c9963d');
      cwG.addColorStop(1, '#5d3e14');
      ctx.fillStyle = cwG;
      this.roundRectPath(ctx, -35, -8, 12, 16, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 3. Measuring Wheel Carriage mounted perpendicularly on Tracing Arm
      const wheelPos = {
        x: MathUtil.lerp(elbow.x, tip.x, 0.36),
        y: MathUtil.lerp(elbow.y, tip.y, 0.36)
      };
      this.drawMeasuringWheel(ctx, wheelPos, armAng, wheelAngle, areaValue);

      // 4. Weighted Knurled Brass Pole Pivot Weight (18 radial flutes + needle pin)
      ctx.save();
      ctx.translate(poleW.x, poleW.y);
      ctx.fillStyle = '#4a3114';
      ctx.strokeStyle = '#251708';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 17.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Radial knurling notches
      for (let i = 0; i < 18; i++) {
        const a = (i * Math.PI * 2) / 18;
        ctx.strokeStyle = i % 2 === 0 ? '#f6d88a' : '#8c6220';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 14.5, Math.sin(a) * 14.5);
        ctx.lineTo(Math.cos(a) * 17.2, Math.sin(a) * 17.2);
        ctx.stroke();
      }
      const poleGrad = ctx.createRadialGradient(-4, -4, 1.5, 0, 0, 14.5);
      poleGrad.addColorStop(0, '#fff3cc');
      poleGrad.addColorStop(0.55, '#c99b49');
      poleGrad.addColorStop(1, '#5c3c12');
      ctx.fillStyle = poleGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#33200a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Center steel pivot pin
      ctx.fillStyle = '#dce6f2';
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#263448';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();

      // 5. Horological Jewel Bearing Elbow Hinge (4 cap screws + crimson ruby)
      ctx.save();
      ctx.translate(elbow.x, elbow.y);
      ctx.fillStyle = '#d9ae5a';
      ctx.strokeStyle = '#4a3114';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        ctx.fillStyle = '#fff0c2';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 8.2, Math.sin(a) * 8.2, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      const ruby = ctx.createRadialGradient(-1.6, -1.6, 0.8, 0, 0, 5.2);
      ruby.addColorStop(0, '#ff9f8e');
      ruby.addColorStop(0.55, '#c92e2e');
      ruby.addColorStop(1, '#611014');
      ctx.fillStyle = ruby;
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe29a';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();

      // 6. Optical Magnifying Lens & Moving Stylus Pointer Reticle
      ctx.save();
      // Subtle translucent cyan optical glass fill
      ctx.fillStyle = 'rgba(79, 209, 197, 0.14)';
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 13.5, 0, Math.PI * 2);
      ctx.fill();
      // Curved glass specular reflection arc
      ctx.strokeStyle = 'rgba(220, 255, 250, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 9.5, Math.PI * 1.12, Math.PI * 1.56);
      ctx.stroke();
      // Brass magnifying bezel ring
      ctx.strokeStyle = '#f2cf78';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 13.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(42, 26, 10, 0.72)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 15, 0, Math.PI * 2);
      ctx.stroke();
      // Fine crosshairs + ruby stylus dot
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tip.x - 8, tip.y); ctx.lineTo(tip.x + 8, tip.y);
      ctx.moveTo(tip.x, tip.y - 8); ctx.lineTo(tip.x, tip.y + 8);
      ctx.stroke();
      ctx.fillStyle = '#4fd1c5';
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawArm(ctx, a, b, thickness, midCol, hiCol, edgeCol, isPoleArm) {
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(ang);

      // Parallel thin stabilizer tie-rod offset slightly along the pole arm
      if (isPoleArm && len > 60) {
        ctx.strokeStyle = 'rgba(242, 207, 120, 0.52)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(22, thickness * 0.85);
        ctx.lineTo(len - 22, thickness * 0.85);
        ctx.stroke();
        // Tiny mounting struts connecting tie-rod to beam
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(22, thickness * 0.35); ctx.lineTo(22, thickness * 0.85);
        ctx.moveTo(len - 22, thickness * 0.35); ctx.lineTo(len - 22, thickness * 0.85);
        ctx.stroke();
      }

      // Main chamfered arm body
      const grad = ctx.createLinearGradient(0, -thickness * 0.5, 0, thickness * 0.5);
      grad.addColorStop(0, hiCol);
      grad.addColorStop(0.5, midCol);
      grad.addColorStop(1, edgeCol);
      ctx.fillStyle = grad;
      this.roundRectPath(ctx, -6, -thickness * 0.5, len + 12, thickness, thickness * 0.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(32, 18, 8, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      if (isPoleArm) {
        // Recessed weight-saving truss slot & graduated scale ticks
        if (len > 80) {
          ctx.fillStyle = 'rgba(18, 28, 44, 0.55)';
          this.roundRectPath(ctx, 28, -2.2, len - 56, 4.4, 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(44, 28, 12, 0.42)';
        ctx.lineWidth = 1;
        for (let t = 24; t < len - 18; t += 16) {
          ctx.beginPath();
          ctx.moveTo(t, -thickness * 0.45);
          ctx.lineTo(t, -thickness * 0.14);
          ctx.stroke();
        }
      } else {
        // Twin brass inlay rail + riveted collars on rosewood tracing arm
        ctx.strokeStyle = 'rgba(246, 216, 138, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(16, -2.1); ctx.lineTo(len - 18, -2.1);
        ctx.moveTo(16, 2.1);  ctx.lineTo(len - 18, 2.1);
        ctx.stroke();
        // Sliding brass clamping collar near tip
        ctx.fillStyle = '#e5be66';
        ctx.strokeStyle = '#4a3114';
        ctx.lineWidth = 0.9;
        this.roundRectPath(ctx, len - 38, -thickness * 0.62, 10, thickness * 1.24, 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    drawMeasuringWheel(ctx, pos, armAng, wheelAngle, areaValue) {
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(armAng);

      // Perpendicular axle shaft & side counter drum (true polar planimeter silhouette!)
      ctx.strokeStyle = '#c8d6e6';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(0, 24);
      ctx.stroke();

      // Side-mounted cylindrical vernier odometer drum (ticks roll with areaValue!)
      ctx.fillStyle = '#182436';
      ctx.strokeStyle = '#d9aa4c';
      ctx.lineWidth = 1.2;
      this.roundRectPath(ctx, -7, 15, 14, 15, 3);
      ctx.fill();
      ctx.stroke();
      const drumShift = ((wheelAngle * 4) % 5 + 5) % 5;
      ctx.strokeStyle = 'rgba(255, 224, 148, 0.72)';
      ctx.lineWidth = 1;
      for (let d = 0; d < 3; d++) {
        const dy = 17 + ((d * 5 + drumShift) % 11);
        ctx.beginPath();
        ctx.moveTo(-5, dy);
        ctx.lineTo(5, dy);
        ctx.stroke();
      }

      // Main anodized carriage housing bracket
      ctx.fillStyle = '#142238';
      ctx.strokeStyle = '#d9aa4c';
      ctx.lineWidth = 1.6;
      this.roundRectPath(ctx, -19, -19, 38, 38, 8);
      ctx.fill();
      ctx.stroke();

      // Rotating 6-spoke knurled brass vernier integrating wheel
      ctx.save();
      ctx.rotate(wheelAngle);
      const wg = ctx.createRadialGradient(-2, -2, 1, 0, 0, 13.5);
      wg.addColorStop(0, '#fff0c2');
      wg.addColorStop(0.65, '#cfa042');
      wg.addColorStop(1, '#6f4c16');
      ctx.fillStyle = wg;
      ctx.strokeStyle = '#3a240b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#3e260c';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 11.8, Math.sin(a) * 11.8);
        ctx.stroke();
      }
      // Ruby vernier roll-index pin
      ctx.fillStyle = '#e03e2d';
      ctx.beginPath();
      ctx.arc(8.6, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();

      // Crisp upright floating dial readout pill (uses active unit & precision!)
      if (Math.abs(areaValue) >= 0.05) {
        const unitCode = (this.state && this.state.save && this.state.save.unit) || 'u';
        const prec = (this.state && this.state.save && this.state.save.precision !== undefined) ? Math.min(1, this.state.save.precision) : 1;
        ctx.save();
        const txt = `${areaValue >= 0 ? '+' : '−'}${PlanimeterEngine.formatArea(Math.abs(areaValue), unitCode, prec, false)}`;
        const tw = Math.max(48, txt.length * 7.2 + 16);
        const pillY = pos.y - 30;
        ctx.fillStyle = areaValue >= 0 ? 'rgba(14, 78, 64, 0.94)' : 'rgba(128, 36, 26, 0.94)';
        ctx.strokeStyle = '#f6d88a';
        ctx.lineWidth = 1.2;
        this.roundRectPath(ctx, pos.x - tw * 0.5, pillY - 10, tw, 20, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff8ea';
        ctx.font = '700 10.5px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, pos.x, pillY + 0.5);
        ctx.restore();
      }
    }

    /** Guided dashed blueprint square & pulsing next-corner beacon for Level 1 tutorial */
    renderTutorialGuide(ctx, time) {
      const st = this.state;
      if (st.mode !== 'PLAYING' || !st.tutorialActive || st.tutorialDismissed || st.closed) return;
      const guide = st.tutorialGuidePath;
      if (!guide || guide.length < 4) return;

      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -time * 18;
      ctx.strokeStyle = 'rgba(114, 245, 224, 0.48)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      guide.forEach((p, i) => {
        const w = gridToWorld(p.x, p.y);
        if (i === 0) ctx.moveTo(w.x, w.y); else ctx.lineTo(w.x, w.y);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      guide.forEach((p, i) => {
        const w = gridToWorld(p.x, p.y);
        ctx.fillStyle = 'rgba(10, 26, 48, 0.72)';
        ctx.strokeStyle = 'rgba(79, 209, 197, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(w.x, w.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(168, 255, 240, 0.85)';
        ctx.font = '700 9.5px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), w.x, w.y + 0.5);
      });

      const nextIdx = Math.min(st.vertices.length, guide.length - 1);
      const tgt = st.vertices.length >= 4 ? guide[0] : guide[nextIdx];
      const tw = gridToWorld(tgt.x, tgt.y);
      const pulse = 1 + Math.sin(time * 5.2) * 0.22;
      ctx.strokeStyle = st.vertices.length >= 3 ? '#ffe6a3' : '#4fd1c5';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(tw.x, tw.y, 16 * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    renderFX(ctx) {
      // Harmonic ripple rings
      for (const r of this.fx.ripples) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // Golden sparkles
      for (const p of this.fx.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Floating musical note particles ('♪', '♫', '♩', '♬')
      for (const np of this.fx.notes) {
        ctx.save();
        const a = Math.min(1, (np.life / np.maxLife) * 1.45);
        ctx.globalAlpha = Math.max(0, a);
        ctx.font = `700 ${Math.round(np.size)}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = np.color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = np.color;
        ctx.fillText(np.sym, np.x + Math.sin(np.swayPhase) * np.swayAmp, np.y);
        ctx.restore();
      }
      // Floating note / area pop labels
      for (const l of this.fx.labels) {
        ctx.save();
        const a = Math.min(1, (l.life / l.maxLife) * 1.4);
        ctx.globalAlpha = Math.max(0, a);
        ctx.font = `700 ${Math.round(14 * l.scale)}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(20, 12, 6, 0.85)';
        ctx.fillText(l.text, l.x + 1, l.y + 1.5);
        ctx.fillStyle = l.color;
        ctx.fillText(l.text, l.x, l.y);
        ctx.restore();
      }
    }

    renderHoverBadge(ctx) {
      const st = this.state;
      if ((st.mode !== 'PLAYING' && st.mode !== 'FREEPLAY') || !st.hoverPeg) return;

      const w = gridToWorld(st.hoverPeg.x, st.hoverPeg.y);
      let text = '';
      let bg = 'rgba(8, 20, 40, 0.9)';
      let fg = '#ffe6a3';

      if (!st.hoverStatus.ok) {
        text = st.hoverStatus.reason;
        bg = 'rgba(116, 28, 28, 0.94)';
        fg = '#ffe0d8';
      } else {
        const proj = st.getProjectedMetrics();
        if (proj) {
          if (st.mode === 'PLAYING') {
            const tol = st.getEffectiveTolerance(st.level);
            const exact = Math.abs(proj.absArea - st.level.targetArea) <= tol;
            const prefix = proj.isClosing ? 'Close: ' : '';
            text = `${prefix}${MathUtil.formatArea(proj.absArea)} / ${st.level.targetArea} u²`;
            if (exact) {
              bg = 'rgba(14, 72, 62, 0.94)';
              fg = '#a6ffe0';
            }
          } else {
            text = `${proj.signedArea >= 0 ? '+' : '−'}${MathUtil.formatArea(proj.absArea)} u²`;
          }
        } else {
          return;
        }
      }

      ctx.save();
      ctx.font = '700 11.5px ui-monospace, Consolas, monospace';
      const tw = ctx.measureText(text).width + 18;
      const bx = MathUtil.clamp(w.x - tw * 0.5, 16, Config.WORLD_W - tw - 16);
      const by = w.y - 34 < 16 ? w.y + 18 : w.y - 34;
      ctx.fillStyle = bg;
      ctx.strokeStyle = 'rgba(242, 207, 126, 0.55)';
      ctx.lineWidth = 1.2;
      this.roundRectPath(ctx, bx, by, tw, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + tw * 0.5, by + 12.5);
      ctx.restore();
    }
  }

  /* -------------------------------------------------------------------
     10. GAME ENGINE — Main Loop, Resize Observer & Ambient Menu Demo
     ------------------------------------------------------------------- */
  class GameEngine {
    constructor() {
      this.ui = this.collectUI();
      this.audio = new AudioEngine();
      this.fx = new FXSystem();
      this.marimba = new MarimbaInstrument(this.audio, this.fx);
      this.camera = new Camera2D(Config.WORLD_W, Config.WORLD_H);
      this.state = new GameStateManager(this.audio, this.fx, this.ui);
      this.state.marimba = this.marimba;
      this.renderer = new RenderingSystem(this.ui.canvas, this.state, this.fx, this.camera);
      this.input = new InputController(this.ui.canvas, this.state, this.renderer, this.camera);
      this.miniCanvas = this.ui.marimbaMiniCanvas;
      this.miniCtx = this.miniCanvas ? this.miniCanvas.getContext('2d') : null;
      this.miniDragging = false;
      this.miniLastNote = null;
      this.bindMiniMarimbaEvents();
      this.state.onResetView = () => {
        this.camera.reset();
        this.input.setPanMode(false);
      };

      this.lastTime = performance.now();
      this.elapsed = 0;

      // Ambient menu demo bowtie path
      this.demoPath = [
        { x: 1, y: 1 }, { x: 5, y: 1 }, { x: 7, y: 5 }, { x: 9, y: 5 },
        { x: 9, y: 1 }, { x: 7, y: 1 }, { x: 5, y: 5 }, { x: 1, y: 5 }
      ];

      this.bindUIButtons();
      this.renderer.resize();
      this._onResize = () => this.renderer.resize();
      window.addEventListener('resize', this._onResize);
      this.resizeObserver = null;
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(this._onResize);
        this.resizeObserver.observe(this.ui.canvas.parentElement);
      }
      this._onPageHide = () => this.destroy();
      window.addEventListener('pagehide', this._onPageHide);

      this._lastZoomText = '';
      this.rafId = requestAnimationFrame(ts => this.loop(ts));
    }

    destroy() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
        this.resizeObserver = null;
      }
      if (this._onResize) window.removeEventListener('resize', this._onResize);
      if (this._onPageHide) window.removeEventListener('pagehide', this._onPageHide);
      if (this.marimba) this.marimba.cancelSequences();
      if (this.state) this.state.cancelPendingWin();
      if (this.audio) this.audio.dispose();
    }

    collectUI() {
      const id = s => document.getElementById(s);
      return {
        canvas: id('game-canvas'),
        hudTop: id('hud-top'),
        hudBottom: id('hud-bottom'),
        hudLevelNum: id('hud-level-num'),
        hudLevelName: id('hud-level-name'),
        hudAreaVal: id('hud-area-val'),
        hudAreaTarget: id('hud-area-target'),
        hudAccVal: id('hud-acc-val'),
        hudLenVal: id('hud-len-val'),
        hudLenPar: id('hud-len-par'),
        hudScoreVal: id('hud-score-val'),
        hudTimerVal: id('hud-timer-val'),
        hudProgressFill: id('hud-progress-fill'),
        hudChimes: id('hud-chimes'),
        gaugeArea: id('gauge-area'),
        gaugeAcc: id('gauge-acc'),
        gaugeLen: id('gauge-len'),
        gaugeTimer: id('gauge-timer'),
        btnHudRestart: id('btn-hud-restart'),
        iconPause: id('icon-pause'),
        iconResume: id('icon-resume'),
        hintBanner: id('hint-banner'),
        hintText: id('hint-text'),
        footerStatus: id('footer-status'),
        freeplayBar: id('freeplay-bar'),
        sliderL1: id('slider-l1'),
        sliderL2: id('slider-l2'),
        valL1: id('val-l1'),
        valL2: id('val-l2'),
        btnFpBars: id('btn-fp-bars'),
        btnFpPole: id('btn-fp-pole'),
        btnFpClear: id('btn-fp-clear'),
        cameraDock: id('camera-dock'),
        camCoords: id('cam-coords'),
        btnCamPan: id('btn-cam-pan'),
        btnZoomOut: id('btn-zoom-out'),
        btnZoomReadout: id('btn-zoom-readout'),
        btnZoomIn: id('btn-zoom-in'),
        btnCamReset: id('btn-cam-reset'),
        mobileActionBar: id('mobile-action-bar'),
        btnMobConfirm: id('btn-mob-confirm'),
        btnMobUndo: id('btn-mob-undo'),
        btnMobPole: id('btn-mob-pole'),
        btnMobKeys: id('btn-mob-keys'),
        btnMobPan: id('btn-mob-pan'),
        btnMobClear: id('btn-mob-clear'),
        overlayMenu: id('overlay-menu'),
        overlayLevels: id('overlay-levels'),
        overlayInstructions: id('overlay-instructions'),
        overlaySettings: id('overlay-settings'),
        overlayPause: id('overlay-pause'),
        overlayFailed: id('overlay-failed'),
        overlayFinalVictory: id('overlay-final-victory'),
        overlayComplete: id('overlay-complete'),
        phaseBanner: id('phase-banner'),
        pbEyebrow: id('pb-eyebrow'),
        pbTitle: id('pb-title'),
        mcChallengeBar: id('mc-challenge-bar'),
        mcPhasePill: id('mc-phase-pill'),
        mcAttemptsPips: id('mc-attempts-pips'),
        failEyebrow: id('fail-eyebrow'),
        failTitle: id('fail-title'),
        failNote: id('fail-note'),
        failStatArea: id('fail-stat-area'),
        failStatTime: id('fail-stat-time'),
        failStatMistakes: id('fail-stat-mistakes'),
        btnFailRetry: id('btn-fail-retry'),
        btnFailLevels: id('btn-fail-levels'),
        btnFailMenu: id('btn-fail-menu'),
        fvStars: id('fv-stars'),
        fvTotalScore: id('fv-total-score'),
        fvRunSummary: id('fv-run-summary'),
        fvTotalStars: id('fv-total-stars'),
        fvCleared: id('fv-cleared'),
        fvAvgAcc: id('fv-avg-acc'),
        fvAch: id('fv-ach'),
        btnFvReplay: id('btn-fv-replay'),
        btnFvLevels: id('btn-fv-levels'),
        btnFvMenu: id('btn-fv-menu'),
        menuStarsSummary: id('menu-stars-summary'),
        playBtnTag: id('play-btn-tag'),
        levelsGrid: id('levels-grid'),
        totalStarsBadge: id('total-stars-badge'),
        completeEyebrow: id('complete-eyebrow'),
        completeTitle: id('complete-title'),
        completeStars: id('complete-stars'),
        completeGradePill: id('complete-grade-pill'),
        completeGradeLabel: id('complete-grade-label'),
        sbpAccPts: id('sbp-acc-pts'),
        sbpAccFill: id('sbp-acc-fill'),
        sbpMarimbaPts: id('sbp-marimba-pts'),
        sbpMarimbaFill: id('sbp-marimba-fill'),
        sbpTimePts: id('sbp-time-pts'),
        sbpTimeFill: id('sbp-time-fill'),
        sbpCleanPts: id('sbp-clean-pts'),
        sbpCleanFill: id('sbp-clean-fill'),
        statArea: id('stat-area'),
        statAccuracy: id('stat-accuracy'),
        statTime: id('stat-time'),
        statMistakes: id('stat-mistakes'),
        statMarimba: id('stat-marimba'),
        statLen: id('stat-len'),
        statChord: id('stat-chord'),
        missionCard: id('mission-card'),
        mcTimer: id('mc-timer'),
        mcShapeBadge: id('mc-shape-badge'),
        mcTol: id('mc-tolerance'),
        mcAccuracy: id('mc-accuracy'),
        btnMcToggle: id('btn-mc-toggle'),
        mcBrief: id('mc-brief'),
        chkBoundary: id('chk-boundary'),
        chkArea: id('chk-area'),
        chkAreaLbl: id('chk-area-lbl'),
        chkBars: id('chk-bars'),
        chkBarsLbl: id('chk-bars-lbl'),
        chkChord: id('chk-chord'),
        mcMistakes: id('mc-mistakes'),
        btnMcChord: id('btn-mc-chord'),
        btnMcKeys: id('btn-mc-keys'),
        btnMcMath: id('btn-mc-math'),
        mcFeedback: id('mc-feedback'),
        mcProgressFill: id('mc-progress-fill'),
        btnPlay: id('btn-play'),
        btnOpenLevels: id('btn-open-levels'),
        btnUnlockAll: id('btn-unlock-all'),
        catalogHeading: id('catalog-heading'),
        catCompleted: id('cat-completed'),
        catTotalScore: id('cat-total-score'),
        catAvgAcc: id('cat-avg-acc'),
        catAchCount: id('cat-ach-count'),
        catProgressFill: id('cat-progress-fill'),
        tabFolios: id('tab-folios'),
        tabFoliosCount: id('tab-folios-count'),
        tabAchievements: id('tab-achievements'),
        tabAchCount: id('tab-ach-count'),
        catalogFilters: id('catalog-filters'),
        achievementsGrid: id('achievements-grid'),
        achToast: id('ach-toast'),
        achToastIcon: id('ach-toast-icon'),
        achToastTitle: id('ach-toast-title'),
        achToastDesc: id('ach-toast-desc'),
        statNewBest: id('stat-new-best'),
        statRecordMeta: id('stat-record-meta'),
        completeAchievements: id('complete-achievements'),
        tutorialBanner: id('tutorial-banner'),
        tutSteps: id('tut-steps'),
        tutTitle: id('tut-title'),
        tutDesc: id('tut-desc'),
        btnTutSkip: id('btn-tut-skip'),
        completeUnlockBadge: id('complete-unlock-badge'),
        completeUnlockText: id('complete-unlock-text'),
        statScore: id('stat-score'),
        statScoreBreak: id('stat-score-break'),
        btnOpenInstructions: id('btn-open-instructions'),
        btnOpenSettings: id('btn-open-settings'),
        btnOpenMarimba: id('btn-open-marimba'),
        btnFreeplay: id('btn-freeplay'),
        marimbaStudioBar: id('marimba-studio-bar'),
        msNote: id('ms-note'),
        msFreq: id('ms-freq'),
        msWave: id('ms-wave'),
        btnMsTarget: id('btn-ms-target'),
        btnMsChord: id('btn-ms-chord'),
        btnMsScale: id('btn-ms-scale'),
        btnMsClear: id('btn-ms-clear'),
        btnMsPlay: id('btn-ms-play'),
        marimbaDrawer: id('marimba-drawer'),
        marimbaMiniCanvas: id('marimba-mini-canvas'),
        drawerFeedback: id('drawer-feedback'),
        btnDrawerCmd: id('btn-drawer-cmd'),
        btnCloseMarimba: id('btn-close-marimba'),
        btnHudMarimba: id('btn-hud-marimba'),
        btnLevelsBack: id('btn-levels-back'),
        btnInstructionsBack: id('btn-instructions-back'),
        btnInstructionsPlay: id('btn-instructions-play'),
        controlsGuide: id('controls-guide'),
        cgLiveReadout: id('cg-live-readout'),
        manualControlsList: id('manual-controls-list'),
        btnSettingsBack: id('btn-settings-back'),
        btnSettingsDone: id('btn-settings-done'),
        toggleAudio: id('toggle-audio'),
        sliderVolume: id('slider-volume'),
        labelVolume: id('label-volume'),
        sliderMusic: id('slider-music'),
        labelMusic: id('label-music'),
        sliderSfx: id('slider-sfx'),
        labelSfx: id('label-sfx'),
        sliderDuration: id('slider-duration'),
        labelDuration: id('label-duration'),
        sliderResonance: id('slider-resonance'),
        labelResonance: id('label-resonance'),
        selectScale: id('select-scale'),
        selectMsScale: id('select-ms-scale'),
        btnTestChime: id('btn-test-chime'),
        toggleGuides: id('toggle-guides'),
        segGrid: id('seg-grid'),
        segUnit: id('seg-unit'),
        segPrecision: id('seg-precision'),
        segDifficulty: id('seg-difficulty'),
        toggleMotion: id('toggle-motion'),
        btnHudInspector: id('btn-hud-inspector'),
        inspectorDrawer: id('inspector-drawer'),
        btnCloseInspector: id('btn-close-inspector'),
        inspStatus: id('insp-status'),
        btnInspUnit: id('btn-insp-unit'),
        btnInspPrec: id('btn-insp-prec'),
        inspReason: id('insp-reason'),
        inspArea: id('insp-area'),
        inspPerim: id('insp-perim'),
        inspWinding: id('insp-winding'),
        inspCentroid: id('insp-centroid'),
        inspBounds: id('insp-bounds'),
        inspCompact: id('insp-compact'),
        inspShoelace: id('insp-shoelace'),
        toggleShoelaceVis: id('toggle-shoelace-vis'),
        btnSweepTrace: id('btn-sweep-trace'),
        labelProgressCount: id('label-progress-count'),
        btnResetSave: id('btn-reset-save'),
        btnHome: id('btn-home'),
        btnLevelsHud: id('btn-levels-hud'),
        btnHint: id('btn-hint'),
        btnHudHelp: id('btn-hud-help'),
        btnHudSettings: id('btn-hud-settings'),
        btnCloseHint: id('btn-close-hint'),
        btnUndo: id('btn-undo'),
        btnClear: id('btn-clear'),
        btnPole: id('btn-pole'),
        btnMute: id('btn-mute'),
        iconSoundOn: id('icon-sound-on'),
        iconSoundOff: id('icon-sound-off'),
        btnPause: id('btn-pause'),
        btnResume: id('btn-resume'),
        btnPauseRestart: id('btn-pause-restart'),
        btnPauseLevels: id('btn-pause-levels'),
        btnPauseSettings: id('btn-pause-settings'),
        btnPauseMenu: id('btn-pause-menu'),
        btnNextLevel: id('btn-next-level'),
        btnCompleteRetry: id('btn-complete-retry'),
        btnCompleteLevels: id('btn-complete-levels')
      };
    }

    bindUIButtons() {
      const u = this.ui;
      const s = this.state;
      const click = (el, fn) => el && el.addEventListener('click', () => {
        this.audio.unlock();
        if (el !== u.btnMute) {
          this.audio.playButton(el.classList.contains('lab-btn-primary') ? 'primary' : 'tap');
        }
        fn();
      });

      // Main Menu
      click(u.btnPlay, () => s.startLevel(s.getNextPlayableIndex()));
      click(u.btnOpenLevels, () => s.openOverlay('LEVEL_SELECT'));
      click(u.btnOpenInstructions, () => s.openOverlay('INSTRUCTIONS'));
      click(u.btnOpenSettings, () => s.openOverlay('SETTINGS'));
      click(u.btnOpenMarimba, () => s.openMarimbaStudio());
      click(u.btnFreeplay, () => s.startFreeplay());
      click(u.btnHudMarimba, () => s.toggleMarimbaDrawer());
      click(u.btnCloseMarimba, () => s.toggleMarimbaDrawer());
      click(u.btnDrawerCmd, () => {
        this.marimba.commandMode = !this.marimba.commandMode;
        u.btnDrawerCmd.classList.toggle('active', this.marimba.commandMode);
        u.btnDrawerCmd.textContent = this.marimba.commandMode ? 'Commands ON' : 'Jam Mode';
        s.setDrawerFeedback(
          this.marimba.commandMode ? 'Musical Command Mode active' : 'Free Jam Mode — tap any key to audition',
          'ok'
        );
      });
      click(u.btnHudInspector, () => s.toggleInspectorDrawer());
      click(u.btnCloseInspector, () => s.toggleInspectorDrawer());

      // Mission Briefing Card quick controls
      click(u.btnMcToggle, () => {
        if (!u.missionCard) return;
        const collapsed = u.missionCard.classList.toggle('collapsed');
        u.btnMcToggle.textContent = collapsed ? '+' : '−';
      });
      click(u.btnMcChord, () => s.auditionMissionChord());
      click(u.btnTutSkip, () => s.dismissTutorial());
      click(u.btnUnlockAll, () => {
        s.save.unlockedAll = !s.save.unlockedAll;
        s.persistSave();
        s.renderLevelSelectGrid();
        this.audio.playCommandSuccess(s.save.unlockedAll ? 'E5' : 'A4');
      });
      click(u.tabFolios, () => {
        s.catalogTab = 'folios';
        s.renderLevelSelectGrid();
        this.audio.playPeg(1);
      });
      click(u.tabAchievements, () => {
        s.catalogTab = 'achievements';
        s.renderLevelSelectGrid();
        this.audio.playPeg(3);
      });
      if (u.catalogFilters) {
        u.catalogFilters.querySelectorAll('.filter-chip').forEach(btn => {
          btn.addEventListener('click', () => {
            this.audio.unlock();
            s.catalogFilter = btn.dataset.filter || 'all';
            s.renderLevelSelectGrid();
            this.audio.playPeg(0);
          });
        });
      }
      click(u.btnMcKeys, () => s.toggleMarimbaDrawer());
      click(u.btnMcMath, () => s.toggleInspectorDrawer());

      // Measurement unit, precision & Shoelace vector controls
      const setUnit = code => {
        if (!Config.UNITS[code]) return;
        s.save.unit = code;
        s.persistSave();
        s.syncSettingsUI();
        s.syncHUD();
      };
      const setPrecision = p => {
        if (![0, 1, 2].includes(p)) return;
        s.save.precision = p;
        s.persistSave();
        s.syncSettingsUI();
        s.syncHUD();
      };
      if (u.segUnit) {
        u.segUnit.querySelectorAll('.seg-btn').forEach(btn => {
          btn.addEventListener('click', () => setUnit(btn.dataset.unit));
        });
      }
      if (u.segPrecision) {
        u.segPrecision.querySelectorAll('.seg-btn').forEach(btn => {
          btn.addEventListener('click', () => setPrecision(Number(btn.dataset.prec)));
        });
      }
      if (u.segDifficulty) {
        u.segDifficulty.querySelectorAll('.seg-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const d = btn.dataset.diff;
            if (!Config.DIFFICULTY[d]) return;
            s.save.difficulty = d;
            s.persistSave();
            s.syncSettingsUI();
            if (s.mode === 'PLAYING') s.syncHUD();
          });
        });
      }
      click(u.btnInspUnit, () => {
        const idx = Config.UNIT_ORDER.indexOf(s.save.unit);
        setUnit(Config.UNIT_ORDER[(idx + 1) % Config.UNIT_ORDER.length]);
      });
      click(u.btnInspPrec, () => {
        setPrecision((s.save.precision + 1) % 3);
      });
      click(u.toggleShoelaceVis, () => {
        s.save.showShoelace = !s.save.showShoelace;
        s.persistSave();
        s.syncSettingsUI();
      });
      click(u.btnSweepTrace, () => {
        if (!s.startBoundarySweep()) {
          s.audio.playCommandError();
          u.footerStatus.textContent = 'Close a polygon first to animate a boundary sweep.';
        }
      });

      // Marimba Studio Controls
      click(u.btnMsTarget, () => {
        this.marimba.targetMode = !this.marimba.targetMode;
        u.btnMsTarget.classList.toggle('active', this.marimba.targetMode);
      });
      click(u.btnMsChord, () => this.marimba.playChord());
      click(u.btnMsScale, () => this.marimba.playScaleRun(s.save.scale));
      click(u.btnMsClear, () => this.marimba.clearTargets());
      click(u.btnMsPlay, () => s.startLevel(s.getNextPlayableIndex()));

      // Scale selectors (synced between Marimba Studio & Settings!)
      const onScaleChange = val => {
        if (!Config.SCALES[val]) return;
        s.save.scale = val;
        this.audio.setScale(val);
        s.persistSave();
        s.syncSettingsUI();
      };
      if (u.selectMsScale) {
        u.selectMsScale.addEventListener('change', () => onScaleChange(u.selectMsScale.value));
      }
      if (u.selectScale) {
        u.selectScale.addEventListener('change', () => onScaleChange(u.selectScale.value));
      }

      // Note Duration & Tube Resonance sliders
      if (u.sliderDuration) {
        u.sliderDuration.addEventListener('input', () => {
          const d = MathUtil.clamp(parseFloat(u.sliderDuration.value), 0.4, 2.4);
          s.save.noteDuration = d;
          this.audio.setDuration(d);
          s.persistSave();
          if (u.labelDuration) u.labelDuration.textContent = `${d.toFixed(2)} s`;
        });
      }
      if (u.sliderResonance) {
        u.sliderResonance.addEventListener('input', () => {
          const r = MathUtil.clamp(parseInt(u.sliderResonance.value, 10) / 100, 0, 1);
          s.save.resonance = r;
          this.audio.setResonance(r);
          s.persistSave();
          if (u.labelResonance) u.labelResonance.textContent = `${Math.round(r * 100)}%`;
        });
      }
      click(u.btnLevelsBack, () => s.closeOverlay());

      // Instructions & Settings Overlays
      click(u.btnInstructionsBack, () => s.closeOverlay());
      click(u.btnInstructionsPlay, () => s.startLevel(s.getNextPlayableIndex()));
      if (u.controlsGuide) {
        u.controlsGuide.querySelectorAll('.cg-tab').forEach(tab => {
          tab.addEventListener('click', () => {
            this.audio.unlock();
            const cat = tab.dataset.cg || 'all';
            u.controlsGuide.querySelectorAll('.cg-tab').forEach(t => t.classList.toggle('active', t === tab));
            if (u.manualControlsList) {
              u.manualControlsList.querySelectorAll('.ctrl-chip').forEach(chip => {
                chip.classList.toggle('hidden', cat !== 'all' && chip.dataset.cg !== cat);
              });
            }
            this.audio.playPeg(1);
          });
        });
        if (u.manualControlsList) {
          u.manualControlsList.querySelectorAll('.ctrl-chip').forEach(chip => {
            chip.addEventListener('click', () => {
              this.audio.unlock();
              u.manualControlsList.querySelectorAll('.ctrl-chip').forEach(c => c.classList.remove('is-highlighted'));
              chip.classList.add('is-highlighted');
              if (u.cgLiveReadout) u.cgLiveReadout.textContent = chip.dataset.desc || '';
              this.audio.playPeg(2);
            });
          });
        }
      }
      click(u.btnSettingsBack, () => s.closeOverlay());
      click(u.btnSettingsDone, () => s.closeOverlay());

      // Settings Controls
      click(u.toggleAudio, () => s.toggleMute());
      u.sliderVolume.addEventListener('input', () => {
        const v = MathUtil.clamp(parseInt(u.sliderVolume.value, 10) / 100, 0, 1);
        s.save.volume = v;
        if (v > 0 && s.save.muted) {
          s.save.muted = false;
          this.audio.setMuted(false);
          s.syncMuteUI();
        }
        this.audio.setVolume(v);
        s.persistSave();
        u.labelVolume.textContent = `${Math.round(v * 100)}%`;
        s.syncSettingsUI();
      });
      if (u.sliderMusic) {
        u.sliderMusic.addEventListener('input', () => {
          const mv = MathUtil.clamp(parseInt(u.sliderMusic.value, 10) / 100, 0, 1);
          s.save.musicVolume = mv;
          this.audio.setMusicVolume(mv);
          s.persistSave();
          if (u.labelMusic) u.labelMusic.textContent = `${Math.round(mv * 100)}%`;
        });
      }
      if (u.sliderSfx) {
        u.sliderSfx.addEventListener('input', () => {
          const sv = MathUtil.clamp(parseInt(u.sliderSfx.value, 10) / 100, 0, 1);
          s.save.sfxVolume = sv;
          this.audio.setSfxVolume(sv);
          s.persistSave();
          if (u.labelSfx) u.labelSfx.textContent = `${Math.round(sv * 100)}%`;
        });
      }
      click(u.btnTestChime, () => {
        this.audio.playNote('C4', 0.48, 0);
        this.audio.playNote('E4', 0.44, 0.08);
        this.audio.playNote('G4', 0.42, 0.16);
      });
      click(u.toggleGuides, () => {
        s.save.showGuides = !s.save.showGuides;
        s.persistSave();
        s.syncSettingsUI();
      });
      click(u.toggleMotion, () => {
        s.save.reducedMotion = !s.save.reducedMotion;
        this.fx.reducedMotion = s.save.reducedMotion;
        s.persistSave();
        s.syncSettingsUI();
      });
      u.segGrid.querySelectorAll('.seg-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          s.save.gridStyle = btn.dataset.grid;
          s.persistSave();
          this.renderer.buildProceduralTextures();
          s.syncSettingsUI();
        });
      });
      click(u.btnResetSave, () => {
        if (!s.resetConfirmArmed) {
          s.resetConfirmArmed = true;
          u.btnResetSave.textContent = 'Confirm Reset';
          u.btnResetSave.classList.add('confirming');
          clearTimeout(s.resetConfirmTimer);
          s.resetConfirmTimer = setTimeout(() => {
            s.resetConfirmArmed = false;
            u.btnResetSave.textContent = 'Reset Data';
            u.btnResetSave.classList.remove('confirming');
          }, 3000);
        } else {
          clearTimeout(s.resetConfirmTimer);
          s.resetConfirmArmed = false;
          u.btnResetSave.textContent = 'Reset Data';
          u.btnResetSave.classList.remove('confirming');
          s.resetProgress();
          this.audio.playPoleClack();
        }
      });

      // HUD
      click(u.btnHome, () => s.setMode('MENU'));
      click(u.btnLevelsHud, () => s.openOverlay('LEVEL_SELECT'));
      click(u.btnHint, () => s.toggleHint());
      click(u.btnHudHelp, () => s.openOverlay('INSTRUCTIONS'));
      click(u.btnHudSettings, () => s.openOverlay('SETTINGS'));
      click(u.btnCloseHint, () => {
        u.hintBanner.classList.add('hidden');
        u.btnHint.classList.remove('active');
      });
      click(u.btnUndo, () => s.undoVertex());
      click(u.btnClear, () => s.clearLoop());
      click(u.btnHudRestart, () => {
        if (s.mode === 'FREEPLAY') s.startFreeplay();
        else s.startLevel(s.levelIndex);
      });
      click(u.btnPole, () => s.switchPole());
      click(u.btnMute, () => s.toggleMute());
      click(u.btnPause, () => s.togglePause());

      // Pause
      click(u.btnResume, () => s.togglePause());
      click(u.btnPauseRestart, () => {
        if (s.resumeTarget === 'FREEPLAY') s.startFreeplay();
        else s.startLevel(s.levelIndex);
      });
      click(u.btnPauseLevels, () => s.openOverlay('LEVEL_SELECT'));
      click(u.btnPauseSettings, () => s.openOverlay('SETTINGS'));
      click(u.btnPauseMenu, () => s.setMode('MENU'));

      // Level Complete
      click(u.btnNextLevel, () => {
        if (s.levelIndex < LevelLibrary.length - 1) s.startLevel(s.levelIndex + 1);
        else s.startLevel(0);
      });
      click(u.btnCompleteRetry, () => s.startLevel(s.levelIndex));
      click(u.btnCompleteLevels, () => s.setMode('LEVEL_SELECT'));
      click(u.btnFailRetry, () => s.startLevel(s.levelIndex));
      click(u.btnFailLevels, () => s.openOverlay('LEVEL_SELECT'));
      click(u.btnFailMenu, () => s.setMode('MENU'));
      click(u.btnFvReplay, () => s.startLevel(0));
      click(u.btnFvLevels, () => s.openOverlay('LEVEL_SELECT'));
      click(u.btnFvMenu, () => s.setMode('MENU'));

      // Mobile Touch Quick-Action Bar
      click(u.btnMobConfirm, () => {
        if (s.closed) s.onLoopClosed();
        else if (s.vertices.length >= 3) s.handlePegClick({ x: s.vertices[0].x, y: s.vertices[0].y });
      });
      click(u.btnMobUndo, () => s.undoVertex());
      click(u.btnMobPole, () => s.switchPole());
      click(u.btnMobKeys, () => s.toggleMarimbaDrawer());
      click(u.btnMobPan, () => this.input.setPanMode(!this.input.panMode));
      click(u.btnMobClear, () => s.clearLoop());

      // Freeplay Controls
      u.sliderL1.addEventListener('input', () => {
        s.L1 = parseFloat(u.sliderL1.value);
        u.valL1.textContent = s.L1.toFixed(1);
      });
      u.sliderL2.addEventListener('input', () => {
        s.L2 = parseFloat(u.sliderL2.value);
        u.valL2.textContent = s.L2.toFixed(1);
      });
      click(u.btnFpBars, () => {
        FREEPLAY_BARS.forEach((b, i) => {
          this.audio.playNote(b.note, 0.42, i * 0.11);
          setTimeout(() => {
            this.fx.triggerBarVibration(b.id, 1.35);
            this.fx.spawnRipple(b.x, b.y, '#f6d88a', 1.15);
          }, i * 110);
        });
      });
      click(u.btnFpPole, () => {
        s.movingPoleMode = !s.movingPoleMode;
        u.btnFpPole.classList.toggle('active', s.movingPoleMode);
        u.footerStatus.textContent = s.movingPoleMode
          ? 'Click anywhere around the board to drop the brass pole.'
          : 'Pole placement cancelled.';
      });
      click(u.btnFpClear, () => s.clearLoop());

      // Camera Controls
      click(u.btnCamPan, () => this.input.setPanMode(!this.input.panMode));
      click(u.btnZoomOut, () => this.camera.zoomAt(1 / 1.2, this.camera.viewW * 0.5, this.camera.viewH * 0.5));
      click(u.btnZoomIn, () => this.camera.zoomAt(1.2, this.camera.viewW * 0.5, this.camera.viewH * 0.5));
      click(u.btnZoomReadout, () => this.camera.reset());
      click(u.btnCamReset, () => this.camera.reset());
    }

    bindMiniMarimbaEvents() {
      const c = this.miniCanvas;
      if (!c) return;
      const toMini = e => {
        const r = c.getBoundingClientRect();
        return {
          x: ((e.clientX - r.left) / Math.max(1, r.width)) * c.width,
          y: ((e.clientY - r.top) / Math.max(1, r.height)) * c.height
        };
      };
      c.addEventListener('pointerdown', e => {
        this.audio.unlock();
        const pt = toMini(e);
        const touchPad = e.pointerType === 'touch' ? 5 : 0;
        const hit = this.marimba.hitTest(pt.x, pt.y, true, touchPad);
        if (hit) {
          this.miniDragging = true;
          this.miniLastNote = hit.key.note;
          if (this.marimba.commandMode && (this.state.mode === 'PLAYING' || this.state.mode === 'FREEPLAY')) {
            if (hit.key.note === 'C4' && this.state.tutorialActive && this.state.tutorialStep === 0) {
              this.state.chordAuditioned = true;
              this.marimba.strikeNote('C4', 0.88, 'user', hit.hitRatio);
              this.marimba.flashKeyFeedback('C4', 'ok');
              this.state.setDrawerFeedback('♪ C4 heard! Now move pointer to (4, 2)', 'ok');
              this.state.syncTutorial();
            } else {
              this.state.executeMarimbaCommand(hit.key.note, hit.hitRatio);
            }
          } else {
            this.marimba.strikeNote(hit.key.note, 0.85, 'user', hit.hitRatio);
            if (hit.key.note === 'C4' && this.state.tutorialActive && this.state.tutorialStep === 0) {
              this.state.chordAuditioned = true;
              this.state.syncTutorial();
            }
            this.state.setDrawerFeedback(`♪ ${hit.key.note} (${(Config.NOTES[hit.key.note] || 440).toFixed(1)} Hz)`, 'ok');
          }
          try { c.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });
      c.addEventListener('pointermove', e => {
        const pt = toMini(e);
        const hit = this.marimba.hitTest(pt.x, pt.y, true);
        this.marimba.hoveredNote = hit ? hit.key.note : null;
        if (this.miniDragging && !this.marimba.commandMode && hit && hit.key.note !== this.miniLastNote) {
          this.miniLastNote = hit.key.note;
          this.marimba.strikeNote(hit.key.note, 0.78, 'user', hit.hitRatio);
        }
      });
      const stopMini = () => {
        this.miniDragging = false;
        this.miniLastNote = null;
      };
      c.addEventListener('pointerup', stopMini);
      c.addEventListener('pointercancel', stopMini);
      c.addEventListener('pointerleave', () => { this.marimba.hoveredNote = null; });
    }

    computeAmbientDemo() {
      const p = this.demoPath;
      const t = (this.elapsed * 0.14) % 1;
      const segF = t * p.length;
      const idx = Math.floor(segF) % p.length;
      const next = (idx + 1) % p.length;
      const frac = segF - Math.floor(segF);
      const tracer = {
        x: MathUtil.lerp(p[idx].x, p[next].x, frac),
        y: MathUtil.lerp(p[idx].y, p[next].y, frac)
      };
      return {
        pole: { x: 6.0, y: 8.95 },
        L1: 6.6,
        L2: 6.6,
        path: p,
        tracer,
        area: 8,
        wheelAngle: this.elapsed * 0.8
      };
    }

    loop(now) {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Config.MAX_DT, Math.max(0.001, rawDt));
      this.elapsed += dt;

      if (this.state.mode !== 'PAUSED') {
        this.state.update(dt);
        this.fx.update(dt);
        this.marimba.update(dt);
        this.camera.update(dt, !!this.state.save.reducedMotion);
        const zTxt = `${Math.round(this.camera.zoom * 100)}%`;
        if (this.ui.btnZoomReadout && this._lastZoomText !== zTxt) {
          this._lastZoomText = zTxt;
          this.ui.btnZoomReadout.textContent = zTxt;
        }
        // Feed gentle pointer lateral tilt + shake into the live spirit-level bubble
        const tilt = ((this.state.tracerGrid.x - 6) / 6) * 0.42 + this.fx.getShakeOffset().x * 0.14;
        this.fx.updateSpiritLevel(dt, tilt);
      }

      const ambient = (
        this.state.mode === 'MENU' ||
        this.state.mode === 'LEVEL_SELECT' ||
        this.state.mode === 'INSTRUCTIONS' ||
        this.state.mode === 'SETTINGS'
      )
        ? this.computeAmbientDemo()
        : null;
      this.renderer.render(this.elapsed, ambient);

      // Render synced interactive 20-key mini-marimba drawer when open
      if (this.miniCtx && this.ui.marimbaDrawer && !this.ui.marimbaDrawer.classList.contains('hidden')) {
        this.miniCtx.clearRect(0, 0, this.miniCanvas.width, this.miniCanvas.height);
        this.marimba.render(this.miniCtx, this.elapsed, { compact: true, showKbd: false });
      }

      this.rafId = requestAnimationFrame(ts => this.loop(ts));
    }
  }

  /* -------------------------------------------------------------------
     BOOT
     ------------------------------------------------------------------- */
  window.addEventListener('DOMContentLoaded', () => {
    // Expose nothing to global scope except clean debug hook if desired
    new GameEngine();
  });
})();
