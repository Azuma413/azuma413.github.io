import React, { FC, ReactNode, useEffect, useRef, useState } from 'react';
import { AMBER, BLUE, GRAY, GREEN } from './theme';

const INK = '#1f2937';
const MUTED = '#6b7280';
const GRID = '#e7e5e4';
const Y_TICKS = [0, 25, 50, 75, 100];

/** Width of the container in px, so that charts are drawn 1:1 and their text never scales down. */
const useWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
};

interface TooltipRow {
  name: string;
  value: string;
  mark: ReactNode;
}

const Tooltip: FC<{ x: number; width: number; title: string; rows: TooltipRow[] }> = ({ x, width, title, rows }) => (
  <div
    className="pointer-events-none absolute top-2 z-10 w-max max-w-[12.5rem] sm:max-w-[20rem] rounded-lg border border-hair bg-white px-3 py-2 text-xs shadow-md"
    style={x < width / 2 ? { left: x + 14 } : { right: width - x + 14 }}
  >
    <div className="mb-1 font-medium text-ink-muted">{title}</div>
    {rows.map((r) => (
      <div key={r.name} className="flex items-center gap-2 leading-5">
        <svg viewBox="0 0 16 8" className="h-2 w-4 flex-shrink-0" aria-hidden>
          {r.mark}
        </svg>
        <span className="font-semibold tabular-nums text-ink">{r.value}</span>
        <span className="text-ink-muted">{r.name}</span>
      </div>
    ))}
  </div>
);

const YAxis: FC<{ x0: number; x1: number; y: (v: number) => number }> = ({ x0, x1, y }) => (
  <g>
    {Y_TICKS.map((v) => (
      <g key={v}>
        <line x1={x0} x2={x1} y1={y(v)} y2={y(v)} stroke={GRID} />
        <text x={x0 - 8} y={y(v) + 4} textAnchor="end" fontSize={12} fill={MUTED} className="tabular-nums">
          {v}
        </text>
      </g>
    ))}
  </g>
);

// ---------------------------------------------------------------- success against the number of corrected episodes

const EPISODES = [1, 3, 5, 10];
const FROZEN = { mean: 23.7, low: 18.8, high: 28.8 };
/** Six-task means with 95% bootstrap intervals [mean, low, high] at n = 1, 3, 5, 10. */
const CURVES = [
  {
    name: 'Fine-tuning, 5,000 steps',
    color: AMBER,
    dash: '6 4',
    dx: 0,
    points: [[65.7, 61.6, 69.8], [78.2, 74.0, 82.2], [81.8, 77.1, 86.1], [84.1, 79.0, 89.2]],
  },
  {
    name: 'Fine-tuning, early stopping',
    color: AMBER,
    dash: undefined,
    dx: -7,
    points: [[57.9, 53.1, 62.6], [63.5, 58.0, 69.0], [65.3, 59.4, 70.9], [73.8, 68.2, 79.4]],
  },
  {
    name: 'MIKU (no training)',
    color: GREEN,
    dash: undefined,
    dx: 7,
    points: [[68.3, 63.9, 72.5], [79.2, 75.4, 82.8], [81.3, 77.6, 84.9], [76.7, 72.0, 81.2]],
  },
];
const LEGEND_ORDER = [2, 0, 1];
/** The word joiner keeps the interval on one line. */
const interval = (low: number, high: number) => `(${low.toFixed(0)}–\u2060${high.toFixed(0)})`;

