import React, { useEffect, useState, FC, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import AnimatedDiv from './AnimatedDiv';
import { useDocumentMeta } from './useDocumentMeta';
import {
  ClearanceSlider,
  ClearanceTrace,
  Legend,
  LineChart,
  MaskClip,
  RetryEpisode,
  Teaser,
} from './HatsuneFigures';
import { Curve, MEAN_BASE, MEAN_BY_RESET, MEAN_BY_STEP, Method, RESETS, STEPS, TASK_BY_RESET } from '../data/hatsune';

// Dedicated, paper-style page for HATSUNE.
// Routed at /projects/hatsune (see App.tsx) — it takes precedence over the generic
// /projects/:slug Markdown detail page. The matching entry in data/projects.js
// still supplies the Research-list row and the build-time SEO prerender.

const AUTHORS = [
  { name: 'Kaneyoshi Hiratsuka', href: '/' },
  { name: 'Satoshi Yamamori' },
  { name: 'Jun Morimoto' },
];

const ARXIV_ID = '2612.34118';

const LINKS = [
  { label: 'Paper', href: `https://arxiv.org/pdf/${ARXIV_ID}`, icon: '📄' },
  { label: 'arXiv', href: `https://arxiv.org/abs/${ARXIV_ID}`, icon: '📚' },
];

const BIBTEX = `@misc{hiratsuka2026hatsunehumanresetawaretemporallylocal,
      title={HATSUNE: Human-Reset-Aware Temporally Local Residual Policy for Online VLA Adaptation},
      author={Kaneyoshi Hiratsuka and Satoshi Yamamori and Jun Morimoto},
      year={2026},
      eprint={2612.34118},
      archivePrefix={arXiv},
      primaryClass={cs.RO},
      url={https://arxiv.org/abs/2612.34118},
}`;

const HEADLINE = [
  { value: '55% → 84%', label: 'mean success over six tasks after four human resets' },
  { value: '+14 to +63 pts', label: 'over DSRL and EXPO-FT on five of six tasks, at every checkpoint from reset 4 on' },
  { value: '4.3–6.1', label: 'grasp segments per training episode on three tasks, against 1.2–2.3 without retries' },
];

const SEGMENT_FRAMES = [
  { alt: 'Gripper above the scene', label: 'approach' },
  { alt: 'Gripper over the can', label: 'VLA predicts “close”' },
  { alt: 'Gripper lowering around the can', label: 'edited actions' },
  { alt: 'Gripper closing on the can', label: 'gripper closes' },
  { alt: 'Can lifted off the table', label: 'judged: lifted' },
];

const TASKS = ['BBQ-Layout', 'Milk-Camera', 'Tomato-Camera', 'Bowl-Layout-A', 'Bowl-Layout-B', 'Milk-Pose'];
const PERTURBATION: Record<string, string> = {
  'BBQ-Layout': 'rearranged objects',
  'Milk-Camera': 'shifted camera',
  'Tomato-Camera': 'shifted camera',
  'Bowl-Layout-A': 'added clutter',
  'Bowl-Layout-B': 'added clutter',
  'Milk-Pose': 'perturbed initial arm pose',
};

/** Table I, top: success (%) after 5,000 forward steps, [mean, SD over three seeds] per task. */
const SUCCESS: { method: string; group: 'ours' | 'ablation' | 'baseline'; cells: [number, number?][] }[] = [
  { method: 'Base VLA', group: 'baseline', cells: [[48], [64], [24], [60], [75], [61]] },
  { method: 'DSRL', group: 'baseline', cells: [[53, 12], [74, 2], [29, 6], [54, 5], [66, 4], [50, 8]] },
  { method: 'EXPO-FT (20-step)', group: 'baseline', cells: [[52, 6], [71, 12], [22, 4], [58, 4], [59, 14], [54, 7]] },
  { method: 'HATSUNE', group: 'ours', cells: [[95, 7], [92, 5], [87, 7], [92, 7], [99, 1], [73, 8]] },
  { method: 'w/o retry', group: 'ablation', cells: [[95, 5], [84, 8], [79, 4], [90, 9], [96, 7], [71, 9]] },
  { method: 'w/o dense reward', group: 'ablation', cells: [[91, 6], [87, 9], [25, 10], [52, 1], [85, 8], [51, 5]] },
  { method: 'sparse segment', group: 'ablation', cells: [[61, 6], [66, 24], [49, 20], [62, 11], [81, 13], [60, 4]] },
  { method: 'sparse episode', group: 'ablation', cells: [[57, 32], [71, 12], [28, 6], [65, 3], [77, 7], [52, 12]] },
];

/** Table I, bottom: evaluation episodes out of 100 in which the object is never lifted (after ten resets). */
const NEVER_LIFTED = [
  { method: 'Base VLA', cells: [33, 33, 61, 40, 22, 29] },
  { method: 'DSRL', cells: [29, 15, 54, 45, 29, 29] },
  { method: 'EXPO-FT (20-step)', cells: [35, 22, 58, 39, 32, 31] },
  { method: 'HATSUNE', cells: [0, 4, 8, 8, 2, 29] },
];

const last = (c?: Curve) => c!.mean[c!.mean.length - 1];
const LADDER = [
  { name: 'Base VLA', what: 'frozen, no edits', value: MEAN_BASE },
  { name: 'Sparse episode', what: 'edits every chunk, task reward', value: last(MEAN_BY_STEP['sparse episode']) },
  { name: 'Sparse segment', what: '+ edits only the grasp segment, grasp outcome', value: last(MEAN_BY_STEP['sparse segment']) },
  { name: 'HATSUNE w/o retry', what: '+ dense geometric reward, structured critic', value: last(MEAN_BY_STEP['w/o retry']) },
  { name: 'HATSUNE', what: '+ reverse-replay retries', value: last(MEAN_BY_STEP.HATSUNE) },
];

const HYPOTHESES = [
  {
    id: 'H1 + H1a',
    name: 'Local learning with dense feedback',
    verdict: 'Holds on 5 of 6 tasks',
    ok: true,
    body: 'HATSUNE beats both episode-level baselines at every checkpoint from reset 4 on. Milk-Pose is the exception.',
  },
  {
    id: 'H1',
    name: 'Temporal locality alone',
    verdict: 'Not clearly supported',
    ok: false,
    body: 'With sparse rewards, confining the learner to the segment raises the mean only from 58% to 63%. The segment pays off mainly by making the geometric reward computable.',
  },
  {
    id: 'H1a',
    name: 'Dense geometric feedback',
    verdict: 'Holds on 6 of 6 tasks',
    ok: true,
    body: 'With the grasp outcome as the only reward, success is lower at every checkpoint from reset 4 on.',
  },
  {
    id: 'H2',
    name: 'Segment repetition',
    verdict: 'Holds on 5 of 6 tasks',
    ok: true,
    body: 'Without retries, success is lower at 22 of 28 checkpoints from reset 4 on, and the same number of forward steps costs 1.5 to 3.4 times as many human resets.',
  },
];

const BASELINES: Method[] = ['HATSUNE', 'DSRL', 'EXPO-FT'];
const ABLATIONS: Method[] = ['HATSUNE', 'w/o retry', 'w/o dense reward'];
const formatSteps = (s: number) => `${s / 1000}k`;

const Section: FC<{ id?: string; title: string; children: ReactNode }> = ({ id, title, children }) => (
  <section id={id} className="mt-14 sm:mt-20">
    <h2 className="mb-5 border-b border-hair pb-2 font-heading text-2xl font-bold text-ink">
      {title}
    </h2>
    {children}
  </section>
);

const Step: FC<{ n: number; title: string; tag: string }> = ({ n, title, tag }) => (
  <h3 className="mb-3 mt-12 flex items-start gap-x-3 font-heading text-xl font-semibold text-ink">
    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-accent-soft font-sans text-sm font-bold text-accent">
      {n}
    </span>
    <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
      {title}
      <span className="rounded-full border border-hair bg-white px-2.5 py-0.5 font-sans text-xs font-medium text-ink-muted">
        {tag}
      </span>
    </span>
  </h3>
);

const Tex: FC<{ children: string; block?: boolean }> = ({ children, block = false }) => {
  const html = { __html: katex.renderToString(children, { displayMode: block }) };
  return block ? (
    <div className="my-4 overflow-x-auto overflow-y-hidden text-ink" dangerouslySetInnerHTML={html} />
  ) : (
    <span className="text-ink" dangerouslySetInnerHTML={html} />
  );
};

/** The values behind a group of charts, as text. */
const Numbers: FC<{ rows: { name: string; xs: string[]; curves: Partial<Record<Method, Curve>> }[]; methods: Method[] }> = ({
  rows,
  methods,
}) => (
  <details className="mt-4 text-sm text-ink-light">
    <summary className="cursor-pointer text-accent hover:text-accent-hover">Show the numbers</summary>
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[34rem] border-collapse text-sm">
        <tbody>
          {rows.map((row) => (
            <React.Fragment key={row.name}>
              <tr className="border-b border-ink-faint/40">
                <th className="pb-1 pr-3 pt-4 text-left font-semibold text-ink">{row.name}</th>
                {row.xs.map((x) => (
                  <th key={x} className="px-3 pb-1 pt-4 text-right font-medium text-ink-muted">
                    {x}
                  </th>
                ))}
              </tr>
              {methods.map((m) => (
                <tr key={m} className="border-t border-hair/70">
                  <td className="py-1 pr-3">{m}</td>
                  {row.curves[m]!.mean.map((v, i) => (
                    <td key={i} className="whitespace-nowrap px-3 py-1 text-right tabular-nums">
                      {v.toFixed(1)}{' '}
                      <span className="text-xs text-ink-muted">
                        [{row.curves[m]!.lo[i].toFixed(0)}, {row.curves[m]!.hi[i].toFixed(0)}]
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  </details>
);

const resetLabels = RESETS.map((r) => `${r} resets`);
const stepLabels = STEPS.map((s) => `${formatSteps(s)} steps`);

const HatsunePage: FC = () => {
  useDocumentMeta(
    'HATSUNE: Human-Reset-Aware Temporally Local Residual Policy for Online VLA Adaptation | Kaneyoshi Hiratsuka',
    'HATSUNE adapts a frozen vision-language-action model online by learning only in the grasp segment, with a dense geometric reward and reverse-replay retries that save human resets.'
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(BIBTEX).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const best = TASKS.map((_, i) => Math.max(...SUCCESS.map((r) => r.cells[i][0])));
  const fewest = TASKS.map((_, i) => Math.min(...NEVER_LIFTED.map((r) => r.cells[i])));

  return (
    <div className="pt-24 pb-20 lg:pt-28 lg:pb-28">
      {/* ---------- Hero ---------- */}
      <header className="container mx-auto px-4 sm:px-6 lg:px-8">
        <AnimatedDiv>
          <div className="mx-auto max-w-4xl text-center">
            <Link
              to="/#research"
              className="mb-8 inline-block text-sm text-accent hover:text-accent-hover"
            >
              &larr; Back to Research
            </Link>

            <h1 className="font-heading font-bold leading-tight tracking-tight text-ink">
              <span className="block text-4xl sm:text-5xl lg:text-6xl">HATSUNE</span>
              <span className="mt-4 block text-xl sm:text-2xl lg:text-3xl">
                Human-Reset-Aware Temporally Local Residual Policy for Online VLA Adaptation
              </span>
            </h1>

            {/* Authors */}
            <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-base text-ink-light">
              {AUTHORS.map((a) => (
                <li key={a.name}>
                  {a.href ? (
                    <Link to={a.href} className="text-accent hover:text-accent-hover">
                      {a.name}
                    </Link>
                  ) : (
                    a.name
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-ink-muted">Kyoto University</p>

            {/* Links */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-80"
                >
                  <span aria-hidden>{link.icon}</span>
                  {link.label}
                </a>
              ))}
              <a
                href="#bibtex"
                className="inline-flex items-center gap-2 rounded-full border border-hair bg-white px-5 py-2 text-sm font-semibold text-ink-light shadow-sm transition-colors hover:text-ink"
              >
                BibTeX
              </a>
            </div>

            <p className="mx-auto mt-10 max-w-3xl text-lg font-medium leading-relaxed text-ink sm:text-xl">
              Pretrained robot policies often fail at one short moment: the grasp. HATSUNE learns only there, and rewinds to
              try again before it needs a human reset.
            </p>
          </div>
        </AnimatedDiv>
      </header>

      {/* ---------- Body ---------- */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <article className="mx-auto mt-8 max-w-4xl text-base leading-relaxed text-ink-light sm:text-lg">
          <Teaser />

          <dl className="mt-10 grid gap-4 sm:grid-cols-3">
            {HEADLINE.map((h) => (
              <div key={h.label} className="flex flex-col rounded-xl border border-hair bg-white p-5">
                <dt className="order-2 mt-1 text-sm leading-relaxed text-ink-muted">{h.label}</dt>
                <dd className="text-2xl font-semibold tracking-tight text-ink">{h.value}</dd>
              </div>
            ))}
          </dl>

          <Section title="Abstract">
            <p className="mb-4">
              Vision-language-action (VLA) models provide a promising foundation for generalist robotic manipulation, yet
              their adaptation through online reinforcement learning remains costly in robot interactions and human resets.
              Existing approaches typically optimize policies at the episode level, although failures of pretrained policies
              often arise within short, temporally localized segments of otherwise successful behaviors. We hypothesize that
              exploiting this temporal locality can improve the sample efficiency of online adaptation, while repeatedly
              practicing these segments can reduce reliance on human resets.
            </p>
            <p className="mb-4">
              To test this hypothesis, we present <strong className="text-ink">HATSUNE</strong>, a temporally localized
              residual policy learning framework that concentrates learning on grasp segments identified through the VLA’s own
              action predictions. The key idea is to leverage temporal localization to enable{' '}
              <strong className="text-ink">dense geometric feedback</strong> and{' '}
              <strong className="text-ink">autonomous retries through reverse replay</strong>, while preserving pretrained
              behaviors outside the targeted segments. This enables informative experience collection without repeatedly
              executing entire tasks or requiring task-specific reset procedures.
            </p>
            <p>
              Experiments on six LIBERO-Plus tasks show that HATSUNE raises success within four human resets and outperforms
              DSRL and EXPO-FT by 14–63 points on five tasks. Ablation studies confirm that temporal localization is most
              effective when coupled with dense geometric feedback, while segment repetition consistently improves sample
              efficiency per human reset. These results demonstrate that exploiting temporal locality enables both
              informative feedback and autonomous practice, substantially reducing the human effort required for online VLA
              adaptation.
            </p>
          </Section>

          <Section title="Key Idea">
            <p className="mb-4">
              When a grasp misses by a little, the whole episode can fail. Episode-level RL then gives one reward for the entire
              episode, which says little about which action was wrong, and a person has to reset the scene before the next
              try. HATSUNE keeps both the learning and the repetition inside the short window that decides the outcome.
            </p>
            <figure className="my-8">
              <div className="overflow-x-auto rounded-xl border border-hair bg-white p-3 shadow-sm sm:p-5">
                <img
                  src="/images/hatsune/overview.svg"
                  alt="Episode-level RL gives one reward and one grasp attempt per human reset. HATSUNE edits only the grasp segment, reverses after a miss and gets about five attempts per human reset."
                  width={966}
                  height={522}
                  className="h-auto w-full min-w-[36rem]"
                />
              </div>
              <figcaption className="mt-3 text-sm leading-relaxed text-ink-muted">
                <strong className="text-ink">HATSUNE learns only in the grasp segment and repeats it.</strong> (a)
                Episode-level RL acts on every chunk with one reward per episode. (b) HATSUNE edits the VLA only in the grasp
                segment and retries misses via reverse replay.
                <span className="sm:hidden"> Swipe the figure to see all of it.</span>
              </figcaption>
            </figure>
          </Section>

          <Section title="How It Works">
            <p>
              The VLA stays frozen. A small residual policy adds a bounded edit to the six end-effector dimensions of its
              actions, and never touches the gripper command.
            </p>

            <Step n={1} title="Let the VLA mark the grasp" tag="temporal locality · H1" />
            <p className="mb-6">
              A grasp segment opens when the action chunk predicted by the VLA switches the gripper from open to closed. It
              ends with the chunk that executes the closing command, or after five chunks. Outside the segment the robot
              executes the VLA’s actions unchanged, so no labels or task-specific rules are needed.
            </p>
            <figure className="my-8">
              <div className="overflow-x-auto pb-1">
                <div className="min-w-[36rem]">
                  <div className="grid grid-cols-5 gap-2">
                    {SEGMENT_FRAMES.map((f, i) => (
                      <img
                        key={f.label}
                        src={`/images/hatsune/segment-${i + 1}.jpg`}
                        alt={f.alt}
                        loading="lazy"
                        className="aspect-square w-full rounded-lg border border-hair object-cover"
                      />
                    ))}
                  </div>
                  <div className="mt-2 grid grid-cols-5 gap-2 text-center text-xs text-ink-muted sm:text-sm">
                    {SEGMENT_FRAMES.map((f) => (
                      <span key={f.label}>{f.label}</span>
                    ))}
                  </div>
                  <div className="mt-2 grid grid-cols-5 gap-2 text-center text-xs font-semibold sm:text-sm">
                    <span className="rounded-md bg-slate-200 py-1.5 text-ink">VLA</span>
                    <span className="col-span-3 rounded-md py-1.5 text-white" style={{ background: '#0072B2' }}>
                      grasp segment: VLA + residual edit
                    </span>
                    <span className="rounded-md bg-slate-200 py-1.5 text-ink">VLA, then judge</span>
                  </div>
                </div>
              </div>
            </figure>

            <Step n={2} title="Rewind and try again" tag="segment repetition · H2" />
            <p>
              After the grasp is judged, the robot replays its executed actions in reverse to just before the segment and
              lets the VLA run into it again. It stops once a success follows a failure, or after five identical outcomes in
              a row. A human reset is needed only at the end of the episode. Reverse replay rarely disturbs the scene: only
              30 of 780 failed segments went without a retry because an object had moved more than 10&nbsp;cm.
            </p>
            <RetryEpisode />

            <Step n={3} title="Score every step with geometry" tag="dense geometric feedback · H1a" />
            <div className="grid items-start gap-6 sm:grid-cols-[1fr_16rem]">
              <div className="min-w-0">
                <p className="mb-4">
                  A real robot has no simulator state, so all learning signals come from RGB-D images, the camera calibration
                  and forward kinematics:
                </p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>
                    A <strong className="text-ink">VLM</strong> marks the target object with one point.
                  </li>
                  <li>
                    <strong className="text-ink">SAM&nbsp;3</strong> tracks it in the front and wrist cameras.
                  </li>
                  <li>
                    <strong className="text-ink">F2G-Pose</strong> estimates the grasp point.
                  </li>
                  <li>
                    <strong className="text-ink">Wrist depth</strong> places the mask between the fingertips.
                  </li>
                </ul>
                <p className="mt-4">
                  The <em>clearance</em> <Tex>m</Tex> is the distance from the worse end of the object to its nearer
                  fingertip, in units of the finger opening. Its potential <Tex>{'\\Phi'}</Tex> grades a grasp before the
                  fingers close:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-x-10">
                  <Tex block>{'m = \\min_{b\\in\\mathcal{B}} \\min(b,\\,1-b)'}</Tex>
                  <Tex block>{'\\Phi(m) = \\mathrm{clip}(m/0.1,\\,-1,\\,1)'}</Tex>
                </div>
              </div>
              <div className="mx-auto w-full max-w-[16rem]">
                <MaskClip />
              </div>
            </div>
            <ClearanceSlider />
            <p>
              Each step is rewarded for the change in <Tex>{'\\Phi'}</Tex>, for the change the edit itself is predicted to
              cause, and for moving the fingers toward the grasp point. The outcome of the attempt adds 0 for a success and −1
              for a miss.
            </p>
            <ClearanceTrace />

            <Step n={4} title="Learn with geometry, act without it" tag="structured critic" />
            <p>
              The critics share the structure of the reward: the value of the state plus the predicted effect of the edit on
              the two geometric terms. Their gradient therefore points toward a better grasp even while returns are still
              uninformative. The residual actor sees only the front and wrist images, the robot state, its edits so far and
              the VLA’s chunk. Masks, depth and pose estimation are needed for training, not for acting.
            </p>
          </Section>

          <Section title="Results">
            <p className="mb-6">
              We adapt the public <Tex>{'\\pi_{0.5}'}</Tex> policy fine-tuned on LIBERO to six LIBERO-Plus tasks, each a
              pick-and-place task under one perturbation. Every method gets 5,000 forward steps per run and three seeds, and
              each checkpoint is evaluated on 100 episodes without retries.
            </p>

            <div className="rounded-xl border border-hair bg-white p-4 shadow-sm sm:p-6">
              <h3 className="font-heading text-lg font-semibold text-ink">HATSUNE against episode-level RL</h3>
              <p className="mb-4 mt-1 text-sm text-ink-muted">
                Success (%), mean over three seeds with 95% bootstrap CI. Point at a chart to read the values.
              </p>
              <Legend methods={BASELINES} names={{ 'EXPO-FT': 'EXPO-FT (20-step)' }} />
              <div className="mt-5 grid gap-x-6 gap-y-6 sm:grid-cols-2">
                <LineChart
                  title="Six-task mean, per human reset"
                  xs={RESETS}
                  xLabel="human resets"
                  base={MEAN_BASE}
                  curves={MEAN_BY_RESET}
                  methods={BASELINES}
                  yRange={[40, 100]}
                  height={240}
                />
                <LineChart
                  title="Six-task mean, per forward step"
                  xs={STEPS}
                  xLabel="forward steps"
                  formatX={formatSteps}
                  base={MEAN_BASE}
                  curves={MEAN_BY_STEP}
                  methods={BASELINES}
                  yRange={[40, 100]}
                  height={240}
                />
              </div>
              <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 border-t border-hair pt-6 sm:grid-cols-3 sm:gap-x-6">
                {TASK_BY_RESET.map((t) => (
                  <div key={t.task}>
                    <LineChart
                      title={t.task}
                      xs={RESETS}
                      xLabel="human resets"
                      base={t.base}
                      curves={t.curves}
                      methods={BASELINES}
                    />
                    <p className="text-center text-xs text-ink-muted">{PERTURBATION[t.task]}</p>
                  </div>
                ))}
              </div>
              <Numbers
                methods={BASELINES}
                rows={[
                  { name: 'Six-task mean, per human reset', xs: resetLabels, curves: MEAN_BY_RESET },
                  { name: 'Six-task mean, per forward step', xs: stepLabels, curves: MEAN_BY_STEP },
                  ...TASK_BY_RESET.map((t) => ({ name: t.task, xs: resetLabels, curves: t.curves })),
                ]}
              />
            </div>

            <p className="mb-6 mt-8">
              The gain comes from the grasp itself. After ten resets on the five tasks where HATSUNE wins, both baselines
              still fail to lift the object in 15 to 58 of 100 episodes, and HATSUNE in at most 8.
            </p>

            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[46rem] border-collapse text-sm">
                <caption className="caption-bottom pt-3 text-left text-sm text-ink-muted">
                  Top: success of the policy in use at the 5,000th forward step, mean ± SD over three seeds. Bottom:
                  evaluation episodes out of 100 in which the object is never lifted, after ten human resets. Best mean in
                  bold.
                </caption>
                <thead>
                  <tr className="border-b-2 border-ink-faint/40">
                    <th className="py-2 pr-3 text-left font-semibold text-ink">Success (%) ↑</th>
                    {TASKS.map((t) => (
                      <th key={t} className="px-2 py-2 text-right font-semibold text-ink">
                        {t}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SUCCESS.map((r) => (
                    <tr
                      key={r.method}
                      className={`border-t border-hair/70 ${r.group === 'ours' ? 'bg-accent-soft/60' : ''}`}
                    >
                      <td
                        className={`py-1.5 pr-3 ${
                          r.group === 'ours' ? 'font-semibold text-ink' : r.group === 'ablation' ? 'pl-4 text-ink-muted' : ''
                        }`}
                      >
                        {r.method}
                      </td>
                      {r.cells.map(([mean, sd], i) => (
                        <td key={TASKS[i]} className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums">
                          <span className={mean === best[i] ? 'font-bold text-ink' : ''}>{mean}</span>
                          {sd !== undefined && <span className="text-xs text-ink-muted"> ±{sd}</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="border-b-2 border-ink-faint/40">
                    <th className="pb-2 pr-3 pt-6 text-left font-semibold text-ink" colSpan={7}>
                      Never lifted (of 100) ↓
                    </th>
                  </tr>
                  {NEVER_LIFTED.map((r) => (
                    <tr
                      key={r.method}
                      className={`border-t border-hair/70 ${r.method === 'HATSUNE' ? 'bg-accent-soft/60' : ''}`}
                    >
                      <td className={`py-1.5 pr-3 ${r.method === 'HATSUNE' ? 'font-semibold text-ink' : ''}`}>{r.method}</td>
                      {r.cells.map((v, i) => (
                        <td key={TASKS[i]} className="px-2 py-1.5 text-right tabular-nums">
                          <span className={v === fewest[i] ? 'font-bold text-ink' : ''}>{v}</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="What Makes It Work">
            <p className="mb-6">
              The paper states its hypotheses up front and tests each with an ablation. The dense reward and the retries both
              help. Restricting learning to the grasp is not enough by itself.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              {HYPOTHESES.map((h) => (
                <div key={h.id} className="rounded-xl border border-hair bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-accent">{h.id}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        h.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {h.ok ? '✓' : '△'} {h.verdict}
                    </span>
                  </div>
                  <h3 className="mt-2 font-heading text-lg font-semibold text-ink">{h.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-light">{h.body}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-xl border border-hair bg-white p-4 shadow-sm sm:p-6">
              <h3 className="font-heading text-lg font-semibold text-ink">Adding one component at a time</h3>
              <p className="mt-1 text-sm text-ink-muted">Six-task mean success (%) after 5,000 forward steps</p>
              <div className="mt-5 space-y-4">
                {LADDER.map((bar) => (
                  <div key={bar.name}>
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                      <span>
                        <span className="font-semibold text-ink">{bar.name}</span>{' '}
                        <span className="text-ink-muted">{bar.what}</span>
                      </span>
                      <span className="font-semibold tabular-nums text-ink">{bar.value.toFixed(0)}</span>
                    </div>
                    <div className="h-3 w-full rounded-r bg-stone-100">
                      <div
                        className="h-full rounded-r"
                        style={{ width: `${bar.value}%`, background: bar.name === 'HATSUNE' ? '#0072B2' : '#94a3b8' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-hair bg-white p-4 shadow-sm sm:p-6">
              <h3 className="font-heading text-lg font-semibold text-ink">Retries save resets, not steps</h3>
              <p className="mb-4 mt-1 text-sm text-ink-muted">
                Without retries, learning is about as fast per forward step but slower per human reset. Without the dense
                reward, it is slower on both axes. Six-task mean success (%), 95% bootstrap CI.
              </p>
              <Legend methods={ABLATIONS} />
              <div className="mt-5 grid gap-x-6 gap-y-6 sm:grid-cols-2">
                <LineChart
                  title="Per human reset"
                  xs={RESETS}
                  xLabel="human resets"
                  base={MEAN_BASE}
                  curves={MEAN_BY_RESET}
                  methods={ABLATIONS}
                  yRange={[40, 100]}
                  height={240}
                />
                <LineChart
                  title="Per forward step"
                  xs={STEPS}
                  xLabel="forward steps"
                  formatX={formatSteps}
                  base={MEAN_BASE}
                  curves={MEAN_BY_STEP}
                  methods={ABLATIONS}
                  yRange={[40, 100]}
                  height={240}
                />
              </div>
              <Numbers
                methods={ABLATIONS}
                rows={[
                  { name: 'Per human reset', xs: resetLabels, curves: MEAN_BY_RESET },
                  { name: 'Per forward step', xs: stepLabels, curves: MEAN_BY_STEP },
                ]}
              />
            </div>
          </Section>

          <Section title="Limitations and Next Steps">
            <ul className="list-disc space-y-3 pl-6">
              <li>
                <strong className="text-ink">Retries assume that a success will come.</strong> On Milk-Pose, all 38 training
                episodes of HATSUNE ended after five failed attempts at the first grasp, so the critic never saw a success.
                We will explore returning control to the VLA after repeated failures.
              </li>
              <li>
                <strong className="text-ink">All results are in simulation.</strong> We plan to test HATSUNE on a physical
                ViperX-300 arm with a wrist-mounted RGB-D camera, and with a second policy, FLUX&nbsp;3 Action, on the
                RoboLab benchmark.
              </li>
            </ul>
          </Section>

          <Section id="bibtex" title="BibTeX">
            <div className="relative">
              <button
                type="button"
                onClick={handleCopy}
                className="absolute right-3 top-3 rounded-md border border-hair bg-white px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
              <pre className="overflow-x-auto rounded-xl border border-hair bg-white p-5 pr-20 text-xs leading-relaxed text-ink-light sm:text-sm">
                <code>{BIBTEX}</code>
              </pre>
            </div>
          </Section>

          <div className="mt-16 border-t border-hair pt-8">
            <Link to="/#research" className="text-sm text-accent hover:text-accent-hover">
              &larr; Back to Research
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
};

export default HatsunePage;
