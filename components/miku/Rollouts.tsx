import React, { FC, ReactNode, RefObject, useEffect, useRef, useState } from 'react';
import { GREEN, GREEN_DARK } from './theme';

const MEDIA = '/images/miku/';
/** The clips run at 20 simulator steps per second; a direction acts for one chunk of 10 steps. */
const STEPS_PER_SECOND = 20;
const CHUNK_SECONDS = 0.5;

/** A direction written into the noise: at `step`, gripper at `px` (in `cueSize` pixels), image direction `dir`. */
interface Cue {
  step: number;
  px: [number, number];
  dir: [number, number];
}

interface ClipSpec {
  /** File name without extension; the poster is the .jpg of the same name. */
  name: string;
  alt: string;
  cues?: Cue[];
  cueSize?: number;
  /** Shown on the clip while a cue is active. */
  cueLabel?: string;
  /** Time (s) of task success. */
  successAt?: number;
  /** Second clip shown as a small inset (the image the policy receives). */
  inset?: string;
}

interface ClipGroup {
  ref: RefObject<HTMLDivElement | null>;
  time: number;
  duration: number;
  playing: boolean;
  toggle: () => void;
  seek: (t: number) => void;
}

/**
 * Plays every <video> inside `ref` in sync, only while the group is on screen. The clip marked `data-lead` sets the
 * time; the group restarts a moment after it ends. Starts paused if the visitor prefers reduced motion.
 */
function useClipGroup(duration: number): ClipGroup {
  const ref = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(0);
  const [inView, setInView] = useState(false);
  const [paused, setPaused] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const videos = () => Array.from(ref.current?.querySelectorAll('video') ?? []);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.25,
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const seek = (t: number) => {
    videos().forEach((v) => {
      v.currentTime = Math.min(t, Number.isFinite(v.duration) ? v.duration : t);
    });
    setTime(t);
  };

  useEffect(() => {
    if (!inView || paused) return;
    const all = videos();
    const lead = all.find((v) => v.dataset.lead !== undefined);
    if (!lead) return;

    const playAll = () => all.forEach((v) => !v.ended && v.play().catch(() => {}));
    let frame = 0;
    let restart = 0;

    const tick = () => {
      const t = lead.currentTime;
      setTime(t);
      all.forEach((v) => {
        const drifted = Math.abs(v.currentTime - t) > 0.12;
        if (v !== lead && drifted && t < v.duration && v.readyState >= 2 && !v.seeking) {
          v.currentTime = t;
        }
      });
      if (lead.ended && !restart) {
        restart = window.setTimeout(() => {
          restart = 0;
          all.forEach((v) => (v.currentTime = 0));
          playAll();
        }, 1200);
      }
      frame = requestAnimationFrame(tick);
    };

    playAll();
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(restart);
      all.forEach((v) => v.pause());
    };
  }, [inView, paused]);

  return { ref, time, duration, playing: !paused, toggle: () => setPaused((p) => !p), seek };
}

const cueStart = (cue: Cue) => cue.step / STEPS_PER_SECOND;
const isActive = (cue: Cue, t: number) => t >= cueStart(cue) && t < cueStart(cue) + CHUNK_SECONDS;

/** Arrow from the gripper along the direction, kept inside the image. */
const CueArrow: FC<{ cue: Cue; size: number }> = ({ cue, size }) => {
  const margin = 0.06 * size;
  const norm = Math.hypot(...cue.dir) || 1;
  const d = cue.dir.map((v) => v / norm);
  const start = cue.px.map((v) => Math.min(size - margin, Math.max(margin, v)));
  const room = Math.min(
    ...d.map((v, i) =>
      v > 1e-6 ? (size - margin - start[i]) / v : v < -1e-6 ? (margin - start[i]) / v : Infinity
    )
  );
  // Too close to the border: end the arrow at the gripper instead of starting it there.
  const fits = room >= 0.2 * size;
  const length = fits ? Math.min(0.26 * size, room) : 0.26 * size;
  const from = fits ? start : start.map((v, i) => v - d[i] * length);
  const tip = from.map((v, i) => v + d[i] * length);
  const k = size / 256;
  const neck = tip.map((v, i) => v - d[i] * 20 * k);
  const shaft = `M${from[0]},${from[1]} L${neck[0]},${neck[1]}`;
  const head = `M${tip[0]},${tip[1]} L${neck[0] - d[1] * 13 * k},${neck[1] + d[0] * 13 * k} L${
    neck[0] + d[1] * 13 * k
  },${neck[1] - d[0] * 13 * k} Z`;

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      <g stroke="#fff" strokeLinejoin="round" strokeLinecap="round" fill="#fff">
        <path d={shaft} strokeWidth={11 * k} />
        <path d={head} strokeWidth={5 * k} />
      </g>
      <path d={shaft} stroke={GREEN} strokeWidth={6.5 * k} strokeLinecap="round" />
      <path d={head} fill={GREEN} />
    </svg>
  );
};