export const SuccessCurve: FC = () => {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const height = 360;
  const m = { l: 48, r: 24, t: 12, b: 46 };
  const x = (n: number) => m.l + 14 + (n / 10) * (width - m.l - m.r - 28);
  const y = (v: number) => m.t + (1 - v / 100) * (height - m.t - m.b);
  const columns = [0, ...EPISODES];

  const lineMark = (c: (typeof CURVES)[number]) => (
    <path d="M0 4h16" stroke={c.color} strokeWidth={c.color === GREEN ? 3 : 2} strokeDasharray={c.dash && '4 2.5'} />
  );
  const frozenMark = <path d="M0 4h16" stroke={GRAY} strokeWidth={1.5} strokeDasharray="3 2" />;
  const rows = (i: number): TooltipRow[] => [
    ...LEGEND_ORDER.filter(() => i > 0).map((k) => {
      const [mean, low, high] = CURVES[k].points[i - 1];
      return {
        name: `${CURVES[k].name} ${interval(low, high)}`,
        value: `${mean.toFixed(0)}%`,
        mark: lineMark(CURVES[k]),
      };
    }),
    {
      name: `Frozen policy ${interval(FROZEN.low, FROZEN.high)}`,
      value: `${FROZEN.mean.toFixed(0)}%`,
      mark: frozenMark,
    },
  ];

  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-light">
        {LEGEND_ORDER.map((k) => (
          <li key={k} className="flex items-center gap-2">
            <svg viewBox="0 0 16 8" className="h-2.5 w-6" aria-hidden>
              {lineMark(CURVES[k])}
            </svg>
            {CURVES[k].name}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <svg viewBox="0 0 16 8" className="h-2.5 w-6" aria-hidden>
            {frozenMark}
          </svg>
          Frozen policy
        </li>
      </ul>
      <div ref={ref} className="relative" onPointerLeave={() => setHover(null)}>
        <svg width={width} height={height} className="block" role="group" aria-label="Mean success rate over six tasks against the number of corrected episodes">
          <YAxis x0={m.l} x1={width - m.r} y={y} />
          {columns.map((n) => (
            <text key={n} x={x(n)} y={height - m.b + 20} textAnchor="middle" fontSize={12} fill={MUTED}>
              {n}
            </text>
          ))}
          <text x={(m.l + width - m.r) / 2} y={height - 6} textAnchor="middle" fontSize={13} fill={INK}>
            corrected episodes per task
          </text>
          <text transform={`translate(13 ${(m.t + height - m.b) / 2}) rotate(-90)`} textAnchor="middle" fontSize={13} fill={INK}>
            mean success rate (%)
          </text>
          {hover !== null && (
            <line x1={x(columns[hover])} x2={x(columns[hover])} y1={m.t} y2={height - m.b} stroke="#94a3b8" />
          )}
          <line x1={m.l} x2={width - m.r} y1={y(FROZEN.mean)} y2={y(FROZEN.mean)} stroke={GRAY} strokeWidth={1.5} strokeDasharray="6 4" />
          {CURVES.map((c) => {
            const points = c.points.map(([v], i) => [x(EPISODES[i]) + c.dx, y(v)]);
            return (
              <g key={c.name}>
                <polyline
                  points={[[x(0), y(FROZEN.mean)], ...points].map((p) => p.join(',')).join(' ')}
                  fill="none"
                  stroke={c.color}
                  strokeWidth={c.color === GREEN ? 3 : 2}
                  strokeDasharray={c.dash}
                  strokeLinejoin="round"
                />
                {c.points.map(([, low, high], i) => (
                  <path
                    key={i}
                    d={`M${points[i][0] - 4},${y(low)}h8M${points[i][0]},${y(low)}V${y(high)}M${points[i][0] - 4},${y(high)}h8`}
                    stroke={c.color}
                    strokeWidth={1.25}
                  />
                ))}
                {points.map(([px, py], i) => (
                  <circle
                    key={i}
                    cx={px}
                    cy={py}
                    r={c.color === GREEN ? 5.5 : 4.5}
                    fill={c.dash ? '#fff' : c.color}
                    stroke={c.dash ? c.color : '#fff'}
                    strokeWidth={2}
                  />
                ))}
              </g>
            );
          })}
          <circle cx={x(0)} cy={y(FROZEN.mean)} r={5} fill={GRAY} stroke="#fff" strokeWidth={2} />
          {columns.map((n, i) => {
            const left = i === 0 ? m.l : (x(columns[i - 1]) + x(n)) / 2;
            const right = i === columns.length - 1 ? width - m.r : (x(n) + x(columns[i + 1])) / 2;
            return (
              <rect
                key={n}
                x={left}
                y={m.t}
                width={right - left}
                height={height - m.t - m.b}
                fill="transparent"
                tabIndex={0}
                role="img"
                aria-label={`${n} corrected episodes: ${rows(i).map((r) => `${r.name} ${r.value}`).join(', ')}`}
                className="outline-none"
                onPointerEnter={() => setHover(i)}
                onPointerDown={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              />
            );
          })}
        </svg>
        {hover !== null && (
          <Tooltip
            x={x(columns[hover])}
            width={width}
            title={`${columns[hover]} corrected episode${columns[hover] === 1 ? '' : 's'}, mean (95% CI)`}
            rows={rows(hover)}
          />
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- which direction is written at the recalls

const GROUPS = ['Robot-bowl', 'Camera-butter', 'Noise-bowl', 'Lang-bowl', 'Camera-milk', 'Noise-book', 'Mean'];
const DIRECTIONS = [
  { name: 'Frozen policy', color: GRAY },
  { name: 'Random direction at the same recalls', color: BLUE },
  { name: 'MIKU', color: GREEN },
];
/** Success (%) per group: frozen policy, random direction, MIKU. */
const DIRECTION_RESULTS: Record<1 | 10, number[][]> = {
  1: [[5, 26, 87], [39, 25, 89], [18, 12, 43], [18, 30, 59], [26, 49, 97], [36, 35, 35], [24, 29, 68]],
  10: [[5, 36, 74], [39, 27, 100], [18, 14, 69], [18, 29, 71], [26, 54, 100], [36, 27, 46], [24, 31, 77]],
};

export const DirectionBars: FC = () => {
  const [ref, measured] = useWidth();
  const [n, setN] = useState<1 | 10>(1);
  const [hover, setHover] = useState<number | null>(null);
  const width = Math.max(measured, 600);
  const height = 300;
  const m = { l: 48, r: 8, t: 22, b: 30 };
  const slot = (width - m.l - m.r) / GROUPS.length;
  const bar = Math.min(24, (slot - 22) / 3);
  const y = (v: number) => m.t + (1 - v / 100) * (height - m.t - m.b);
  const data = DIRECTION_RESULTS[n];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-light">
          {DIRECTIONS.map((d) => (
            <li key={d.name} className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: d.color }} aria-hidden />
              {d.name}
            </li>
          ))}
        </ul>
        <div className="inline-flex rounded-full border border-hair bg-white p-0.5 text-sm" role="group" aria-label="Corrected episodes">
          {([1, 10] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={n === k}
              onClick={() => setN(k)}
              className={`rounded-full px-3 py-1 transition-colors ${
                n === k ? 'bg-ink font-medium text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {k === 1 ? '1 episode' : '10 episodes'}
            </button>
          ))}
        </div>
      </div>
      <div ref={ref} className="overflow-x-auto">
        <div className="relative" style={{ width }} onPointerLeave={() => setHover(null)}>
          <svg width={width} height={height} className="block" role="group" aria-label="Success rate per task by written direction">
            <YAxis x0={m.l} x1={width - m.r} y={y} />
            <text transform={`translate(13 ${(m.t + height - m.b) / 2}) rotate(-90)`} textAnchor="middle" fontSize={13} fill={INK}>
              success rate (%)
            </text>
            {/* The mean is set apart from the tasks */}
            <line x1={width - m.r - slot} x2={width - m.r - slot} y1={m.t} y2={height - m.b} stroke="#94a3b8" />
            {GROUPS.map((g, i) => {
              const x0 = m.l + i * slot + (slot - 3 * bar - 4) / 2;
              return (
                <g
                  key={g}
                  tabIndex={0}
                  role="img"
                  aria-label={`${g}: ${DIRECTIONS.map((d, j) => `${d.name} ${data[i][j]}%`).join(', ')}`}
                  className="outline-none"
                  onPointerEnter={() => setHover(i)}
                  onPointerDown={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                >
                  <rect x={m.l + i * slot} y={m.t} width={slot} height={height - m.t - m.b} fill={hover === i ? '#1f29370a' : 'transparent'} />
                  {data[i].map((v, j) => {
                    const x = x0 + j * (bar + 2);
                    const r = 4;
                    const top = y(v);
                    return (
                      <path
                        key={j}
                        d={`M${x},${y(0)}V${top + r}q0,${-r} ${r},${-r}h${bar - 2 * r}q${r},0 ${r},${r}V${y(0)}Z`}
                        fill={DIRECTIONS[j].color}
                      />
                    );
                  })}
                  <text x={x0 + 2.5 * bar + 4} y={y(data[i][2]) - 6} textAnchor="middle" fontSize={12} fontWeight={600} fill={INK}>
                    {data[i][2]}
                  </text>
                  <text x={m.l + (i + 0.5) * slot} y={height - m.b + 19} textAnchor="middle" fontSize={12} fontWeight={g === 'Mean' ? 600 : 400} fill={INK}>
                    {g}
                  </text>
                </g>
              );
            })}
          </svg>
          {hover !== null && (
            <Tooltip
              x={m.l + (hover + 0.5) * slot}
              width={width}
              title={GROUPS[hover]}
              rows={DIRECTIONS.map((d, j) => ({
                name: d.name,
                value: `${data[hover][j]}%`,
                mark: <path d="M0 4h16" stroke={d.color} strokeWidth={3} />,
              }))}
            />
          )}
        </div>
      </div>
    </div>
  );
};
