import { useEffect, useRef, useState } from "react";
import { usePreferences } from "./preferences-context";
import { L } from "./l";

/*
 * A cloud of cells, in the look of the Game of Life board, that swarms into a
 * pixel icon for each interest. Icons are drawn as vector paths in a 100 × 100
 * box and rasterised onto a GRID × GRID board of cells when the page loads.
 * Black draws a cell at full strength; grey draws a dimmer one, which is how
 * the portrait gets a face that is quieter than the hair and mustache.
 */
const GRID = 64;
const UNIT = 100 / GRID; // one cell in the icons' 100 × 100 space
const DUST = 200;
const CYCLE_MS = 3800;
const REPEL_RADIUS = 70;
const DUST_COLORS = { dark: "#3f3f46", light: "#d4d4d8" }; // zinc-700, zinc-300
const DOT_COLORS = { dark: "#1f1f23", light: "#ececee" };

const TAU = Math.PI * 2;

/** Rotates or scales a point around (cx, cy), in the icons' 100 × 100 space. */
function around(cx, cy, x, y, angle = 0, scaleX = 1, scaleY = scaleX) {
  const dx = (x - cx) * scaleX;
  const dy = (y - cy) * scaleY;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
}

const interests = [
  {
    id: "nietzsche",
    name: L("Friedrich Nietzsche", "Friedrich Nietzsche"),
    line: L(
      "“And if you gaze long into an abyss, the abyss also gazes into you.”",
      "„Und wenn du lange in einen Abgrund blickst, blickt der Abgrund auch in dich hinein.“"
    ),
    color: { dark: "#a78bfa", light: "#7c3aed" },
    draw(ctx) {
      const strong = "#000";
      const skin = "#808080";
      const coat = "#a8a8a8";

      ctx.fillStyle = coat;
      ctx.fill(new Path2D("M10 100C12 90 25 85 40 84L50 95L60 84C75 85 88 90 90 100Z"));

      ctx.fillStyle = skin;
      ctx.fill(new Path2D("M29 46C29 27 38 17 50 17C62 17 71 27 71 46C71 61 67 72 60 79C56 82 44 82 40 79C33 72 29 61 29 46Z"));
      ctx.fillRect(42, 76, 16, 16);
      for (const x of [28.5, 71.5]) {
        ctx.beginPath();
        ctx.ellipse(x, 51, 4, 7, 0, 0, TAU);
        ctx.fill();
      }

      ctx.fillStyle = strong;
      // Shirt collar, hair swept back, heavy brows and the mustache.
      ctx.fill(new Path2D("M40 84L50 95L60 84L57 82L50 89L43 82Z"));
      ctx.fill(new Path2D("M29.5 38C27 21 36 11 51 11C65 11 74 20 70.5 38C69 31 65 27 59 25.5C53 24.5 47 24.5 41 25.5C35 27 31 31 29.5 38Z"));
      ctx.fill(new Path2D("M33 45C36 39 43 38 47.5 40.5V44C43 42 38 42.5 33 47.5Z"));
      ctx.fill(new Path2D("M67 45C64 39 57 38 52.5 40.5V44C57 42 62 42.5 67 47.5Z"));
      ctx.fill(
        new Path2D(
          "M50 61C45 58 38 58 33 61C28 64 26 70 26 77C26.5 80 27.5 82 29 83C31 77 35 74 41 74C45 74 48 73 50 71C52 73 55 74 59 74C65 74 69 77 71 83C72.5 82 73.5 80 74 77C74 70 72 64 67 61C62 58 55 58 50 61Z"
        )
      );

      // Deep-set eyes and the shadow along the nose.
      ctx.globalCompositeOperation = "destination-out";
      for (const x of [41, 59]) {
        ctx.beginPath();
        ctx.ellipse(x, 49.5, 4.2, 2.3, 0, 0, TAU);
        ctx.fill();
      }
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(47, 53);
      ctx.quadraticCurveTo(45, 57, 46.5, 59);
      ctx.stroke();

      ctx.globalCompositeOperation = "source-over";
      for (const x of [41.5, 59.5]) {
        ctx.beginPath();
        ctx.arc(x, 49.5, 1.6, 0, TAU);
        ctx.fill();
      }
    },
    // A slow tilt of the head; the coat stays put.
    move: (x, y, t) => (y > 83 ? [x, y] : around(50, 83, x, y, 0.035 * Math.sin(t * 0.9))),
  },
  {
    id: "nolan",
    name: L("Christopher Nolan's films", "Filme von Christopher Nolan"),
    line: L("Absolute masterpieces!", "Absolute Meisterwerke!"),
    color: { dark: "#fb923c", light: "#ea580c" },
    // The totem from Inception, shaded like turned metal with the light from the left.
    draw(ctx) {
      const metal = (x1, x2) => {
        const gradient = ctx.createLinearGradient(x1, 0, x2, 0);
        gradient.addColorStop(0, "#a8a8a8");
        gradient.addColorStop(0.28, "#000");
        gradient.addColorStop(0.42, "#1c1c1c");
        gradient.addColorStop(0.75, "#a0a0a0");
        gradient.addColorStop(1, "#c4c4c4");
        return gradient;
      };

      // The table it spins on.
      ctx.strokeStyle = "#a0a0a0";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(28, 93);
      ctx.lineTo(72, 93);
      ctx.stroke();

      // Body: a cone down to the tip.
      ctx.fillStyle = metal(23, 77);
      ctx.fill(new Path2D("M23 41C24 55 40 70 50 87C60 70 76 55 77 41Z"));

      // Lathe grooves around the cone.
      ctx.strokeStyle = "#a8a8a8";
      ctx.lineWidth = 1.3;
      for (const [y, rx, ry] of [
        [52, 21, 5],
        [61, 15, 3.6],
      ]) {
        ctx.beginPath();
        ctx.ellipse(50, y, rx, ry, 0, 0.08 * Math.PI, 0.92 * Math.PI);
        ctx.stroke();
      }

      // Top face, a little darker than the lit side, with a bright rim at the front.
      ctx.fillStyle = "#6a6a6a";
      ctx.beginPath();
      ctx.ellipse(50, 41, 27, 7, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(50, 41, 26, 6.5, 0, 0, Math.PI);
      ctx.stroke();

      // Stem, with its own highlight and a cap.
      ctx.fillStyle = metal(46, 54);
      ctx.beginPath();
      ctx.roundRect(46, 10, 8, 32, 2);
      ctx.fill();
      ctx.fillStyle = "#4a4a4a";
      ctx.beginPath();
      ctx.ellipse(50, 10.5, 4, 1.6, 0, 0, TAU);
      ctx.fill();
    },
    // Wobbles on its tip, the way it does in the last shot of Inception.
    move: (x, y, t) =>
      y > 90 ? [x, y] : around(50, 87, x, y, 0.08 * Math.sin(t * 2.6) + 0.025 * Math.sin(t * 6.3)),
  },
  {
    id: "ai-safety",
    name: L("AI safety", "AI Safety"),
    line: L(
      "Making sure the smartest thing we ever build does not turn us all into paperclips.",
      "Damit das Klügste, was wir je bauen, uns nicht alle in Büroklammern verwandelt."
    ),
    color: { dark: "#34d399", light: "#059669" },
    draw(ctx) {
      ctx.translate(50, 50);
      ctx.rotate((38 * Math.PI) / 180);
      ctx.translate(-50, -50);
      ctx.lineWidth = 5.5;
      ctx.stroke(new Path2D("M57 33V66A7 7 0 0 1 43 66V25A11 11 0 0 1 65 25V70A15 15 0 0 1 35 70V39"));
    },
    move: (x, y, t) => [x, y + 1.3 * Math.sin(t * 1.4)],
    // The paperclip maximiser slowly turns the rest of the cloud into its colour.
    converts: true,
  },
  {
    id: "ctf",
    name: L("CTFs and cyber security", "CTFs und Cybersecurity"),
    line: L(
      "I lead LUH CTF. You learn how something works by breaking it.",
      "Ich leite LUH CTF. Wie etwas funktioniert, lernt man, indem man es kaputt macht."
    ),
    color: { dark: "#22d3ee", light: "#0891b2" },
    draw(ctx) {
      ctx.beginPath();
      ctx.roundRect(19, 12, 6, 78, 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(22, 10, 4, 0, TAU);
      ctx.fill();
      ctx.fill(new Path2D("M25 16C38 10 50 22 63 16C70 13 76 13 82 16V54C76 51 70 51 63 54C50 60 38 48 25 54Z"));
    },
    // The cloth waves, more towards its loose end.
    move: (x, y, t) =>
      x < 26 ? [x, y] : [x, y + Math.sin(x * 0.18 - t * 4.5) * 2.3 * Math.min(1, (x - 26) / 20)],
  },
  {
    id: "card-tricks",
    name: L("Card tricks", "Kartentricks"),
    line: L(
      "Magic is a beautiful art form. It plays with our attention and imagination.",
      "Magie ist eine wunderschöne Kunstform. Sie spielt mit unserer Aufmerksamkeit und Fantasie."
    ),
    color: { dark: "#fb7185", light: "#e11d48" },
    draw(ctx) {
      ctx.translate(50, 50);
      ctx.rotate((-12 * Math.PI) / 180);
      ctx.translate(-50, -50);
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(26, 12, 48, 76, 6);
      ctx.stroke();
      ctx.fill(
        new Path2D(
          "M50 32C46 39 34 45 34 54C34 60 39 63.5 44 62.5C46 62 48 60.5 48.8 59C48.4 63 47 66 44 69H56C53 66 51.6 63 51.2 59C52 60.5 54 62 56 62.5C61 63.5 66 60 66 54C66 45 54 39 50 32Z"
        )
      );
    },
    // Every few seconds the card does a quick flourish.
    move: (x, y, t, since) => {
      const phase = (since % 4.4) / 0.9;
      return phase < 1 ? around(50, 50, x, y, 0, Math.cos(phase * TAU), 1) : [x, y];
    },
  },
  {
    id: "twenty-one-pilots",
    name: L("Twenty One Pilots", "Twenty One Pilots"),
    line: L("My favourite band.", "Meine Lieblingsband."),
    color: { dark: "#facc15", light: "#ca8a04" },
    draw(ctx) {
      ctx.lineWidth = 8;
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.moveTo(30, 20);
      ctx.lineTo(30, 80);
      ctx.moveTo(41, 50);
      ctx.lineTo(57, 50);
      ctx.moveTo(66, 80);
      ctx.lineTo(80, 20);
      ctx.stroke();
    },
    // A short glitch now and then: bands of rows slip sideways.
    move: (x, y, t, since) => {
      const glitch = Math.floor(since / 2.6);
      if (since % 2.6 > 0.2 || glitch === 0) return [x, y];
      const band = Math.floor(y / 12);
      const slip = Math.round(Math.sin(band * 12.9898 + glitch * 78.233) * 43758.5453) % 3;
      return [x + slip * 3.5, y];
    },
  },
];

function rasterize(draw) {
  const supersample = 4;
  const size = GRID * supersample;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.scale(size / 100, size / 100);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  draw(ctx);

  // Each cell is [x, y, strength], where strength comes from how dark it was drawn.
  const { data } = ctx.getImageData(0, 0, size, size);
  const cells = [];
  for (let row = 0; row < GRID; row += 1) {
    for (let col = 0; col < GRID; col += 1) {
      let coverage = 0;
      let darkness = 0;
      for (let y = 0; y < supersample; y += 1) {
        for (let x = 0; x < supersample; x += 1) {
          const offset = ((row * supersample + y) * size + col * supersample + x) * 4;
          coverage += data[offset + 3];
          darkness += (1 - data[offset] / 255) * data[offset + 3];
        }
      }
      if (coverage / (supersample * supersample * 255) >= 0.45) {
        cells.push([col + 0.5, row + 0.5, darkness / coverage]);
      }
    }
  }
  return cells;
}

function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Runs the cloud on a canvas. Plain JS so React never re-renders per frame. */
function createCloud(canvas, onVisibilityChange) {
  const context = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shapes = interests.map((interest) => rasterize(interest.draw));
  const dotLayer = document.createElement("canvas");

  const particles = Array.from({ length: Math.max(...shapes.map((s) => s.length)) + DUST }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    alpha: 0,
    rgb: [0, 0, 0],
    slot: -1,
    wait: 0,
    stiffness: 0.03 + Math.random() * 0.04,
    phase: Math.random() * TAU,
    home: [Math.random(), Math.random()],
    rank: Math.random(),
  }));

  let layout = null;
  let theme = "dark";
  let active = 0;
  let activeSince = performance.now();
  let pointer = null;
  let frameId = 0;
  let lastTime = 0;

  function drawDots() {
    const { width, height, cell, left, top, dpr } = layout;
    dotLayer.width = canvas.width;
    dotLayer.height = canvas.height;
    const dots = dotLayer.getContext("2d");
    dots.setTransform(dpr, 0, 0, dpr, 0, 0);
    dots.fillStyle = DOT_COLORS[theme];
    for (let y = top % cell; y < height; y += cell) {
      for (let x = left % cell; x < width; x += cell) {
        dots.fillRect(x + cell / 2 - 1, y + cell / 2 - 1, 2, 2);
      }
    }
  }

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cell = Math.max(3, Math.min(8, Math.floor((Math.min(width, height) * 0.92) / GRID)));
    const firstLayout = !layout;
    layout = {
      width,
      height,
      dpr,
      cell,
      left: Math.round((width - GRID * cell) / 2),
      top: Math.round((height - GRID * cell) / 2),
    };

    // Start scattered, so the first icon assembles when the cloud scrolls into view.
    if (firstLayout) {
      particles.forEach((particle) => {
        particle.x = Math.random() * width;
        particle.y = Math.random() * height;
      });
    }
    drawDots();
    if (reduceMotion) render(performance.now());
  }

  function render(now) {
    if (!layout) return;
    const { width, height, cell, left, top } = layout;
    const steps = reduceMotion ? 0 : Math.min(3, Math.max(1, Math.round((now - lastTime) / 16.7)));
    lastTime = now;
    const t = reduceMotion ? 0 : now / 1000;
    const since = reduceMotion ? 0 : (now - activeSince) / 1000;

    const interest = interests[active];
    const shape = shapes[active];
    const accent = hexToRgb(interest.color[theme]);
    const dust = hexToRgb(DUST_COLORS[theme]);
    const converted = interest.converts && !reduceMotion ? Math.min(1, Math.max(0, (since - 1.2) / 8)) : 0;
    const size = Math.max(2, cell - Math.max(1, Math.round(cell * 0.22)));
    const glow = theme === "dark";

    context.clearRect(0, 0, width, height);
    context.globalAlpha = 1;
    context.drawImage(dotLayer, 0, 0, width, height);

    for (const particle of particles) {
      let targetX;
      let targetY;
      let targetAlpha;
      let targetRgb;

      if (particle.slot >= 0) {
        const [cellX, cellY, strength] = shape[particle.slot];
        const [ux, uy] = reduceMotion
          ? [cellX * UNIT, cellY * UNIT]
          : interest.move(cellX * UNIT, cellY * UNIT, t, since);
        targetX = left + (ux / UNIT) * cell;
        targetY = top + (uy / UNIT) * cell;
        targetAlpha = strength * (reduceMotion ? 1 : 0.82 + 0.18 * Math.sin(t * 2.2 + particle.phase));
        targetRgb = accent;
      } else {
        const isConverted = particle.rank < converted;
        targetX = particle.home[0] * width + Math.sin(t * 0.4 + particle.phase) * cell * 1.6;
        targetY = particle.home[1] * height + Math.cos(t * 0.33 + particle.phase * 1.7) * cell * 1.6;
        targetAlpha = isConverted ? 0.7 : 0.55;
        targetRgb = isConverted ? accent : dust;
      }

      if (particle.wait > 0) {
        particle.wait -= 1;
      } else {
        particle.tx = targetX;
        particle.ty = targetY;
      }

      if (reduceMotion) {
        particle.x = particle.tx;
        particle.y = particle.ty;
        particle.alpha = targetAlpha;
        particle.rgb = [...targetRgb];
      } else {
        for (let step = 0; step < steps; step += 1) {
          particle.vx = (particle.vx + (particle.tx - particle.x) * particle.stiffness) * 0.86;
          particle.vy = (particle.vy + (particle.ty - particle.y) * particle.stiffness) * 0.86;

          if (pointer) {
            const dx = particle.x - pointer.x;
            const dy = particle.y - pointer.y;
            const distanceSquared = dx * dx + dy * dy;
            if (distanceSquared < REPEL_RADIUS * REPEL_RADIUS && distanceSquared > 0.01) {
              const distance = Math.sqrt(distanceSquared);
              const push = (1 - distance / REPEL_RADIUS) * 1.8;
              particle.vx += (dx / distance) * push;
              particle.vy += (dy / distance) * push;
            }
          }

          particle.x += particle.vx;
          particle.y += particle.vy;
        }
        particle.alpha += (targetAlpha - particle.alpha) * 0.08;
        for (let channel = 0; channel < 3; channel += 1) {
          particle.rgb[channel] += (targetRgb[channel] - particle.rgb[channel]) * 0.07;
        }
      }

      const [r, g, b] = particle.rgb;
      context.fillStyle = `rgb(${r | 0} ${g | 0} ${b | 0})`;
      if (glow && particle.slot >= 0) {
        context.globalAlpha = particle.alpha * 0.16;
        context.fillRect(particle.x - size / 2 - 2, particle.y - size / 2 - 2, size + 4, size + 4);
      }
      context.globalAlpha = particle.alpha;
      context.fillRect(particle.x - size / 2, particle.y - size / 2, size, size);
    }
  }

  function loop(now) {
    render(now);
    frameId = requestAnimationFrame(loop);
  }

  function start() {
    if (frameId || reduceMotion) return;
    lastTime = performance.now();
    frameId = requestAnimationFrame(loop);
  }

  function stop() {
    cancelAnimationFrame(frameId);
    frameId = 0;
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  // Only animate while the cloud is on screen.
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) start();
    else stop();
    onVisibilityChange(entry.isIntersecting);
  });
  visibilityObserver.observe(canvas);

  return {
    activate(index) {
      active = index;
      activeSince = performance.now();
      const shape = shapes[index];

      if (!layout) {
        shuffled(particles).forEach((particle, position) => {
          particle.slot = position < shape.length ? position : -1;
        });
        return;
      }

      // The cells closest to the icon take part, and they are paired with its
      // cells by angle around the centre, so one icon flows into the next
      // instead of every cell crossing the board.
      const { width, height, cell, left, top } = layout;
      const centreX = width / 2;
      const centreY = height / 2;
      const angle = (x, y) => Math.atan2(y - centreY, x - centreX);
      const byDistance = [...particles].sort(
        (a, b) => Math.hypot(a.x - centreX, a.y - centreY) - Math.hypot(b.x - centreX, b.y - centreY)
      );
      const joining = byDistance.slice(0, shape.length).sort((a, b) => angle(a.x, a.y) - angle(b.x, b.y));
      const slots = shape
        .map((_, slot) => slot)
        .sort(
          (a, b) =>
            angle(left + shape[a][0] * cell, top + shape[a][1] * cell) -
            angle(left + shape[b][0] * cell, top + shape[b][1] * cell)
        );

      byDistance.slice(shape.length).forEach((particle) => {
        particle.slot = -1;
        particle.wait = reduceMotion ? 0 : Math.floor(Math.random() * 20);
      });
      joining.forEach((particle, position) => {
        particle.slot = slots[position];
        particle.wait = reduceMotion ? 0 : Math.floor(Math.random() * 10);
      });

      if (reduceMotion) render(performance.now());
    },
    setTheme(nextTheme) {
      theme = nextTheme === "light" ? "light" : "dark";
      if (layout) drawDots();
      if (reduceMotion) render(performance.now());
    },
    setPointer(position) {
      pointer = position;
    },
    destroy() {
      stop();
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
    },
  };
}

