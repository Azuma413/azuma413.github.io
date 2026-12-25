import React, { useEffect, useState, FC, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useDocumentMeta } from './useDocumentMeta';
import { LatentExplorer, TaskGallery, Teaser } from './miku/Rollouts';
import { DirectionBars, SuccessCurve } from './miku/Charts';
import { GREEN, GREEN_DARK, GREEN_SOFT } from './miku/theme';

// Dedicated, paper-style page for MIKU (arXiv:2612.00519).
// Routed at /projects/miku (see App.tsx) — it takes precedence over the generic
// /projects/:slug Markdown detail page. The matching entry in data/projects.js
// still supplies the Research-list row and the build-time SEO prerender.
// All numbers are those of arXiv v1.

const AUTHORS = [
  { name: 'Kaneyoshi Hiratsuka', href: '/' },
  { name: 'Satoshi Yamamori' },
  { name: 'Jun Morimoto' },
];

const ARXIV_ID = '2612.00519';

const LINKS = [
  { label: 'Paper', href: `https://arxiv.org/pdf/${ARXIV_ID}`, icon: '📄' },
  { label: 'arXiv', href: `https://arxiv.org/abs/${ARXIV_ID}`, icon: '📚' },
  { label: 'Base policy', href: 'https://huggingface.co/Azuma413/pi05-libero-selfrollout-lora', icon: '🤗' },
  { label: 'Training data', href: 'https://huggingface.co/datasets/Azuma413/libero-pi05-success-rollouts', icon: '🤗' },
];

const BIBTEX = `@misc{hiratsuka2026mikutrainingfreeadaptationvisionlanguageaction,
      title={MIKU: Training-Free Adaptation of Vision-Language-Action Models via Retrieval-Augmented Flow Steering}, 
      author={Kaneyoshi Hiratsuka and Satoshi Yamamori and Jun Morimoto},
      year={2026},
      eprint={2612.00519},
      archivePrefix={arXiv},
      primaryClass={cs.RO},
      url={https://arxiv.org/abs/2612.00519}, 
}`;

const TASK_COLUMNS = ['Robot-bowl', 'Camera-butter', 'Noise-bowl', 'Lang-bowl', 'Camera-milk', 'Noise-book', 'Mean'];

/** Success rate (%) with ten corrected episodes (Table I); `group` starts a new block. */
const RESULTS: { method: string; values: number[]; group?: boolean; ours?: boolean }[] = [
  { method: 'Frozen policy', values: [5, 39, 18, 18, 26, 36, 24] },
  { method: 'Retrieve-then-Steer, published', values: [5, 39, 18, 18, 26, 36, 24], group: true },
  { method: 'Retrieve-then-Steer, rescaled', values: [15, 46, 32, 29, 33, 35, 32] },
  { method: 'Fine-tuning, early stopping', values: [92, 85, 68, 60, 96, 42, 74], group: true },
  { method: 'Fine-tuning, 5,000 steps', values: [98, 83, 78, 82, 98, 66, 84] },
  { method: 'MIKU', values: [74, 100, 69, 71, 100, 46, 77], group: true, ours: true },
  { method: 'Fine-tuning + MIKU', values: [25, 100, 77, 79, 98, 48, 71] },
];
const BEST = TASK_COLUMNS.map((_, i) => Math.max(...RESULTS.map((r) => r.values[i])));

/** Recall key at ten corrected episodes: mean success (%) and share of replans with a recall (%). */
const KEYS = [
  { name: 'SigLIP, off the shelf (no robot data)', success: 80, recall: 36 },
  { name: 'SigLIP inside the policy', success: 75, recall: 31 },
  { name: 'Language model, layer 8 (MIKU)', success: 77, recall: 31, ours: true },
  { name: 'Language model, last layer', success: 52, recall: 55 },
  { name: 'Action expert, before the output', success: 55, recall: 69 },
];

