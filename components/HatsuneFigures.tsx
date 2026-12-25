import React, { FC, ReactNode, RefObject, useEffect, useRef, useState } from 'react';
import { Curve, Method, PHI } from '../data/hatsune';

// Interactive figures of the HATSUNE page (components/HatsunePage.tsx):
// synchronized video clips, the clearance slider and the SVG line charts.

const ASSETS = '/images/hatsune';

const INK = '#1f2937';
const MUTED = '#6b7280';
const GRID = '#e7e5e4';
const OURS = '#0072B2';
const BASE = '#D55E00';
const GOOD = '#00795a';

/** Colors of the paper's figures. Each method also has its own marker shape. */
export const METHOD_STYLE: Record<string, { color: string; marker: 'circle' | 'square' | 'triangle' | 'diamond' }> = {
  HATSUNE: { color: OURS, marker: 'circle' },
  'w/o retry': { color: '#56B4E9', marker: 'square' },
  'w/o dense reward': { color: '#CC79A7', marker: 'triangle' },
  DSRL: { color: BASE, marker: 'diamond' },
  'EXPO-FT': { color: '#009E73', marker: 'triangle' },
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Width of an element in CSS pixels, so that SVG text keeps its size at every screen width. */
function useWidth(ref: RefObject<HTMLElement | null>, initial: number) {
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

// ---------- Synchronized clips ----------

/**
 * Plays several clips in step over [start, end] and loops them. Playback starts when the figure scrolls
 * into view (never by itself with prefers-reduced-motion) and stops when it leaves the screen.
 */
function useClips(start: number, end: number, rate = 1) {
  const box = useRef<HTMLDivElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const wanted = useRef(true);
  const [time, setTime] = useState(start);
  const [playing, setPlaying] = useState(false);

  const all = () => videos.current.filter((v): v is HTMLVideoElement => v !== null);

  const seek = (t: number) => {
    all().forEach((v) => {
      v.currentTime = t;
    });
    setTime(t);
  };

  const play = () => {
    all().forEach((v) => {
      v.playbackRate = rate;
      v.play().catch(() => undefined);
    });
    setPlaying(true);
  };

  const pause = () => {
    all().forEach((v) => v.pause());
    setPlaying(false);
  };

  const toggle = () => {
    wanted.current = !playing;
    if (playing) pause();
    else play();
  };

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    wanted.current = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (start > 0) seek(start);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && wanted.current) play();
        else if (!entry.isIntersecting) pause();
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const [lead, ...rest] = all();
      if (lead && !lead.seeking) {
        if (lead.ended || lead.currentTime >= end) {
          seek(start);
          play();
        } else {
          rest.forEach((v) => {
            if (!v.seeking && Math.abs(v.currentTime - lead.currentTime) > 0.12) v.currentTime = lead.currentTime;
          });
          setTime(lead.currentTime);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, start, end]);

  const register = (i: number) => (el: HTMLVideoElement | null) => {
    videos.current[i] = el;
  };

  return { box, register, time, playing, toggle, seek };
}

const PlayButton: FC<{ playing: boolean; onClick: () => void }> = ({ playing, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={playing ? 'Pause the clips' : 'Play the clips'}
    className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-hair bg-white text-ink shadow-sm transition-colors hover:bg-accent-soft"
  >
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
      {playing ? <path d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z" /> : <path d="M4 1.8v12.4L14 8z" />}
    </svg>
  </button>
);

interface ClipEvent {
  /** Clip time in seconds from which the note is shown. */
  t: number;
  text: string;
  outcome?: 'success' | 'failure';
}

const Clip: FC<{
  file: string;
  alt: string;
  label?: ReactNode;
  color?: string;
  videoRef: (el: HTMLVideoElement | null) => void;
  events?: ClipEvent[];
  time?: number;
}> = ({ file, alt, label, color, videoRef, events = [], time = 0 }) => {
  const event = [...events].reverse().find((e) => time >= e.t);
  const tone =
    event?.outcome === 'success' ? GOOD : event?.outcome === 'failure' ? '#b84a00' : 'rgba(31, 41, 55, 0.8)';
  return (
    <div className="min-w-0">
      {label && (
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
          <span className="h-2.5 w-2.5 flex-shrink-0 rounded-sm" style={{ background: color }} aria-hidden />
          <span className="min-w-0">{label}</span>
        </div>
      )}
      <div className="relative overflow-hidden rounded-xl border border-hair bg-white shadow-sm">
        <video
          ref={videoRef}
          src={`${ASSETS}/${file}.mp4`}
          poster={`${ASSETS}/${file}.jpg`}
          aria-label={alt}
          muted
          playsInline
          preload="metadata"
          className="block aspect-square w-full object-cover"
        />
        {event && (
          <span
            className="absolute bottom-2 left-2 rounded-md px-2 py-1 text-xs font-semibold leading-tight text-white sm:text-sm"
            style={{ background: tone }}
          >
            {event.outcome === 'success' ? '✓ ' : event.outcome === 'failure' ? '✗ ' : ''}
            {event.text}
          </span>
        )}
      </div>
    </div>
  );
};

/** Base VLA and HATSUNE from the same initial state (BBQ-Layout, front camera). */
export const Teaser: FC = () => {
  const clips = useClips(0, 7.45);
  return (
    <figure ref={clips.box}>
      <div className="grid grid-cols-2 items-end gap-3 sm:gap-5">
        <Clip
          file="bbq-base-front"
          alt="The base VLA closes its gripper beside the bottle, then pinches the cap and drops it"
          label="Base VLA"
          color={BASE}
          videoRef={clips.register(0)}
          time={clips.time}
          events={[
            { t: 3, text: 'Closes on nothing' },
            { t: 5.05, text: 'Pinches the cap' },
            { t: 6.15, text: 'Bottle slips out', outcome: 'failure' },
          ]}
        />
        <Clip
          file="bbq-ours-front"
          alt="HATSUNE grasps the bottle and puts it in the basket"
          label="HATSUNE, after 10 human resets"
          color={OURS}
          videoRef={clips.register(1)}
          time={clips.time}
          events={[
            { t: 2.85, text: 'Closes on the bottle' },
            { t: 3.6, text: 'Lifts it' },
            { t: 6.5, text: 'In the basket', outcome: 'success' },
          ]}
        />
      </div>
      <figcaption className="mt-3 flex items-center gap-3 text-left text-sm leading-relaxed text-ink-muted">
        <PlayButton playing={clips.playing} onClick={clips.toggle} />
        <span>
          <em>“Put the BBQ sauce in the basket”</em> with rearranged objects (BBQ-Layout). Both runs start from the same
          state with the same VLA noise.
        </span>
      </figcaption>
    </figure>
  );
};

// ---------- Reverse-replay retry ----------

const PHASES = [
  { from: 0, to: 1, label: 'VLA', kind: 'vla', note: 'The frozen VLA approaches the can by itself.' },
  { from: 1, to: 3, label: 'Attempt 1', kind: 'segment', note: 'Grasp segment: the residual policy edits the VLA’s actions.' },
  { from: 3, to: 4, label: 'Miss', kind: 'miss', note: 'Judged one chunk later: nothing between the fingers.' },
  { from: 4, to: 7.5, label: 'Reverse replay', kind: 'reverse', note: 'The robot plays its executed actions backwards. No human reset.' },
  { from: 7.5, to: 9, label: 'Run-up', kind: 'vla', note: 'The arm settles, then the VLA runs into the segment again.' },
  { from: 9, to: 11, label: 'Attempt 2', kind: 'segment', note: 'The grasp segment runs again, with new edits.' },
  { from: 11, to: 12, label: 'Lifted', kind: 'success', note: 'Judged one chunk later: the can is in the gripper.' },
  { from: 12, to: 13.65, label: 'VLA', kind: 'vla', note: 'The VLA finishes the task without edits.' },
];
const PHASE_FILL: Record<string, string> = {
  vla: '#cbd5e1',
  segment: OURS,
  miss: BASE,
  reverse: '#7cc0ea',
  success: '#009E73',
};
const RETRY_END = 13.65;

/** One episode with a retry (Tomato-Camera): two synchronized views and the phases of the episode. */
export const RetryEpisode: FC = () => {
  const clips = useClips(0, 13.6);
  const current = [...PHASES].reverse().find((p) => clips.time >= p.from) ?? PHASES[0];
  return (
    <figure ref={clips.box} className="my-8 rounded-xl border border-hair bg-white p-4 shadow-sm sm:p-5">
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        <Clip file="retry-closeup" alt="Close-up of a missed grasp, the reverse replay and a successful retry" videoRef={clips.register(0)} />
        <Clip file="retry-wrist" alt="The same episode from the wrist camera" videoRef={clips.register(1)} />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <PlayButton playing={clips.playing} onClick={clips.toggle} />
        <p className="min-h-[3rem] text-sm leading-relaxed text-ink-light sm:min-h-0">
          <strong className="text-ink">{current.label}.</strong> {current.note}
        </p>
      </div>

      <div className="relative mt-3">
        <div className="flex gap-0.5">
          {PHASES.map((p) => (
            <button
              key={p.from}
              type="button"
              onClick={() => clips.seek(p.from)}
              title={`${p.label}: jump to ${p.from} s`}
              aria-label={`${p.label}: jump to ${p.from} seconds`}
              className="group min-w-0 text-left"
              style={{ width: `${((p.to - p.from) / RETRY_END) * 100}%` }}
            >
              <span
                className="block h-4 rounded-[3px] transition-opacity group-hover:opacity-80"
                style={{ background: PHASE_FILL[p.kind] }}
              />
              <span
                className={`mt-1.5 hidden truncate text-xs sm:block ${
                  p === current ? 'font-semibold text-ink' : 'text-ink-muted'
                }`}
              >
                {p.label}
              </span>
            </button>
          ))}
        </div>
        <span
          aria-hidden
          className="pointer-events-none absolute -top-1 h-6 w-0.5 -translate-x-1/2 rounded bg-ink"
          style={{ left: `${(clips.time / RETRY_END) * 100}%` }}
        />
      </div>
      <figcaption className="mt-4 text-sm leading-relaxed text-ink-muted">
        <strong className="text-ink">One episode, two attempts</strong> (Tomato-Camera; close-up and wrist camera). Click a
        phase to jump to it.
      </figcaption>
    </figure>
  );
};

// ---------- Clearance potential ----------

const OBJECT_WIDTH = 0.32;
const MARGIN = 0.1;

/** Slider version of Fig. 2: where the object sits between the fingertips sets m and Phi. */
export const ClearanceSlider: FC = () => {
  const [offset, setOffset] = useState(-0.5);
  const lo = 0.5 + offset - OBJECT_WIDTH / 2;
  const hi = lo + OBJECT_WIDTH;
  const clear = (b: number) => Math.min(b, 1 - b);
  const m = Math.min(clear(lo), clear(hi));
  const phi = clamp(m / MARGIN, -1, 1);
  const worst = clear(lo) <= clear(hi) ? lo : hi;
  const tip = worst < 0.5 ? 0 : 1;
  const tone = phi >= 1 ? GOOD : phi <= -1 ? '#b84a00' : INK;
  const signed = (v: number, digits: number) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(digits)}`;

  // Left panel: closing axis b in [-0.5, 1.5]. Right panel: Phi(m) for m in [-0.55, 0.45].
  const bx = (b: number) => 20 + ((b + 0.5) / 2) * 280;
  const mx = (v: number) => 20 + ((v + 0.55) / 1) * 220;
  const py = (v: number) => 70 - v * 38;

  return (
    <figure className="my-8 rounded-xl border border-hair bg-white p-4 shadow-sm sm:p-5">
      <div className="grid items-center gap-x-6 gap-y-4 sm:grid-cols-[1.2fr_1fr]">
        <svg viewBox="0 0 320 140" className="w-full" role="img" aria-label={`Object between the fingertips, clearance m = ${signed(m, 2)}`}>
          <line x1={bx(-0.5)} x2={bx(1.5)} y1={78} y2={78} stroke={GRID} strokeWidth={1.5} />
          <rect x={bx(lo)} y={58} width={bx(hi) - bx(lo)} height={40} rx={9} fill={OURS} fillOpacity={0.18} />
          <line x1={bx(lo)} x2={bx(hi)} y1={78} y2={78} stroke={OURS} strokeWidth={4} />
          {[lo, hi].map((b, i) => (
            <circle key={i} cx={bx(b)} cy={78} r={5} fill={OURS} stroke="#fff" strokeWidth={2} />
          ))}
          {[0, 1].map((b) => (
            <g key={b}>
              <rect x={b === 0 ? bx(0) - 9 : bx(1)} y={48} width={9} height={60} rx={2} fill={INK} />
              <text x={bx(b)} y={126} textAnchor="middle" fontSize={12} fill={MUTED}>
                b = {b}
              </text>
            </g>
          ))}
          <line x1={bx(tip)} x2={bx(worst)} y1={34} y2={34} stroke={tone} strokeWidth={2.5} />
          {[tip, worst].map((b, i) => (
            <line key={i} x1={bx(b)} x2={bx(b)} y1={29} y2={i === 0 ? 46 : 70} stroke={tone} strokeWidth={1.25} strokeDasharray={i === 0 ? undefined : '3 3'} />
          ))}
          <text x={clamp((bx(tip) + bx(worst)) / 2, 50, 270)} y={20} textAnchor="middle" fontSize={14} fontWeight={700} fill={tone}>
            m = {signed(m, 2)}
          </text>
        </svg>

        <svg viewBox="0 0 260 140" className="w-full" role="img" aria-label={`Clearance potential Phi = ${signed(phi, 2)}`}>
          <line x1={mx(-0.55)} x2={mx(0.45)} y1={py(0)} y2={py(0)} stroke={GRID} strokeWidth={1.5} />
          <line x1={mx(0)} x2={mx(0)} y1={py(1.25)} y2={py(-1.25)} stroke={GRID} strokeWidth={1.5} />
          <polyline
            points={[[-0.55, -1], [-MARGIN, -1], [MARGIN, 1], [0.45, 1]].map(([a, b]) => `${mx(a)},${py(b)}`).join(' ')}
            fill="none"
            stroke={INK}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <text x={mx(0.45)} y={py(1) - 8} textAnchor="end" fontSize={12} fill={MUTED}>Φ = +1</text>
          <text x={mx(-0.55)} y={py(-1) + 18} fontSize={12} fill={MUTED}>Φ = −1</text>
          <text x={mx(0.45)} y={py(0) + 16} textAnchor="end" fontSize={12} fill={MUTED}>clearance m</text>
          <circle cx={mx(clamp(m, -0.55, 0.45))} cy={py(phi)} r={7} fill={tone} stroke="#fff" strokeWidth={2} />
          <text x={mx(-0.55)} y={20} fontSize={14} fontWeight={700} fill={tone}>
            Φ = {signed(phi, 2)}
          </text>
        </svg>
      </div>
      <label className="mt-2 flex items-center gap-3 text-sm text-ink-muted">
        <span className="flex-shrink-0">Move the object</span>
        <input
          type="range"
          min={-0.7}
          max={0.7}
          step={0.01}
          value={offset}
          onChange={(e) => setOffset(Number(e.target.value))}
          aria-valuetext={`clearance ${signed(m, 2)}, potential ${signed(phi, 2)}`}
          className="h-6 w-full cursor-pointer"
          style={{ accentColor: OURS }}
        />
      </label>
      <figcaption className="mt-3 text-sm leading-relaxed text-ink-muted">
        <strong className="text-ink">Clearance potential, live.</strong> The bar is the object along the closing axis{' '}
        <em>b</em>, with the fingertips at 0 and 1. The clearance <em>m</em> belongs to the worse of its two ends. Schematic,
        with both ends visible.
      </figcaption>
    </figure>
  );
};

/** SAM 3 mask on the wrist camera, the input of the clearance. */
export const MaskClip: FC = () => {
  const clips = useClips(0, 5.5);
  return (
    <figure ref={clips.box}>
      <Clip file="sam3-wrist" alt="SAM 3 mask of the target bottle on the wrist camera while the gripper approaches" videoRef={clips.register(0)} />
      <figcaption className="mt-3 flex items-center gap-3 text-sm leading-relaxed text-ink-muted">
        <PlayButton playing={clips.playing} onClick={clips.toggle} />
        <span>SAM 3 mask of the target on the wrist camera, up to the closing command (0.5× speed).</span>
      </figcaption>
    </figure>
  );
};

const stepPath = (values: number[], x: (i: number) => number, y: (v: number) => number) =>
  values.map((v, i) => `${i === 0 ? `M${x(0)},${y(v)}` : `V${y(v)}`}H${x(i + 1)}`).join('');

/** Fig. 4 as synchronized wrist clips with the measured potential of every step. */
export const ClearanceTrace: FC = () => {
  const SEGMENT_START = 1; // s; both grasp segments start at step 20 of the 20 Hz simulation
  const clips = useClips(SEGMENT_START, 4.3, 0.5);
  const plot = useRef<HTMLDivElement>(null);
  const width = useWidth(plot, 760);
  const step = clamp((clips.time - SEGMENT_START) * 20, 0, 41);
  const x = (s: number) => 34 + (s / 41) * (width - 46);
  const y = (v: number) => 66 - v * 42;
  const rows = [
    { key: 'base', name: 'Base VLA', values: PHI.base, color: BASE },
    { key: 'hatsune', name: 'HATSUNE', values: PHI.hatsune, color: OURS },
  ];
  return (
    <figure ref={clips.box} className="my-8 rounded-xl border border-hair bg-white p-4 shadow-sm sm:p-5">
      <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 sm:gap-5">
        <Clip
          file="bbq-base-wrist"
          alt="Wrist camera of the base VLA closing beside the bottle"
          label="Base VLA"
          color={BASE}
          videoRef={clips.register(0)}
          time={clips.time}
          events={[{ t: 3, text: 'Closes on nothing', outcome: 'failure' }]}
        />
        <Clip
          file="bbq-ours-wrist"
          alt="Wrist camera of HATSUNE closing around the bottle"
          label="HATSUNE"
          color={OURS}
          videoRef={clips.register(1)}
          time={clips.time}
          events={[
            { t: 2.85, text: 'Closes on the bottle' },
            { t: 3.6, text: 'Lifted', outcome: 'success' },
          ]}
        />
      </div>
      <div ref={plot} className="mt-5">
        <svg width={width} height={154} role="img" aria-label="Clearance potential per step: it stays at 0 for the base VLA and rises to 1 for HATSUNE before the gripper closes">
          {[-1, 0, 1].map((v) => (
            <g key={v}>
              <line x1={x(0)} x2={x(41)} y1={y(v)} y2={y(v)} stroke={GRID} />
              <text x={26} y={y(v) + 4} textAnchor="end" fontSize={12} fill={MUTED}>
                {v === -1 ? '−1' : v}
              </text>
            </g>
          ))}
          {[0, 10, 20, 30, 40].map((s) => (
            <text key={s} x={x(s)} y={126} textAnchor="middle" fontSize={12} fill={MUTED}>
              {s}
            </text>
          ))}
          <text x={(x(0) + x(41)) / 2} y={146} textAnchor="middle" fontSize={12} fill={MUTED}>
            steps from the start of the grasp segment
          </text>
          <text x={x(0)} y={13} fontSize={12} fontWeight={600} fill={INK}>
            Clearance potential Φ
          </text>
          {rows.map((r) => (
            <g key={r.key}>
              <path d={stepPath(r.values, x, y)} fill="none" stroke={r.color} strokeWidth={2.5} strokeLinejoin="round" />
              <path
                d={`M${x(r.values.length) - 6},${y(r.values[r.values.length - 1]) - 6}h12l-6,10z`}
                fill={r.color}
                stroke="#fff"
                strokeWidth={1.5}
              />
            </g>
          ))}
          <line x1={x(step)} x2={x(step)} y1={y(1) - 4} y2={y(-1) + 4} stroke={INK} strokeWidth={1.25} />
        </svg>
      </div>
      <figcaption className="mt-2 flex items-center gap-3 text-sm leading-relaxed text-ink-muted">
        <PlayButton playing={clips.playing} onClick={clips.toggle} />
        <span>
          <strong className="text-ink">Φ tells the two grasps apart before the fingers close.</strong> First grasp segment of
          the episodes at the top of the page (0.5× speed); ▼ marks each closing command.
        </span>
      </figcaption>
    </figure>
  );
};

// ---------- Line charts ----------

const Marker: FC<{ method: string; x: number; y: number; r?: number }> = ({ method, x, y, r = 4 }) => {
  const { color, marker } = METHOD_STYLE[method];
  const common = { fill: color, stroke: '#fff', strokeWidth: 1.5 };
  if (marker === 'square') return <rect x={x - r} y={y - r} width={2 * r} height={2 * r} {...common} />;
  if (marker === 'diamond')
    return <path d={`M${x},${y - r * 1.3}L${x + r * 1.3},${y}L${x},${y + r * 1.3}L${x - r * 1.3},${y}z`} {...common} />;
  if (marker === 'triangle')
    return <path d={`M${x},${y - r * 1.25}L${x + r * 1.25},${y + r}H${x - r * 1.25}z`} {...common} />;
  return <circle cx={x} cy={y} r={r * 1.1} {...common} />;
};

export const Legend: FC<{ methods: Method[]; names?: Record<string, string> }> = ({ methods, names = {} }) => (
  <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-light">
    {methods.map((m) => (
      <li key={m} className="flex items-center gap-2">
        <svg width={24} height={12} aria-hidden>
          <line x1={0} x2={24} y1={6} y2={6} stroke={METHOD_STYLE[m].color} strokeWidth={2} />
          <Marker method={m} x={12} y={6} r={3.5} />
        </svg>
        {names[m] ?? m}
      </li>
    ))}
    <li className="flex items-center gap-2">
      <svg width={24} height={12} aria-hidden>
        <line x1={0} x2={24} y1={6} y2={6} stroke={MUTED} strokeWidth={1.5} strokeDasharray="6 4" />
      </svg>
      Base VLA
    </li>
  </ul>
);

export const LineChart: FC<{
  title: string;
  xs: number[];
  xLabel: string;
  formatX?: (x: number) => string;
  base: number;
  curves: Partial<Record<Method, Curve>>;
  methods: Method[];
  yRange?: [number, number];
  height?: number;
}> = ({ title, xs, xLabel, formatX = String, base, curves, methods, yRange = [0, 100], height = 190 }) => {
  const box = useRef<HTMLDivElement>(null);
  const width = useWidth(box, 260);
  const [active, setActive] = useState<number | null>(null);

  const [y0, y1] = yRange;
  const left = 32;
  const right = 12;
  const top = 8;
  const bottom = 38;
  const x = (i: number) => left + 8 + (i / (xs.length - 1)) * (width - left - right - 16);
  const y = (v: number) => top + ((y1 - v) / (y1 - y0)) * (height - top - bottom);
  const ticks = [0, 20, 40, 60, 80, 100].filter((t) => t >= y0 && t <= y1);
  const nearest = (clientX: number) => {
    const px = clientX - (box.current?.getBoundingClientRect().left ?? 0);
    return clamp(Math.round(((px - left - 8) / (width - left - right - 16)) * (xs.length - 1)), 0, xs.length - 1);
  };
  // HATSUNE is drawn last, on top of the other curves.
  const drawn = [...methods].reverse();

  return (
    <div>
      <h4 className="mb-1 font-sans text-sm font-semibold text-ink" style={{ fontFamily: 'inherit' }}>
        {title}
      </h4>
      <div
        ref={box}
        className="relative rounded outline-none focus-visible:ring-2 focus-visible:ring-accent"
        tabIndex={0}
        role="group"
        aria-label={`${title}: success by ${xLabel}. Use the left and right arrow keys to read the values.`}
        onPointerMove={(e) => setActive(nearest(e.clientX))}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((a) => a ?? xs.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setActive((a) => clamp((a ?? xs.length) - 1, 0, xs.length - 1));
          if (e.key === 'ArrowRight') setActive((a) => clamp((a ?? -1) + 1, 0, xs.length - 1));
        }}
      >
        <svg width={width} height={height} className="block" aria-hidden>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={left} x2={width - right} y1={y(t)} y2={y(t)} stroke={GRID} />
              <text x={left - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill={MUTED}>
                {t}
              </text>
            </g>
          ))}
          {xs.map((v, i) => (
            <text key={v} x={x(i)} y={height - bottom + 16} textAnchor="middle" fontSize={11} fill={MUTED}>
              {formatX(v)}
            </text>
          ))}
          <text x={(left + width - right) / 2} y={height - 5} textAnchor="middle" fontSize={11} fill={MUTED}>
            {xLabel}
          </text>
          {active !== null && <line x1={x(active)} x2={x(active)} y1={top} y2={height - bottom} stroke="#94a3b8" />}
          <line x1={left} x2={width - right} y1={y(base)} y2={y(base)} stroke={MUTED} strokeWidth={1.5} strokeDasharray="6 4" />
          {drawn.map((m) => {
            const c = curves[m]!;
            const band =
              c.hi.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('') +
              c.lo.map((_, i) => xs.length - 1 - i).map((i) => `L${x(i)},${y(c.lo[i])}`).join('') +
              'z';
            return <path key={m} d={band} fill={METHOD_STYLE[m].color} fillOpacity={0.12} />;
          })}
          {drawn.map((m) => (
            <g key={m}>
              <polyline
                points={curves[m]!.mean.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
                fill="none"
                stroke={METHOD_STYLE[m].color}
                strokeWidth={m === 'HATSUNE' ? 3 : 2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {curves[m]!.mean.map((v, i) => (
                <Marker key={i} method={m} x={x(i)} y={y(v)} r={active === i ? 5 : 3.5} />
              ))}
            </g>
          ))}
        </svg>
        {active !== null && (
          <div
            className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border border-hair bg-white px-3 py-2 text-xs text-ink-light shadow-md"
            style={{
              top: height - bottom + 22,
              ...(active < xs.length / 2 ? { left: 0 } : { right: 0 }),
            }}
          >
            <div className="mb-1 font-semibold text-ink">
              {formatX(xs[active])} {xLabel}
            </div>
            {[...methods]
              .sort((a, b) => curves[b]!.mean[active] - curves[a]!.mean[active])
              .map((m) => (
                <div key={m} className="flex items-center gap-2 tabular-nums">
                  <svg width={12} height={12} aria-hidden>
                    <Marker method={m} x={6} y={6} r={3.5} />
                  </svg>
                  <span className="font-semibold text-ink">{curves[m]!.mean[active].toFixed(1)}%</span>
                  <span>{m}</span>
                  <span className="text-ink-muted">
                    [{curves[m]!.lo[active].toFixed(0)}, {curves[m]!.hi[active].toFixed(0)}]
                  </span>
                </div>
              ))}
            <div className="mt-1 text-ink-muted">Base VLA {base}%</div>
          </div>
        )}
      </div>
    </div>
  );
};
