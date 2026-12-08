import { useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import { usePreferences } from "./preferences-context";
import { L } from "./l";
import { LifeContext, createLifeStore } from "./life-context";

/*
 * Conway's Game of Life, played on the page itself. The whole page behind the
 * content is the board, and everything you can read is solid ground: no cell can
 * be born on a line of text, a link or a button. So life grows in the margins and
 * gaps, spaceships drift through them, and whatever flies into the words sparks
 * and breaks apart. Click an empty spot to launch a glider, or drag to draw.
 */

const CELL = 8;
const DOT = 6;
const TICK_MS = 80;
// A cell that has stayed alive this many generations starts to fade, and dies at MAX_AGE,
// so the debris from crashes cleans itself up instead of piling up around the text.
const FADE_FROM = 250;
const MAX_AGE = 500;
const LIVE_ALPHA = 0.75;
const COLORS = { dark: "#22d3ee", light: "#0891b2" };
const SPAWN_EVERY_MS = [3500, 8000];
const CROWDED = 260;
const NAVBAR_HEIGHT = 56;
const MAX_CANVAS_PIXELS = 16_000_000;

const SOLID = "a, button, input, textarea, select, canvas, svg, img, [data-life-solid]";
const INTERACTIVE = "a, button, input, textarea, select, label, [data-life-solid]";
// Mutations inside these do not move any text, so they need no new map of the solid ground.
const QUIET = "[data-life-solid], [data-life-quiet]";

const GLIDER = [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]]; // heading down and to the right
const SPACESHIP = [[1, 0], [4, 0], [0, 1], [0, 2], [4, 2], [0, 3], [1, 3], [2, 3], [3, 3]]; // heading left

const gliderCells = (dx, dy) => GLIDER.map(([x, y]) => [dx > 0 ? x : 2 - x, dy > 0 ? y : 2 - y]);
// Turned and mirrored to fly in (dx, dy): sideways it is 5×4 cells, upright 4×5.
const spaceshipCells = (dx, dy, flip) =>
  SPACESHIP.map(([x, y]) => {
    const along = dx < 0 || dy < 0 ? x : 4 - x;
    const across = flip ? 3 - y : y;
    return dy ? [across, along] : [along, across];
  });
const DIAGONALS = [[1, 1], [-1, 1], [1, -1], [-1, -1]];

const fade = (age) =>
  age < FADE_FROM ? 1 : 1 - (0.75 * (age - FADE_FROM)) / (MAX_AGE - FADE_FROM);
const between = ([min, max]) => min + Math.random() * (max - min);