const Section: FC<{ id?: string; title: string; children: ReactNode }> = ({ id, title, children }) => (
  <section id={id} className="mt-14 sm:mt-20">
    <h2 className="mb-5 border-b border-hair pb-2 font-heading text-2xl font-bold text-ink">
      {title}
    </h2>
    {children}
  </section>
);

const SubHeading: FC<{ children: ReactNode }> = ({ children }) => (
  <h3 className="mb-2 mt-12 font-heading text-xl font-semibold text-ink">{children}</h3>
);

const Panel: FC<{ children: ReactNode; caption: ReactNode }> = ({ children, caption }) => (
  <figure className="my-6 rounded-xl border border-hair bg-white p-4 shadow-sm sm:p-6">
    {children}
    <figcaption className="mt-3 text-sm leading-relaxed text-ink-muted">{caption}</figcaption>
  </figure>
);

const Tex: FC<{ children: string; display?: boolean }> = ({ children, display = false }) => (
  <span
    className={display ? 'block overflow-x-auto overflow-y-hidden text-base' : undefined}
    dangerouslySetInnerHTML={{ __html: katex.renderToString(children, { displayMode: display }) }}
  />
);

const Pi05: FC = () => (
  <span className="whitespace-nowrap">
    π<sub>0.5</sub>
  </span>
);

const Cite: FC<{ id: string; children: ReactNode }> = ({ id, children }) => (
  <a
    href={`https://arxiv.org/abs/${id}`}
    target="_blank"
    rel="noopener noreferrer"
    className="text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
  >
    {children}
  </a>
);

/** Schematic: in which episodes a correction given in episode 1 is in effect. */
const CorrectionTimeline: FC = () => {
  const cell = 'flex h-10 items-center justify-center rounded-md text-sm';
  const given = (
    <div className={`${cell} border border-ink-faint/60 bg-white font-medium text-ink`}>given</div>
  );
  const active = (key: number) => (
    <div key={key} className={`${cell} font-semibold text-white`} style={{ backgroundColor: GREEN_DARK }}>
      ✓
    </div>
  );
  const gone = (key: number) => (
    <div key={key} className={`${cell} bg-hair/60 text-ink-muted`}>
      –
    </div>
  );
  const rows = [
    { name: 'Steering only', note: 'acts once', cells: [1, 2, 3, 4, 5].map(gone) },
    {
      name: 'Fine-tuning',
      note: 'kept after training',
      cells: [
        <div key="run" className={`${cell} col-span-3 bg-[#fbecc9] text-ink`}>
          training run
        </div>,
        active(4),
        active(5),
      ],
    },
    { name: 'MIKU', note: 'kept as data', cells: [1, 2, 3, 4, 5].map(active) },
  ];
  return (
    <div className="space-y-4">
      <div className="hidden gap-1.5 text-center text-xs text-ink-muted sm:grid sm:grid-cols-[10rem_repeat(6,minmax(0,1fr))]">
        <span />
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <span key={n}>episode {n}</span>
        ))}
      </div>
      {rows.map((r) => (
        <div key={r.name} className="sm:grid sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-center sm:gap-1.5">
          <div className="mb-1.5 flex items-baseline gap-2 sm:mb-0 sm:block">
            <div className="text-base font-semibold leading-tight text-ink">{r.name}</div>
            <div className="text-sm text-ink-muted">{r.note}</div>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {given}
            {r.cells}
          </div>
        </div>
      ))}
    </div>
  );
};