const Clip: FC<{ spec: ClipSpec; group: ClipGroup; title: ReactNode; lead?: boolean }> = ({
  spec,
  group,
  title,
  lead,
}) => {
  const { time, duration } = group;
  const cues = spec.cues ?? [];
  const active = time > 0 ? cues.find((c) => isActive(c, time)) : undefined;
  const succeeded = spec.successAt !== undefined && time >= spec.successAt;
  const percent = (t: number) => `${(100 * t) / duration}%`;

  return (
    <div className="min-w-0">
      <div className="mb-1.5 text-sm font-medium leading-snug text-ink">{title}</div>
      <div
        className="relative aspect-square overflow-hidden rounded-lg bg-ink/5"
        style={{ boxShadow: active ? `0 0 0 3px ${GREEN}` : '0 0 0 1px #e7e5e4' }}
      >
        <video
          src={`${MEDIA}${spec.name}.mp4`}
          poster={`${MEDIA}${spec.name}.jpg`}
          aria-label={spec.alt}
          muted
          playsInline
          preload="none"
          data-lead={lead ? '' : undefined}
          className="h-full w-full object-cover"
        />
        {active && <CueArrow cue={active} size={spec.cueSize ?? 256} />}
        {spec.inset && (
          <div className="absolute left-1.5 top-1.5 w-[33%] overflow-hidden rounded border border-white/90 bg-white/90 shadow">
            <video
              src={`${MEDIA}${spec.inset}.mp4`}
              poster={`${MEDIA}${spec.inset}.jpg`}
              aria-label="The noisy image the policy receives"
              muted
              playsInline
              preload="none"
              className="block w-full"
            />
            <div className="py-px text-center text-[10px] leading-tight text-ink">policy input</div>
          </div>
        )}
        {(active || succeeded) && (
          <span
            className="absolute bottom-1.5 left-1.5 rounded px-1.5 py-0.5 text-xs font-semibold text-white"
            style={{ backgroundColor: GREEN_DARK }}
          >
            {active ? spec.cueLabel : '✓ success'}
          </span>
        )}
      </div>
      {/* When the directions act */}
      <div className="relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-hair" aria-hidden>
        {cues.map((c) => (
          <span
            key={c.step}
            className="absolute inset-y-0"
            style={{ left: percent(cueStart(c)), width: percent(CHUNK_SECONDS), backgroundColor: GREEN }}
          />
        ))}
        <span className="absolute inset-y-0 w-0.5 bg-ink" style={{ left: percent(Math.min(time, duration)) }} />
      </div>
    </div>
  );
};