function createLife({ root, canvas, ghost, theme, onStats }) {
  const context = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let cols = 0;
  let rows = 0;
  let cells = new Uint8Array(0);
  let next = new Uint8Array(0);
  let age = new Uint16Array(0);
  let solid = new Uint8Array(0);
  let glow = new Float32Array(0);
  let queued = new Uint8Array(0);
  let queue = []; // cells whose drawing is out of date
  let box = null; // [left, top, right, bottom] around every live cell
  let population = 0;
  let generation = 0;
  let running = !reduceMotion;
  let color = COLORS[theme] ?? COLORS.dark;

  const index = (c, r) => r * cols + c;
  const inside = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows;

  const touch = (i) => {
    if (!queued[i]) {
      queued[i] = 1;
      queue.push(i);
    }
  };

  const grow = (c, r) => {
    if (!box) {
      box = [c, r, c, r];
      return;
    }
    if (c < box[0]) box[0] = c;
    if (r < box[1]) box[1] = r;
    if (c > box[2]) box[2] = c;
    if (r > box[3]) box[3] = r;
  };

  const revive = (c, r) => {
    if (!inside(c, r)) return;
    const i = index(c, r);
    if (cells[i] || solid[i]) return;
    cells[i] = 1;
    age[i] = 0;
    population += 1;
    grow(c, r);
    touch(i);
  };

  const recount = () => {
    population = 0;
    box = null;
    for (let i = 0; i < cells.length; i += 1) {
      if (cells[i]) {
        population += 1;
        grow(i % cols, Math.floor(i / cols));
      }
    }
  };

  // ---- The board follows the page's size, and the text on it is solid ground. ----

  function resizeGrid(nextCols, nextRows) {
    const old = { cells, age, glow, cols, rows };
    cols = nextCols;
    rows = nextRows;
    const size = cols * rows;
    cells = new Uint8Array(size);
    next = new Uint8Array(size);
    age = new Uint16Array(size);
    glow = new Float32Array(size);
    queued = new Uint8Array(size);
    solid = new Uint8Array(size);
    queue = [];

    for (let r = 0; r < Math.min(rows, old.rows); r += 1) {
      for (let c = 0; c < Math.min(cols, old.cols); c += 1) {
        const from = r * old.cols + c;
        const to = index(c, r);
        cells[to] = old.cells[from];
        age[to] = old.age[from];
        glow[to] = old.glow[from];
        if (cells[to] || glow[to] > 0) touch(to);
      }
    }

    // Resizing clears the canvas; every touched cell is drawn again on the next frame.
    canvas.width = cols * CELL;
    canvas.height = rows * CELL;
    canvas.style.width = `${cols * CELL}px`;
    canvas.style.height = `${rows * CELL}px`;
    recount();
  }

  function mapSolidGround() {
    const origin = root.getBoundingClientRect();
    solid.fill(0);

    const mark = (rect) => {
      if (rect.width <= 0 || rect.height <= 0) return;
      // Some padding, so nothing ever touches the text or reads as punctuation next to it.
      const left = Math.max(0, Math.floor((rect.left - origin.left) / CELL) - 2);
      const right = Math.min(cols - 1, Math.floor((rect.right - origin.left - 0.5) / CELL) + 2);
      const top = Math.max(0, Math.floor((rect.top - origin.top) / CELL) - 1);
      const bottom = Math.min(rows - 1, Math.floor((rect.bottom - origin.top - 0.5) / CELL) + 1);
      for (let r = top; r <= bottom; r += 1) {
        if (left <= right) solid.fill(1, index(left, r), index(right, r) + 1);
      }
    };

    // Each line of each text node, so life weaves around ragged paragraph edges.
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) =>
        !node.data.trim() || node.parentElement?.closest("[data-life-solid]")
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    });
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) mark(rect);
    }
    for (const element of root.querySelectorAll(SOLID)) {
      if (element !== canvas) mark(element.getBoundingClientRect());
    }

    // Text that moved onto living cells crushes them.
    for (let i = 0; i < cells.length; i += 1) {
      if (cells[i] && solid[i]) {
        cells[i] = 0;
        age[i] = 0;
        touch(i);
      }
    }
    recount();
  }

  function layout() {
    const width = root.clientWidth;
    const height = Math.min(root.offsetHeight, Math.floor(MAX_CANVAS_PIXELS / Math.max(width, 1)));
    const nextCols = Math.ceil(width / CELL);
    const nextRows = Math.ceil(height / CELL);
    if (nextCols !== cols || nextRows !== rows) resizeGrid(nextCols, nextRows);
    mapSolidGround();
  }

  // ---- B3/S23 ----

  function step() {
    generation += 1;
    if (!box) return;

    const left = Math.max(0, box[0] - 1);
    const top = Math.max(0, box[1] - 1);
    const right = Math.min(cols - 1, box[2] + 1);
    const bottom = Math.min(rows - 1, box[3] + 1);
    next.fill(0);
    population = 0;
    box = null;

    for (let r = top; r <= bottom; r += 1) {
      const hasUp = r > 0;
      const hasDown = r < rows - 1;
      for (let c = left; c <= right; c += 1) {
        const i = r * cols + c;
        const hasLeft = c > 0;
        const hasRight = c < cols - 1;
        let n = 0;
        if (hasUp) {
          const u = i - cols;
          n += cells[u];
          if (hasLeft) n += cells[u - 1];
          if (hasRight) n += cells[u + 1];
        }
        if (hasDown) {
          const d = i + cols;
          n += cells[d];
          if (hasLeft) n += cells[d - 1];
          if (hasRight) n += cells[d + 1];
        }
        if (hasLeft) n += cells[i - 1];
        if (hasRight) n += cells[i + 1];

        const alive = cells[i] === 1;
        let lives = n === 3 || (alive && n === 2);
        if (lives && solid[i]) {
          // A birth against the text: it flashes and is gone.
          lives = false;
          glow[i] = 1;
          touch(i);
        }
        if (lives && alive && age[i] >= MAX_AGE) lives = false;

        if (lives) {
          next[i] = 1;
          age[i] = alive ? age[i] + 1 : 0;
          population += 1;
          grow(c, r);
          if (!alive || age[i] >= FADE_FROM) touch(i);
        } else if (alive) {
          age[i] = 0;
          touch(i);
        }
      }
    }

    [cells, next] = [next, cells];
  }

  // ---- Drawing: cells ease in and leave a short afterglow, so gliders get little tails. ----

  function paint() {
    if (!queue.length) return;
    context.fillStyle = color;
    const pending = [];
    for (const i of queue) {
      const target = cells[i] ? LIVE_ALPHA * fade(age[i]) : 0;
      let value = glow[i];
      value += (target - value) * (target > value ? 0.5 : 0.18);
      if (Math.abs(target - value) < 0.008) value = target;
      glow[i] = value;

      const x = (i % cols) * CELL + 1;
      const y = Math.floor(i / cols) * CELL + 1;
      context.clearRect(x, y, DOT, DOT);
      if (value > 0) {
        context.globalAlpha = value;
        context.fillRect(x, y, DOT, DOT);
      }
      if (value === target) queued[i] = 0;
      else pending.push(i);
    }
    context.globalAlpha = 1;
    queue = pending;
  }

  function redrawAll() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < cells.length; i += 1) {
      if (cells[i] || glow[i] > 0) touch(i);
    }
  }

  // ---- Spaceships ----

  // How far a shape of w×h cells can travel in (dx, dy) before it hits text or the edge.
  function freeRun(c, r, w, h, dx, dy, limit = 160) {
    for (let k = 0; k < limit; k += 1) {
      const left = c + k * dx - 1;
      const top = r + k * dy - 1;
      if (left < 0 || top < 0 || left + w + 2 > cols || top + h + 2 > rows) return k;
      for (let y = top; y < top + h + 2; y += 1) {
        for (let x = left; x < left + w + 2; x += 1) {
          if (solid[index(x, y)]) return k;
        }
      }
    }
    return limit;
  }

  const stamp = (c, r, shape) => shape.forEach(([x, y]) => revive(c + x, r + y));

  // The diagonal with the most open space ahead, so a launched glider gets to fly for a while.
  function bestDiagonal(c, r) {
    let best = DIAGONALS[0];
    let bestRun = -1;
    for (const direction of DIAGONALS) {
      const run = freeRun(c - 1, r - 1, 3, 3, direction[0], direction[1], 80) + Math.random() * 4;
      if (run > bestRun) {
        best = direction;
        bestRun = run;
      }
    }
    return best;
  }

  function launchGlider([c, r]) {
    const [dx, dy] = bestDiagonal(c, r);
    stamp(c - 1, r - 1, gliderCells(dx, dy));
  }

  function visibleRows() {
    const origin = root.getBoundingClientRect();
    return [
      Math.max(0, Math.floor((NAVBAR_HEIGHT - origin.top) / CELL)),
      Math.min(rows - 1, Math.floor((window.innerHeight - origin.top) / CELL)),
    ];
  }

  // Something new flies into view every few seconds, from wherever there is room for it.
  function spawn() {
    const [top, bottom] = visibleRows();
    if (bottom - top < 12 || cols < 20) return;

    let crowd = 0;
    for (let i = index(0, top); i < index(0, bottom); i += 1) crowd += cells[i];
    if (crowd > CROWDED) return;

    // Of a few random entry points, take one with room to fly. Long runs win, but only up
    // to a point, so the ships do not all take the same open lane down the margin.
    let best = null;
    const consider = (c, r, w, h, dx, dy, shape) => {
      const run = freeRun(c, r, w, h, dx, dy);
      const score = Math.min(run, 50) + Math.random() * 25;
      if (run >= 18 && (!best || score > best.score)) best = { c, r, score, shape };
    };
    const row = () => top + 2 + Math.floor(Math.random() * (bottom - top - 8));
    const col = () => 2 + Math.floor(Math.random() * (cols - 8));
    const sign = () => (Math.random() < 0.5 ? 1 : -1);

    for (let attempt = 0; attempt < 30; attempt += 1) {
      const kind = Math.random();
      if (kind < 0.25) {
        // A lightweight spaceship cruising in from the side.
        const dx = sign();
        consider(dx > 0 ? 1 : cols - 6, row(), 5, 4, dx, 0, spaceshipCells(dx, 0, sign() > 0));
      } else if (kind < 0.5) {
        // One flying down (or up) the page, into the screen from just outside it.
        const dy = top > 8 && (bottom >= rows - 8 || sign() > 0) ? 1 : -1;
        if (dy > 0 ? top <= 8 : bottom >= rows - 8) continue;
        consider(col(), dy > 0 ? top - 7 : bottom + 2, 4, 5, 0, dy, spaceshipCells(0, dy, sign() > 0));
      } else if (kind < 0.85) {
        // A glider coming in diagonally from above or below the screen.
        const dx = sign();
        const dy = top > 6 && (bottom >= rows - 6 || sign() > 0) ? 1 : -1;
        if (dy > 0 ? top <= 6 : bottom >= rows - 6) continue;
        consider(col(), dy > 0 ? top - 5 : bottom + 2, 3, 3, dx, dy, gliderCells(dx, dy));
      } else {
        // Or from the side.
        const dx = sign();
        const dy = sign();
        consider(dx > 0 ? 1 : cols - 4, row(), 3, 3, dx, dy, gliderCells(dx, dy));
      }
    }

    if (best) stamp(best.c, best.r, best.shape);
  }

  // On arrival the name gives off a cloud of random life. It churns for a while, throws
  // off a few gliders and burns out. Most of it goes into the open space after the name.
  function bloom() {
    const heading = root.querySelector("h1");
    if (!heading) return;
    const range = document.createRange();
    range.selectNodeContents(heading);
    const rect = range.getBoundingClientRect();
    const origin = root.getBoundingClientRect();
    const left = Math.floor((rect.left - origin.left) / CELL);
    const right = Math.floor((rect.right - origin.left) / CELL);
    const top = Math.floor((rect.top - origin.top) / CELL);
    const bottom = Math.floor((rect.bottom - origin.top) / CELL);
    const reach = 44;

    // Dense right at the name, thinning out with distance. Text in the way stays clear.
    for (let r = top - reach; r <= bottom + reach; r += 1) {
      for (let c = left - reach; c <= right + reach; c += 1) {
        const dx = Math.max(left - c, 0, c - right);
        const dy = Math.max(top - r, 0, r - bottom);
        const distance = Math.hypot(dx * 0.8, dy * 1.4) / reach;
        if (distance > 0 && distance < 1 && Math.random() < 0.5 * (1 - distance) ** 1.5) revive(c, r);
      }
    }
  }

  // ---- Pointer: click empty space for a glider, drag to draw. ----

  const ghostCells = [...ghost.children];
  let ghostAt = null;
  let gesture = null;

  function cellFrom(event) {
    const origin = root.getBoundingClientRect();
    const c = Math.floor((event.clientX - origin.left) / CELL);
    const r = Math.floor((event.clientY - origin.top) / CELL);
    return inside(c, r) ? [c, r] : null;
  }

  const isOpen = (event, cell) =>
    cell && !solid[index(cell[0], cell[1])] && !event.target.closest?.(INTERACTIVE);

  function hideGhost() {
    if (!ghostAt) return;
    ghostAt = null;
    ghost.style.display = "none";
    root.style.cursor = "";
  }

  function showGhost([c, r]) {
    const key = `${c},${r}`;
    if (ghostAt === key) return;
    ghostAt = key;
    const [dx, dy] = bestDiagonal(c, r);
    gliderCells(dx, dy).forEach(([x, y], n) => {
      ghostCells[n].style.transform = `translate(${x * CELL + 1}px, ${y * CELL + 1}px)`;
    });
    ghost.style.transform = `translate(${(c - 1) * CELL}px, ${(r - 1) * CELL}px)`;
    ghost.style.display = "block";
    root.style.cursor = "crosshair";
  }

  function onPointerDown(event) {
    if (event.button !== 0) return;
    const cell = cellFrom(event);
    if (!isOpen(event, cell)) return;
    gesture = { id: event.pointerId, type: event.pointerType, x: event.clientX, y: event.clientY, cell, last: null };
    // Keeps a drag on empty space from selecting text; touch keeps scrolling as usual.
    if (event.pointerType === "mouse") event.preventDefault();
  }

  function onPointerMove(event) {
    if (event.pointerType !== "mouse") return;
    if (!gesture) {
      const cell = cellFrom(event);
      if (isOpen(event, cell)) showGhost(cell);
      else hideGhost();
      return;
    }
    if (gesture.id !== event.pointerId) return;
    const cell = cellFrom(event);
    if (!cell) return;
    const from = gesture.last ?? gesture.cell;
    if (!gesture.last && cell[0] === from[0] && cell[1] === from[1]) return;

    hideGhost();
    const steps = Math.max(Math.abs(cell[0] - from[0]), Math.abs(cell[1] - from[1]), 1);
    for (let s = 0; s <= steps; s += 1) {
      revive(
        Math.round(from[0] + ((cell[0] - from[0]) * s) / steps),
        Math.round(from[1] + ((cell[1] - from[1]) * s) / steps)
      );
    }
    gesture.last = cell;
  }

  function onPointerUp(event) {
    if (!gesture || gesture.id !== event.pointerId) return;
    const done = gesture;
    gesture = null;
    if (done.last || Math.hypot(event.clientX - done.x, event.clientY - done.y) > 10) return;
    launchGlider(done.cell);
    hideGhost();
  }

  const onPointerCancel = () => {
    gesture = null;
  };

  // ---- Loop ----

  let frame = 0;
  let last = performance.now();
  let pending = 0;
  let nextSpawn = last + 2500;
  let lastStats = null;
  let statsAt = 0;

  function publish(now, force = false) {
    if (!force && now - statsAt < 200) return;
    statsAt = now;
    if (
      lastStats &&
      lastStats.generation === generation &&
      lastStats.population === population &&
      lastStats.running === running
    ) {
      return;
    }
    lastStats = { generation, population, running };
    onStats(lastStats);
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    const elapsed = Math.min(now - last, 250);
    last = now;

    if (running) {
      pending += elapsed;
      let steps = 0;
      while (pending >= TICK_MS && steps < 3) {
        pending -= TICK_MS;
        step();
        steps += 1;
      }
      if (pending >= TICK_MS) pending = 0;

      if (now >= nextSpawn) {
        nextSpawn = now + between(SPAWN_EVERY_MS);
        spawn();
      }
    }

    paint();
    publish(now);
  }

  // ---- Wiring ----

  let layoutTimer = 0;
  const scheduleLayout = () => {
    window.clearTimeout(layoutTimer);
    layoutTimer = window.setTimeout(layout, 120);
  };

  const resizeObserver = new ResizeObserver(scheduleLayout);
  resizeObserver.observe(root);

  const mutationObserver = new MutationObserver((records) => {
    const moved = records.some((record) => {
      const element = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      return !element?.closest(QUIET);
    });
    if (moved) scheduleLayout();
  });
  mutationObserver.observe(root, { childList: true, subtree: true, characterData: true });

  const onScroll = () => hideGhost();
  root.addEventListener("pointerdown", onPointerDown);
  root.addEventListener("pointermove", onPointerMove);
  root.addEventListener("pointerup", onPointerUp);
  root.addEventListener("pointercancel", onPointerCancel);
  root.addEventListener("pointerleave", hideGhost);
  window.addEventListener("scroll", onScroll, { passive: true });

  layout();
  let alive = true;
  (document.fonts?.ready ?? Promise.resolve()).then(() => {
    if (!alive) return;
    layout();
    if (!reduceMotion) bloom();
  });
  frame = requestAnimationFrame(tick);

  return {
    setTheme(nextTheme) {
      color = COLORS[nextTheme] ?? COLORS.dark;
      redrawAll();
    },
    toggle() {
      running = !running;
      pending = 0;
      publish(performance.now(), true);
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(frame);
      window.clearTimeout(layoutTimer);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", onPointerUp);
      root.removeEventListener("pointercancel", onPointerCancel);
      root.removeEventListener("pointerleave", hideGhost);
      window.removeEventListener("scroll", onScroll);
      root.style.cursor = "";
    },
  };
}