const STEPS = [
  {
    title: 'Record',
    math: '\\mathrm{FC}(\\boldsymbol{\\epsilon},\\mathbf{u})_{h\\le L,\\,1:3}=\\sigma\\mathbf{u}',
    body: (
      <>
        At a moment of their choice, the operator presses keys that select a direction <Tex>{'\\mathbf{u}'}</Tex>.{' '}
        <Cite id="2606.10180">Flow Control</Cite> writes it into the translation part of the sampling noise, and the
        frozen policy turns it into a motion it has learned.
      </>
    ),
  },
  {
    title: 'Store',
    math: '\\mathbf{k}_t=\\frac{\\operatorname{vec}(\\mathbf{h}_t)-\\boldsymbol{\\mu}}{\\lVert\\operatorname{vec}(\\mathbf{h}_t)-\\boldsymbol{\\mu}\\rVert}',
    body: (
      <>
        MIKU stores <Tex>{'\\mathbf{u}'}</Tex> with a latent key <Tex>{'\\mathbf{k}_t'}</Tex> of that moment: the image
        features <Tex>{'\\mathbf{h}_t'}</Tex> at layer 8 of the policy’s own language model, pooled, centered and
        normalized. The policy computes them for every action anyway.
      </>
    ),
  },
  {
    title: 'Recall',
    math: '1-\\mathbf{k}_t^{\\top}\\mathbf{k}_{j^\\star}\\le\\tau',
    body: (
      <>
        In later episodes, MIKU looks up the nearest stored key <Tex>{'\\mathbf{k}_{j^\\star}'}</Tex> each time the
        policy plans. If it lies within the radius <Tex>{'\\tau'}</Tex>, its direction is written into the noise again.
        Otherwise the policy acts alone.
      </>
    ),
  },
];