/** The About section: six interests, and a cloud of cells that turns into each of them. */
export default function InterestCloud() {
  const { theme, t } = usePreferences();
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const canvasRef = useRef(null);
  const cloudRef = useRef(null);
  const palette = theme === "light" ? "light" : "dark";

  useEffect(() => {
    const cloud = createCloud(canvasRef.current, setVisible);
    cloudRef.current = cloud;
    return () => cloud.destroy();
  }, []);

  useEffect(() => {
    cloudRef.current?.activate(active);
  }, [active]);

  useEffect(() => {
    cloudRef.current?.setTheme(theme);
  }, [theme]);

  const showNext = () => setActive((current) => (current + 1) % interests.length);

  const trackPointer = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    cloudRef.current?.setPointer({ x: event.clientX - rect.left, y: event.clientY - rect.top });
  };

  return (
    <div
      data-life-solid
      className="grid gap-x-16 gap-y-8 lg:grid-cols-2"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      <div>
        <p className="font-serif text-3xl leading-tight text-balance text-zinc-50">
          {t(L("Six things that live rent-free in my head.", "Sechs Dinge, die mietfrei in meinem Kopf wohnen."))}
        </p>
      </div>

      <div className="relative h-[300px] sm:h-[380px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-auto lg:min-h-[440px]">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          onClick={showNext}
          onPointerMove={trackPointer}
          onPointerLeave={() => cloudRef.current?.setPointer(null)}
          className="absolute inset-0 size-full cursor-pointer touch-pan-y"
        />
      </div>

      <ol className="border-t border-zinc-900">
        {interests.map((interest, index) => {
          const isActive = index === active;
          const color = interest.color[palette];

          return (
            <li key={interest.id} className="relative border-b border-zinc-900">
              <button
                type="button"
                aria-pressed={isActive}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setActive(index);
                }}
                onFocus={() => setActive(index)}
                onClick={() => setActive(index)}
                className="btn-plain block w-full focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
              >
                <span className="flex gap-4 py-3.5">
                  <span
                    aria-hidden="true"
                    className={`mt-2.5 size-2 shrink-0 transition-colors duration-300 ${isActive ? "" : "bg-zinc-700"}`}
                    style={isActive ? { backgroundColor: color } : undefined}
                  />
                  <span className="min-w-0">
                    <span
                      className={`block font-serif text-xl leading-snug transition-colors duration-300 ${isActive ? "" : "text-zinc-300"}`}
                      style={isActive ? { color } : undefined}
                    >
                      {t(interest.name)}
                    </span>
                    <span
                      className={`mt-0.5 block text-sm leading-6 transition-colors duration-300 ${isActive ? "text-zinc-300" : "text-zinc-500"}`}
                    >
                      {t(interest.line)}
                    </span>
                  </span>
                </span>
              </button>

              {isActive && (
                <span
                  aria-hidden="true"
                  onAnimationEnd={showNext}
                  className="absolute inset-x-0 -bottom-px h-px origin-left motion-reduce:hidden"
                  style={{
                    backgroundColor: color,
                    animation: `interest-progress ${CYCLE_MS}ms linear forwards`,
                    animationPlayState: visible && !paused ? "running" : "paused",
                  }}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