/** Wrap a page in this and the Game of Life runs behind (and around) everything on it. */
export default function LifeLayer({ children }) {
  const { theme } = usePreferences();
  const [store] = useState(createLifeStore);
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const ghostRef = useRef(null);
  const engineRef = useRef(null);
  const themeRef = useRef(theme);

  useEffect(() => {
    const engine = createLife({
      root: rootRef.current,
      canvas: canvasRef.current,
      ghost: ghostRef.current,
      theme: themeRef.current,
      onStats: store.publish,
    });
    engineRef.current = engine;
    store.attach(engine);

    return () => {
      engine.destroy();
      store.attach(null);
      engineRef.current = null;
    };
  }, [store]);

  useEffect(() => {
    themeRef.current = theme;
    engineRef.current?.setTheme(theme);
  }, [theme]);

  return (
    <LifeContext.Provider value={store}>
      <div ref={rootRef} className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <canvas ref={canvasRef} className="absolute left-0 top-0 [image-rendering:pixelated]" />
          <div ref={ghostRef} className="absolute left-0 top-0 hidden text-cyan-400">
            {GLIDER.map(([x, y]) => (
              <span key={`${x},${y}`} className="absolute left-0 top-0 size-1.5 bg-current opacity-35" />
            ))}
          </div>
        </div>
        <div className="relative">{children}</div>
      </div>
    </LifeContext.Provider>
  );
}

/** The small live readout: generation, population and a pause button. */
export function LifeStatus() {
  const { t } = usePreferences();
  const life = useContext(LifeContext);
  const stats = useSyncExternalStore(life.subscribe, life.get);
  const label = stats.running
    ? t(L("Pause the Game of Life", "Game of Life anhalten"))
    : t(L("Run the Game of Life", "Game of Life starten"));

  return (
    <p data-life-quiet className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={life.toggle}
        aria-label={label}
        title={label}
        className="btn-plain inline-flex items-center text-zinc-500 transition hover:text-cyan-300 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
      >
        {stats.running ? <Pause size={12} /> : <Play size={12} />}
      </button>
      <span>
        Game of Life · gen <span className="tabular-nums">{stats.generation}</span> ·{" "}
        <span className="tabular-nums">{stats.population}</span> {t(L("cells", "Zellen"))}
        <span className="text-zinc-700">
          {" · "}
          <span className="pointer-coarse:hidden">
            {t(L("click empty space for a glider", "Klick ins Leere startet einen Gleiter"))}
          </span>
          <span className="hidden pointer-coarse:inline">
            {t(L("tap empty space for a glider", "Tipp ins Leere startet einen Gleiter"))}
          </span>
        </span>
      </span>
    </p>
  );
}