const MIKUPage: FC = () => {
  useDocumentMeta(
    'MIKU: Training-Free Adaptation of Vision-Language-Action Models via Retrieval-Augmented Flow Steering | Kaneyoshi Hiratsuka',
    'MIKU stores each human correction with the latent state in which it was given and replays it when a frozen VLA reaches a similar state. One corrected episode raises mean success on new initial states from 24% to 68% without a gradient step.'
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

  return (
    <div className="pt-24 pb-20 lg:pt-28 lg:pb-28">
      {/* ---------- Hero ---------- */}
      <header className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <Link to="/#research" className="mb-8 inline-block text-sm text-accent hover:text-accent-hover">
            &larr; Back to Research
          </Link>

          <h1 className="font-heading font-bold tracking-tight text-ink">
            <span className="block text-6xl leading-none sm:text-7xl">MIKU</span>
            <span className="sr-only">: </span>
            <span className="mx-auto mt-5 block max-w-3xl text-balance text-2xl leading-snug sm:text-3xl">
              Training-Free Adaptation of <span className="whitespace-nowrap">Vision-Language-Action</span> Models via{' '}
              <span className="whitespace-nowrap">Retrieval-Augmented</span> Flow Steering
            </span>
          </h1>
          <p className="mt-4 text-base text-ink-muted">
            <strong className="text-ink">M</strong>emorizing <strong className="text-ink">I</strong>nterventions for{' '}
            <strong className="text-ink">K</strong>nowledge <strong className="text-ink">U</strong>tilization
          </p>

          <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-base text-ink-light">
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
          <p className="mt-2 text-sm text-ink-muted">Kyoto University</p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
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
          </div>
        </div>
      </header>

      {/* ---------- Body ---------- */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <article className="mx-auto mt-10 max-w-4xl text-base leading-relaxed text-ink-light sm:text-lg">
          <Teaser />

          <p className="mx-auto mt-10 max-w-3xl text-balance text-center font-heading text-xl leading-relaxed text-ink sm:text-2xl">
            MIKU stores each human correction with the latent state in which it was given, and replays it when the robot
            reaches a similar state again.
          </p>
          <dl className="mt-8 grid gap-6 text-center sm:grid-cols-3">
            {[
              ['24% → 68%', 'mean success on new initial states after one corrected episode, over six perturbed tasks'],
              ['0', 'gradient steps, extra rollouts or extra models'],
              ['5,000 steps', 'of fine-tuning on the same episode reach about the same success (66%)'],
            ].map(([value, label]) => (
              <div key={value} className="flex flex-col-reverse justify-end">
                <dt className="mx-auto mt-1 max-w-[16rem] text-sm leading-snug text-ink-muted">{label}</dt>
                <dd className="text-3xl font-semibold text-ink">{value}</dd>
              </div>
            ))}
          </dl>

          <Section title="Abstract">
            <p>
              Vision-language-action (VLA) policies still fail under modest scene changes, yet a human who watches can
              often correct them on the spot; in flow-matching VLAs, the operator does so by writing a coarse direction
              into the sampling noise, without changing any weight. Such a correction acts only at the moment it is
              given, and keeping it requires fine-tuning, which delays every correction by a training run. We
              hypothesize that a human correction remains valid at states similar to the one where it was given, so that
              a robot can keep corrections as data rather than as weights and use each one from the moment it is given.
              Following this hypothesis, we present <strong className="text-ink">MIKU</strong> (Memorizing Interventions
              for Knowledge Utilization), a training-free method that stores each intervention as a pair of a latent key
              from the policy’s own backbone and the operator’s direction. Whenever the nearest stored key lies within
              the largest nearest-neighbor distance among the stored keys, MIKU writes that key’s direction into the
              noise again. On six perturbed LIBERO-plus manipulation tasks, a single corrected episode raises the mean
              success rate on new initial states from 24% to 68% without a gradient step, matching fine-tuning with
              5,000 steps on the same episode and fine-tuning with early stopping on five times as many episodes.
            </p>
          </Section>

          <Section title="Why Keep Corrections as Data?">
            <p className="mb-4">
              An operator can steer a flow-matching VLA on the spot, but the fix is gone in the next episode. Fine-tuning
              keeps it, but only once a training run has finished, and until then the robot repeats the failure that was
              just corrected.
            </p>
            <Panel
              caption={
                <>
                  <strong className="text-ink">When is a correction from episode 1 available?</strong> Schematic; the
                  length of the training run is not to scale.
                </>
              }
            >
              <CorrectionTimeline />
            </Panel>
            <p className="mb-4">
              Operators respond to what the robot faces, and the same direction suits every state that presents the same
              problem. This leads to our research hypothesis:
            </p>
            <p
              className="rounded-xl px-5 py-4 font-heading text-lg font-semibold leading-relaxed text-ink sm:text-xl"
              style={{ backgroundColor: GREEN_SOFT }}
            >
              A human correction remains valid at states similar to the one where it was given.
            </p>
          </Section>

          <Section id="method" title="Method">
            <p>
              MIKU adds a memory to a frozen flow-matching VLA and changes nothing else.
            </p>
            <figure className="my-6">
              <div className="overflow-x-auto rounded-xl border border-hair bg-white p-3 shadow-sm sm:p-4">
                <img
                  src="/images/miku/overview.svg"
                  alt="Left: a correction given at one state is recalled at a similar latent state. Right: while recording, the operator's direction is written into the noise and stored with a key; during recall, the direction of the nearest key within the radius is written into the noise again."
                  width={1560}
                  height={562}
                  loading="lazy"
                  className="h-auto w-full min-w-[44rem]"
                />
              </div>
              <figcaption className="mt-3 text-sm leading-relaxed text-ink-muted">
                <strong className="text-ink">Overview.</strong> (a) A correction given at key{' '}
                <Tex>{'\\mathbf{k}_j'}</Tex> is reused at a nearby latent state <Tex>{'\\mathbf{k}_t'}</Tex>. (b) While
                an operator corrects an episode, MIKU stores each direction with its key. Later, it recalls the direction
                of the nearest key without an operator.
              </figcaption>
            </figure>
            <ol className="grid gap-4 lg:grid-cols-3">
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex flex-col rounded-xl border border-hair bg-white p-5">
                  <h3 className="flex items-center gap-2.5 font-heading text-lg font-semibold text-ink">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full font-sans text-sm font-bold text-white"
                      style={{ backgroundColor: GREEN_DARK }}
                    >
                      {i + 1}
                    </span>
                    {step.title}
                  </h3>
                  <p className="mb-4 mt-3 text-sm leading-relaxed">{step.body}</p>
                  <div className="mt-auto rounded-lg bg-accent-soft/60 px-2 py-3 text-center text-ink">
                    <Tex display>{step.math}</Tex>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-6">
              The radius needs no tuning. It is the largest distance from any key of the corrected episodes to its nearest
              neighbor, so a state farther away than that lies outside what the memory has seen:
            </p>
            <div className="my-4 text-ink">
              <Tex display>
                {'\\tau=\\max_{\\mathbf{k}\\in\\mathcal{K}}\\ \\min_{\\mathbf{k}^{\\prime}\\in\\mathcal{K}\\setminus\\{\\mathbf{k}\\}}\\bigl(1-\\mathbf{k}^{\\top}\\mathbf{k}^{\\prime}\\bigr)'}
              </Tex>
            </div>
            <p>
              With the same sampling noise, an episode without a recall is exactly the episode of the frozen policy.
              Every change in outcome can therefore be traced to a recall.
            </p>
          </Section>

          <Section id="rollouts" title="Rollouts on Six Perturbed Tasks">
            <p className="mb-6">
              The policy is <Cite id="2504.16054"><Pi05 /></Cite> on <Cite id="2510.13626">LIBERO-plus</Cite>, which changes the camera, the initial arm pose, the image quality or
              the instruction. Both clips of a pair start from the same held-out initial state with the same sampling
              noise. Green arrows show the recalled directions, and green bars show when they act.
            </p>
            <TaskGallery />
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              Clips are examples in which the frozen policy fails and MIKU, with ten corrected episodes, succeeds. The
              percentages cover all held-out initial states: 20 per task (21 for Camera-butter) with 5 rollouts each,
              and the one-episode values average three choices of the corrected episode. Noise-bowl is shown without the image
              noise; the inset is what the policy receives.
            </p>
          </Section>

          <Section id="results" title="Results">
            <h3 className="mb-2 font-heading text-xl font-semibold text-ink">
              One corrected episode is worth a fine-tuning run
            </h3>
            <p>
              Replaying the corrections of a single episode raises the mean success rate from 24% to 68%. Fine-tuning on
              the same episode reaches 66% with 5,000 steps and 58% with early stopping. MIKU stays level with
              5,000-step fine-tuning up to five episodes. With ten episodes, 5,000-step fine-tuning is ahead (84% against
              77%), after a training run that MIKU does not need.
            </p>
            <Panel
              caption={
                <>
                  <strong className="text-ink">Mean success over the six tasks</strong> on held-out initial states. Error
                  bars: 95% bootstrap confidence intervals over initial states. Points are offset sideways for
                  readability.
                </>
              }
            >
              <SuccessCurve />
            </Panel>

            <div className="-mx-4 mt-8 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[46rem] border-collapse text-sm">
                <caption className="caption-bottom pt-3 text-left text-sm leading-relaxed text-ink-muted">
                  Success rate (%) with ten corrected episodes; best per column in bold.{' '}
                  <Cite id="2605.10094">Retrieve-then-Steer</Cite> uses the same ten episodes as its memory. With its published similarity threshold it never retrieves, so we also
                  report a threshold rescaled to this memory.
                </caption>
                <thead>
                  <tr className="border-b-2 border-ink-faint/40">
                    <th scope="col" className="py-2 pl-1 pr-3 text-left align-bottom font-semibold text-ink">Method</th>
                    {TASK_COLUMNS.map((c) => (
                      <th key={c} scope="col" className="px-2 py-2 text-right align-bottom font-semibold leading-tight text-ink">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {RESULTS.map((r) => (
                    <tr
                      key={r.method}
                      className={r.group ? 'border-t border-ink-faint/40' : undefined}
                      style={r.ours ? { backgroundColor: GREEN_SOFT } : undefined}
                    >
                      <th
                        scope="row"
                        className={`whitespace-nowrap py-1.5 pl-1 pr-3 text-left ${r.ours ? 'font-bold text-ink' : 'font-normal'}`}
                      >
                        {r.method}
                      </th>
                      {r.values.map((v, i) => (
                        <td
                          key={TASK_COLUMNS[i]}
                          className={`px-2 py-1.5 text-right tabular-nums ${v === BEST[i] ? 'font-bold text-ink' : ''}`}
                        >
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <SubHeading>The gain comes from the recalled direction</SubHeading>
            <p>
              Would any push at these moments help? We keep the recall rule and write a random direction instead. Success
              then rises only from 24% to 29% with one corrected episode, and to 31% with ten, against 68% and 77% for
              MIKU. Even a direction drawn from the same memory at random stays behind on all six tasks (63% on average
              with ten episodes).
            </p>
            <Panel
              caption={
                <>
                  <strong className="text-ink">Same recalls, different directions.</strong> Success on held-out initial
                  states. With one episode, values are means over three choices of that episode.
                </>
              }
            >
              <DirectionBars />
            </Panel>

            <SubHeading>Recall takes the robot out of the failing region</SubHeading>
            <p>
              Without memory, the episode stays among the latent states of other failed rollouts. With MIKU, it recalls
              two corrections on the way in, leaves that region, and recalls two more near the basket.
            </p>
            <LatentExplorer />

            <SubHeading>General image features also work as the key</SubHeading>
            <p>
              An off-the-shelf <Cite id="2303.15343">SigLIP</Cite> encoder that has never seen robot data works about as well as the policy’s own
              layer 8. States that need the same correction are thus also close in general image features. Keys from the
              last language-model layer or the action expert recall about twice as often and succeed less.
            </p>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-sm">
                <caption className="caption-bottom pt-3 text-left text-sm text-ink-muted">
                  Six-task means with ten corrected episodes. Recall rate: share of replans at which a direction is
                  recalled.
                </caption>
                <thead>
                  <tr className="border-b-2 border-ink-faint/40 text-left">
                    <th scope="col" className="py-2 pl-1 pr-3 font-semibold text-ink">Recall key</th>
                    <th scope="col" className="w-[38%] px-3 py-2 font-semibold text-ink">Success rate</th>
                    <th scope="col" className="px-2 py-2 text-right font-semibold text-ink">Recall rate</th>
                  </tr>
                </thead>
                <tbody>
                  {KEYS.map((k) => (
                    <tr key={k.name} className="border-t border-hair" style={k.ours ? { backgroundColor: GREEN_SOFT } : undefined}>
                      <th scope="row" className={`py-2 pl-1 pr-3 text-left ${k.ours ? 'font-bold text-ink' : 'font-normal'}`}>
                        {k.name}
                      </th>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 flex-1">
                            <div
                              className="h-full rounded-r"
                              style={{ width: `${k.success}%`, backgroundColor: k.ours ? GREEN : '#a3aab5' }}
                            />
                          </div>
                          <span className="w-9 text-right tabular-nums text-ink">{k.success}%</span>
                        </div>
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">{k.recall}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="Limitations">
            <ul className="list-disc space-y-3 pl-6">
              <li>
                <strong className="text-ink">Simulation only.</strong> All results come from one VLA on one benchmark.
                MIKU uses only quantities that a real robot also has, but we have not tested it on one yet.
              </li>
              <li>
                <strong className="text-ink">More memory is not always better.</strong> On three tasks, success fell from
                five to ten corrected episodes.
              </li>
              <li>
                <strong className="text-ink">Recall after fine-tuning can push too far.</strong> Adding MIKU to the
                fine-tuned policy helps on five tasks, but on Robot-bowl success falls from 92% to 25%: the policy has
                already partly learned the corrections that are replayed on top.
              </li>
            </ul>
          </Section>

          <Section title="BibTeX">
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

export default MIKUPage;