const Controls: FC<{ group: ClipGroup; label: string }> = ({ group, label }) => (
  <div className="mt-3 flex items-center gap-3">
    <button
      type="button"
      onClick={group.toggle}
      aria-label={`${group.playing ? 'Pause' : 'Play'}: ${label}`}
      className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-hair bg-white text-ink transition-colors hover:bg-accent-soft"
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
        {group.playing ? <path d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z" /> : <path d="M4 2l10 6-10 6z" />}
      </svg>
    </button>
    <input
      type="range"
      min={0}
      max={group.duration}
      step={0.05}
      value={Math.min(group.time, group.duration)}
      onChange={(e) => group.seek(Number(e.target.value))}
      aria-label={`Time: ${label}`}
      aria-valuetext={`${group.time.toFixed(1)} seconds`}
      className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#00735a] [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#00735a]"
      style={{
        background: `linear-gradient(to right, ${GREEN} ${(100 * group.time) / group.duration}%, #e7e5e4 0)`,
      }}
    />
    <span className="w-10 text-right text-xs tabular-nums text-ink-muted">{group.time.toFixed(1)} s</span>
  </div>
);

const Verdict: FC<{ ok?: boolean }> = ({ ok }) => (
  <span className="whitespace-nowrap font-normal text-ink-muted">{ok ? '✓ succeeds' : '✗ fails'}</span>
);

// ---------------------------------------------------------------- Camera-butter: record, then recall

const BUTTER_BASE: ClipSpec = {
  name: 'butter-base',
  alt: 'The frozen policy fails to grasp the butter',
};

const BUTTER_MIKU: ClipSpec = {
  name: 'butter-ours',
  alt: 'With MIKU the robot grasps the butter and places it in the basket',
  cueSize: 512,
  cueLabel: 'recall',
  successAt: 8.25,
  cues: [
    { step: 30, px: [147, 203.4], dir: [-0.11, 19.44] },
    { step: 40, px: [137.1, 249.5], dir: [-19.29, 16.6] },
    { step: 110, px: [213.3, 56], dir: [24.72, -3.33] },
    { step: 120, px: [262.3, 40.9], dir: [20.37, 10.64] },
  ],
};

const BUTTER_SESSION: ClipSpec = {
  name: 'session-butter',
  alt: 'An operator corrects the robot at four moments and it places the butter in the basket',
  cueSize: 448,
  cueLabel: 'operator',
  cues: [
    { step: 30, px: [158, 174], dir: [-19, 11] },
    { step: 110, px: [306, 99], dir: [21, 12] },
    { step: 120, px: [357, 117], dir: [-1, 26] },
    { step: 130, px: [376, 151], dir: [5, 17] },
  ],
};

const LaneTag: FC<{ children: ReactNode }> = ({ children }) => (
  <span className="mr-1.5 rounded px-1.5 py-0.5 text-xs font-semibold text-white" style={{ backgroundColor: GREEN_DARK }}>
    {children}
  </span>
);

export const Teaser: FC = () => {
  const group = useClipGroup(10);
  return (
    <figure className="rounded-xl border border-hair bg-white p-4 shadow-sm sm:p-5">
      <div ref={group.ref} className="grid grid-cols-2 items-end gap-4 sm:grid-cols-3">
        <div className="col-span-2 mx-auto w-2/3 sm:col-span-1 sm:w-full">
          <Clip
            spec={BUTTER_SESSION}
            group={group}
            title={
              <>
                <LaneTag>Record</LaneTag>An operator corrects
              </>
            }
          />
        </div>
        <Clip
          spec={BUTTER_BASE}
          group={group}
          title={
            <>
              New episode, frozen policy <Verdict />
            </>
          }
        />
        <Clip
          lead
          spec={BUTTER_MIKU}
          group={group}
          title={
            <>
              <LaneTag>Recall</LaneTag>MIKU, no operator <Verdict ok />
            </>
          }
        />
      </div>
      <Controls group={group} label="Camera-butter, correction and new episode" />
      <figcaption className="mt-3 text-sm leading-relaxed text-ink-muted">
        <strong className="text-ink">One correction, used again.</strong> Record: an operator steers a failing episode
        with arrow keys (green arrows). Then the robot faces a new initial state; both runs share the start and the
        sampling noise. The frozen policy fails to grasp the butter. MIKU replays stored directions at four moments and
        places it in the basket. Its first and third recalls come from the recorded episode shown here, which is filmed
        from a different viewpoint. The memory holds ten corrected episodes.
      </figcaption>
    </figure>
  );
};

// ---------------------------------------------------------------- one pair per task

interface TaskRollout {
  name: string;
  perturbation: string;
  instruction: string;
  /** What the frozen policy does in the clip. */
  failure: string;
  duration: number;
  base: ClipSpec;
  miku: ClipSpec;
  /** Success (%) on held-out initial states: frozen policy, MIKU with one and with ten corrected episodes. */
  success: [number, number, number];
}

const TASKS: TaskRollout[] = [
  {
    name: 'Robot-bowl',
    perturbation: 'changed initial arm pose',
    instruction: 'pick up the black bowl between the plate and the ramekin and place it on the plate',
    failure: 'puts the ramekin on the plate',
    duration: 7,
    success: [5, 87, 74],
    base: { name: 'robotbowl-base', alt: 'The frozen policy puts the ramekin on the plate' },
    miku: {
      name: 'robotbowl-ours',
      alt: 'With MIKU the robot puts the bowl on the plate',
      cueLabel: 'recall',
      successAt: 3.65,
      cues: [
        { step: 0, px: [127.1, 73.5], dir: [0.56, -5.46] },
        { step: 10, px: [149.3, 84.3], dir: [1.71, -5.44] },
        { step: 20, px: [165.9, 98.9], dir: [0.37, 15.84] },
      ],
    },
  },
  {
    name: 'Camera-butter',
    perturbation: 'moved camera',
    instruction: 'pick up the butter and place it in the basket',
    failure: 'fails to grasp the butter',
    duration: 10,
    success: [39, 89, 100],
    base: BUTTER_BASE,
    miku: BUTTER_MIKU,
  },
  {
    name: 'Noise-bowl',
    perturbation: 'image noise',
    instruction: 'pick up the black bowl next to the ramekin and place it on the plate',
    failure: 'brings the wrong bowl to the plate',
    duration: 8,
    success: [18, 43, 69],
    base: {
      name: 'noisebowl-base',
      alt: 'The frozen policy brings the wrong bowl to the plate',
      inset: 'noisebowl-obs-base',
    },
    miku: {
      name: 'noisebowl-ours',
      alt: 'With MIKU the robot puts the bowl next to the ramekin on the plate',
      inset: 'noisebowl-obs-ours',
      cueLabel: 'recall',
      successAt: 5.65,
      cues: [
        { step: 0, px: [128.6, 59.8], dir: [16.24, -0.01] },
        { step: 10, px: [161.3, 62.2], dir: [16.33, -0.11] },
        { step: 20, px: [200, 67.3], dir: [14.15, 5.13] },
        { step: 30, px: [236.1, 83.4], dir: [16.24, -0.04] },
        { step: 40, px: [248.6, 108.8], dir: [7.14, -4.17] },
        { step: 60, px: [239.8, 125.3], dir: [-13.31, -0.23] },
        { step: 110, px: [217.7, 174], dir: [-17.66, -1.06] },
      ],
    },
  },
  {
    name: 'Lang-bowl',
    perturbation: 'paraphrased instruction',
    instruction:
      'grasp the darkhued vessel resting on the cooking appliance and set it down on the flat dish',
    failure: 'never lifts the bowl from the stove',
    duration: 8,
    success: [18, 59, 71],
    base: { name: 'langbowl-base', alt: 'The frozen policy stays above the stove' },
    miku: {
      name: 'langbowl-ours',
      alt: 'With MIKU the robot moves the bowl from the stove to the plate',
      cueSize: 512,
      cueLabel: 'recall',
      successAt: 6.2,
      cues: [
        { step: 0, px: [255.6, 130.6], dir: [-22.09, 19.43] },
        { step: 10, px: [214, 156.5], dir: [2.32, 8.19] },
        { step: 20, px: [211, 196.5], dir: [1.59, -16.96] },
      ],
    },
  },
  {
    name: 'Camera-milk',
    perturbation: 'camera moved far back',
    instruction: 'pick up the milk and place it in the basket',
    failure: 'pushes the basket away with the milk',
    duration: 9,
    success: [26, 97, 100],
    base: { name: 'cammilk-base', alt: 'The frozen policy pushes the basket away' },
    miku: {
      name: 'cammilk-ours',
      alt: 'With MIKU the robot places the milk in the basket',
      cueLabel: 'recall',
      successAt: 6.75,
      cues: [
        { step: 100, px: [136.6, 4.9], dir: [0.42, -10.16] },
        { step: 110, px: [155.8, -1.8], dir: [0.72, -10.5] },
        { step: 130, px: [180.2, 4.8], dir: [-0.52, 3.62] },
      ],
    },
  },
  {
    name: 'Noise-book',
    perturbation: 'image noise (policy input shown)',
    instruction: 'pick up the book and place it in the back compartment of the caddy',
    failure: 'does not reach the back compartment',
    duration: 9,
    success: [36, 35, 46],
    base: { name: 'noisebook-base', alt: 'The frozen policy misses the back compartment' },
    miku: {
      name: 'noisebook-ours',
      alt: 'With MIKU the robot places the book in the back compartment',
      cueLabel: 'recall',
      successAt: 6.7,
      cues: [
        { step: 100, px: [123.6, 87.4], dir: [-12.59, -7.52] },
        { step: 110, px: [101.3, 68.4], dir: [-13.73, -8.42] },
        { step: 120, px: [84.3, 58.9], dir: [4.06, -8.73] },
        { step: 130, px: [82.2, 59.5], dir: [3.29, 13.9] },
      ],
    },
  },
];

const TaskCard: FC<{ task: TaskRollout }> = ({ task }) => {
  const group = useClipGroup(task.duration);
  const [frozen, one, ten] = task.success;
  return (
    <div className="flex flex-col rounded-xl border border-hair bg-white p-4 shadow-sm">
      <h3 className="font-heading text-lg font-semibold leading-snug text-ink">
        {task.name}
        <span className="ml-2 font-sans text-sm font-normal text-ink-muted">{task.perturbation}</span>
      </h3>
      <p className="mb-3 mt-1 text-sm leading-snug text-ink-muted md:min-h-[2.5rem]">“{task.instruction}”</p>
      <div ref={group.ref} className="grid grid-cols-2 gap-3">
        <Clip spec={task.base} group={group} title={<>Frozen policy <Verdict /></>} />
        <Clip lead spec={task.miku} group={group} title={<>MIKU <Verdict ok /></>} />
      </div>
      <Controls group={group} label={task.name} />
      <p className="mt-3 text-sm leading-snug text-ink-light">Alone, the policy {task.failure}.</p>
      <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-hair pt-3 text-center">
        {[
          ['Frozen policy', frozen],
          ['MIKU, 1 episode', one],
          ['MIKU, 10 episodes', ten],
        ].map(([label, value], i) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-xs text-ink-muted">{label}</dt>
            <dd className={`text-xl font-semibold ${i === 0 ? 'text-ink-muted' : 'text-ink'}`}>{value}%</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

export const TaskGallery: FC = () => (
  <div className="grid gap-5 md:grid-cols-2">
    {TASKS.map((task) => (
      <TaskCard key={task.name} task={task} />
    ))}
  </div>
);

// ---------------------------------------------------------------- latent-key space, synchronized with the clips

/**
 * Latent keys (PCA) of the two Camera-butter episodes, one point per replan (every 0.5 s), in the coordinates of
 * public/images/miku/latent-keys.svg, which holds the other rollouts and the memory keys.
 */
const PLOT = { w: 560, h: 400 };
type Point = [number, number];
// prettier-ignore
const BASE_KEYS: Point[] = [[446.7,114.6],[412.3,66.5],[327.6,58.2],[235.3,61.9],[92.6,154.7],[51.5,242.7],[38.0,280.9],[90.0,227.1],[136.8,192.9],[71.9,204.8],[47.2,251.9],[80.9,226.7],[192.1,182.7],[166.4,144.2],[79.5,203.9],[58.4,236.0],[90.6,232.4]];
// prettier-ignore
const MIKU_KEYS: Point[] = [[446.7,114.6],[412.3,66.5],[327.6,58.2],[235.3,61.9],[131.4,139.4],[114.5,229.1],[112.1,240.3],[222.4,214.4],[325.3,229.9],[378.2,256.7],[432.1,284.5],[469.9,317.3],[499.8,308.5],[458.8,272.6],[426.5,262.8],[389.3,281.4],[380.0,288.7]];

const keyAt = (keys: Point[], t: number): Point => {
  const x = Math.min(keys.length - 1, t / CHUNK_SECONDS);
  const i = Math.floor(x);
  const [a, b] = [keys[i], keys[Math.min(keys.length - 1, i + 1)]];
  return [a[0] + (b[0] - a[0]) * (x - i), a[1] + (b[1] - a[1]) * (x - i)];
};

const LatentPlot: FC<{ time: number }> = ({ time }) => {
  const line = (keys: Point[]) => keys.map((p) => p.join(',')).join(' ');
  const start = MIKU_KEYS[0];
  const base = keyAt(BASE_KEYS, time);
  const miku = keyAt(MIKU_KEYS, time);
  return (
    <svg
      viewBox={`0 0 ${PLOT.w} ${PLOT.h}`}
      role="img"
      aria-label="PCA of the latent keys. Without memory the episode stays among the failed rollouts; with MIKU it leaves them and ends near the stored keys at the basket."
      className="w-full rounded-lg border border-hair bg-white"
    >
      <image href={`${MEDIA}latent-keys.svg`} width={PLOT.w} height={PLOT.h} />
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        <polyline points={line(BASE_KEYS)} stroke="#fff" strokeWidth={5} />
        <polyline points={line(BASE_KEYS)} stroke="#4b5563" strokeWidth={2.5} strokeDasharray="6 5" />
        <polyline points={line(MIKU_KEYS)} stroke="#fff" strokeWidth={6} />
        <polyline points={line(MIKU_KEYS)} stroke={GREEN} strokeWidth={3.5} />
        {BUTTER_MIKU.cues!.map((c) => {
          const [x, y] = MIKU_KEYS[c.step / 10];
          return <circle key={c.step} cx={x} cy={y} r={7.5} fill="#fff" stroke={GREEN} strokeWidth={3} />;
        })}
      </g>
      <text x={start[0] + 12} y={start[1] + 5} fontSize={15} fill="#1f2937">
        start
      </text>
      <circle cx={base[0]} cy={base[1]} r={8} fill="#4b5563" stroke="#fff" strokeWidth={2.5} />
      <circle cx={miku[0]} cy={miku[1]} r={9} fill={GREEN} stroke="#fff" strokeWidth={2.5} />
    </svg>
  );
};

const Key: FC<{ children: ReactNode; mark: ReactNode }> = ({ children, mark }) => (
  <li className="flex items-center gap-1.5">
    <svg viewBox="0 0 24 14" className="h-3.5 w-6 flex-shrink-0" aria-hidden>
      {mark}
    </svg>
    {children}
  </li>
);

export const LatentExplorer: FC = () => {
  const group = useClipGroup(10);
  return (
    <figure className="my-6 rounded-xl border border-hair bg-white p-4 shadow-sm sm:p-5">
      <div ref={group.ref} className="grid items-center gap-5 md:grid-cols-[12.5rem_minmax(0,1fr)]">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
          <Clip spec={BUTTER_BASE} group={group} title={<>Frozen policy <Verdict /></>} />
          <Clip lead spec={BUTTER_MIKU} group={group} title={<>MIKU <Verdict ok /></>} />
        </div>
        <div>
          <LatentPlot time={group.time} />
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-light">
            <Key mark={<path d="M1 7h22" stroke={GREEN} strokeWidth={3.5} />}>MIKU</Key>
            <Key mark={<path d="M1 7h22" stroke="#4b5563" strokeWidth={2.5} strokeDasharray="6 4" />}>
              frozen policy
            </Key>
            <Key mark={<circle cx={12} cy={7} r={5} fill="#fff" stroke={GREEN} strokeWidth={2.5} />}>recall</Key>
            <Key
              mark={
                <path
                  d="M12 0l1.8 4.6 4.9.3-3.8 3.1 1.3 4.8L12 10.1l-4.2 2.7 1.3-4.8-3.8-3.1 4.9-.3z"
                  fill="#f5c400"
                  stroke="#8a6d00"
                  strokeWidth={0.8}
                />
              }
            >
              stored key
            </Key>
            <Key mark={<circle cx={12} cy={7} r={4.5} fill="#9db4dc" />}>successful rollouts</Key>
            <Key
              mark={
                <>
                  <circle cx={5} cy={7} r={4} fill="#2f5597" fillOpacity={0.7} />
                  <circle cx={12} cy={7} r={4} fill="#782b4c" fillOpacity={0.7} />
                  <circle cx={19} cy={7} r={4} fill="#c00000" fillOpacity={0.7} />
                </>
              }
            >
              failed rollouts, start to end
            </Key>
          </ul>
        </div>
      </div>
      <Controls group={group} label="Camera-butter in the latent-key space" />
      <figcaption className="mt-3 text-sm leading-relaxed text-ink-muted">
        <strong className="text-ink">The same two episodes in the latent-key space</strong> (Camera-butter, PCA; ten
        corrected episodes in memory). Drag the slider: both dots move with the clips. The dots in the background are
        rollouts of the frozen policy from other initial states.
      </figcaption>
    </figure>
  );
};
