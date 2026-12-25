// Single source of truth for Research + Projects entries.
// Imported by the app (components/Projects.tsx) AND the build-time SEO prerender
// (scripts/prerender-seo.js), so it must stay plain data — no JSX / React imports.
//
// NOTE: `date` and `venue` are PROVISIONAL (inferred from titles/context).
// Replace them with the authoritative list when available.

export const projectsData = [
  {
    slug: 'challenge-atom-2026',
    category: 'project',
    date: '2026-12-22',
    venue: 'Challenge ATOM',
    title: 'Challenge ATOM 2026 Grand Prize: PatchAssist, a Patch-Applying Robot',
    description:
      'Led the technical development of PatchAssist, a bimanual VLA robot that applies pain-relief patches to a person\'s back and can be corrected by voice mid-motion. Won the Challenge ATOM Grand Prize with KUPAC.',
    longDescription: `
### Overview
Our KUPAC team won the **Grand Prize (Challenge ATOM大賞)** at [Challenge ATOM](https://www.c-atom.tech/), a student contest for Physical AI that addresses the challenges of an aging society. I led the technical development.

Our robot, **PatchAssist**, applies pain-relief patches (湿布) to a person's back. You tell it where the patch should go, and you can correct it while it moves: "a little more to the right."

### Demo
<iframe width="890" height="509" src="https://www.youtube.com/embed/1C7kjLE-_-8" title="湿布貼りロボット" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>

[Watch on YouTube](https://youtu.be/1C7kjLE-_-8)

### Why patches?
The idea came from interviews with older relatives of our team members, who told us they could not put a patch on their own back. It is a small task, but having to ask someone for help every time is a real burden.

It may look like a comical job for a robot, but it combines several hard problems:

- **Deformable object manipulation.** A patch bends and wrinkles as it is handled.
- **One-sided adhesion.** If the sticky side folds onto itself, the patch is ruined.
- **Contact with a human body.** The robot has to press firmly enough to make the patch stick, but gently enough for a person.

### How it works
1. The user says where the patch should go. A vision-language model combines the request with the camera image and outputs a target bounding box.
2. Depth from the head camera turns that box into a 3D contact point, adjusted to stay within reach of both arms.
3. A fine-tuned **π0.5** policy generates the bimanual motion: the left hand places the patch, the right hand holds it down while the left peels off the backing, and the right hand then presses it flat.
4. The robot backs away and checks the result from the camera image. If the attempt failed, it checks whether it is still holding the patch and retries when needed.

If the user speaks during the motion, the robot pauses as soon as it detects speech, without waiting for transcription. It then updates the target, retreats, and replans.

![PatchAssist architecture: a high-level VLM outputs a target bounding box, a π0.5 policy generates actions steered by a geometric reward, and low-level impedance control drives the OpenArm robot](/images/challenge-atom-2026/architecture.png)

*System architecture (labels in Japanese).*

### Improving the VLA
We worked on the policy's behavior at both training time and inference time.

**Training**
- **Bounding-box conditioning.** The target box is drawn on the input image and also conditions the policy through FiLM.
- **Binding loss.** We applied the binding loss from [ListenVLA](https://arxiv.org/abs/2610.16313) to the bounding box, encouraging the policy to follow the specified target.
- **Proprioceptive memory.** Following [AIRoA-0](https://arxiv.org/abs/2611.03815), the policy also receives a history of joint states.

**Inference and control**
- **Steering with VLS.** Based on [VLS](https://arxiv.org/abs/2602.03973), the gradient of a geometric reward steers action generation toward the target. The reward uses forward kinematics to measure the distance between the hand and the 3D target.
- **Impedance control.** Gravity-compensated impedance control handles contact, while a safety layer monitors joint angles, velocities, and tracking.

We collected 96 demonstrations by VR teleoperation, trained on 65 annotated episodes, and fine-tuned the full model for 20,000 steps.

### System
| Component | Role |
| --- | --- |
| OpenArm 2.0 | Two 7-DoF arms with grippers; a cushion on the right gripper presses the patch |
| ZED Mini | Head-mounted stereo depth camera |
| Wrist cameras | Right: motion generation. Left: checking the grip on the patch |
| RTX 5090 workstation | VLA inference, image processing, and robot control |
| ReazonSpeech / VOICEVOX | Japanese speech recognition / spoken replies |
| dora-rs | Dataflow connecting sensors, inference, and control |

### Where it stands
On a mannequin, the real robot runs the whole sequence from spoken request to applied patch, and can change its target and resume when corrected mid-motion.

Before it can help real people, we still need safety evaluation on the human body, support for different body shapes and postures, quantitative measurement of success rate and placement accuracy, and faster responses to voice corrections.

![Astro Boy statue beside the Challenge ATOM message panel at the venue](/images/challenge-atom-2026/venue.jpg)

*At the Challenge ATOM venue.*

### Team
PatchAssist was built by eight KUPAC members from Kyoto University, Waseda University, and Nara Institute of Science and Technology. Thank you to everyone on the team!

### Related links
- [Challenge ATOM official website](https://www.c-atom.tech/)
- [Feature article 1: 「もう少し右」に応えるロボット 湿布貼りから始まるフィジカルAI](https://www.c-atom.tech/post/%E3%80%8C%E3%82%82%E3%81%86%E5%B0%91%E3%81%97%E5%8F%B3%E3%80%8D%E3%81%AB%E5%BF%9C%E3%81%88%E3%82%8B%E3%83%AD%E3%83%9C%E3%83%83%E3%83%88-%E6%B9%BF%E5%B8%83%E8%B2%BC%E3%82%8A%E3%81%8B%E3%82%89%E5%A7%8B%E3%81%BE%E3%82%8B%E3%83%95%E3%82%A3%E3%82%B8%E3%82%AB%E3%83%ABai)
- [Feature article 2: 「あ、そこそこ、もうちょっと上！」を学習中。湿布貼りロボット開発記](https://www.c-atom.tech/post/%E3%80%8C%E3%81%82%E3%80%81%E3%81%9D%E3%81%93%E3%81%9D%E3%81%93%E3%80%81%E3%82%82%E3%81%86%E3%81%A1%E3%82%87%E3%81%A3%E3%81%A8%E4%B8%8A%EF%BC%81%E3%80%8D%E3%82%92%E5%AD%A6%E7%BF%92%E4%B8%AD%E3%80%82%E6%B9%BF%E5%B8%83%E8%B2%BC%E3%82%8A%E3%83%AD%E3%83%9C%E3%83%83%E3%83%88%E9%96%8B%E7%99%BA%E8%A8%98)
`,
    imageUrl: '/images/news/challenge-atom-2026.jpg',
    tags: ['VLA', 'Bimanual Manipulation', 'Deformable Objects', 'Physical AI', 'OpenArm', 'KUPAC'],
  },

  {
    slug: 'hatsune',
    category: 'research',
    date: '2026-12-21',
    venue: 'ArXiv',
    title: 'HATSUNE: Human-Reset-Aware Temporally Local Residual Policy for Online VLA Adaptation',
    description:
      'Online RL for a frozen VLA that learns only in the grasp segment, with a dense geometric reward and reverse-replay retries. Raises mean success on six LIBERO-Plus tasks from 55% to 84% within four human resets.',
    // NOTE: /projects/hatsune is rendered by components/HatsunePage.tsx (a dedicated
    // paper-style page), not by the generic Markdown detail page. This
    // longDescription is what the build-time SEO prerender indexes.
    longDescription: `
### Abstract
Vision-language-action (VLA) models provide a promising foundation for generalist robotic manipulation, yet their adaptation through online reinforcement learning remains costly in robot interactions and human resets. We present **HATSUNE**, a temporally localized residual policy learning framework that concentrates learning on grasp segments identified through the VLA's own action predictions. Temporal localization enables dense geometric feedback and autonomous retries through reverse replay, while preserving pretrained behaviors outside the targeted segments.

### Method
- **Grasp segment.** The VLA's own gripper command opens the segment. A residual policy edits the frozen VLA's actions only there.
- **Reverse-replay retries.** After an attempt, the robot replays its actions in reverse and tries the grasp again without a human reset.
- **Dense geometric reward.** The clearance of the object between the fingertips, computed from RGB-D images, scores every step before the fingers close.

### Results
On six LIBERO-Plus tasks, HATSUNE raises success within four human resets and outperforms DSRL and EXPO-FT by 14 to 63 points on five tasks.

### Links
- Paper / arXiv: [arXiv:2612.34118](https://arxiv.org/abs/2612.34118)
`,
    imageUrl: '/images/hatsune/og.png',
    tags: ['VLA', 'Reinforcement Learning', 'Residual Policy', 'Grasping', 'LIBERO-Plus'],
  },

  {
    slug: 'miku',
    category: 'research',
    date: '2026-11-30',
    venue: 'ArXiv',
    title: 'MIKU: Training-Free Adaptation of Vision-Language-Action Models via Retrieval-Augmented Flow Steering',
    description:
      'A memory for frozen VLAs that stores each human correction with its latent state and replays it at similar states. One corrected episode raises mean success on new initial states from 24% to 68% without a gradient step.',
    // NOTE: /projects/miku is rendered by components/MIKUPage.tsx (a dedicated
    // paper-style page), not by the generic Markdown detail page. This
    // longDescription is what the build-time SEO prerender indexes.
    longDescription: `
**Kaneyoshi Hiratsuka, Satoshi Yamamori, Jun Morimoto** — Kyoto University.

### Overview
Vision-language-action (VLA) policies still fail under modest scene changes, yet a human who watches can often correct them on the spot. Such a correction acts only at the moment it is given, and keeping it requires fine-tuning, which delays every correction by a training run.

**MIKU** (Memorizing Interventions for Knowledge Utilization) follows from the hypothesis that a human correction remains valid at states similar to the one where it was given. It stores each intervention as a pair of a latent key from the policy's own backbone and the operator's direction. When a stored key lies close enough to the current state, MIKU writes its direction into the sampling noise of the frozen policy again.

### Results
On six perturbed LIBERO-plus manipulation tasks with a frozen π0.5 policy, a single corrected episode raises the mean success rate on new initial states from **24% to 68%** without a gradient step. This matches fine-tuning with 5,000 steps on the same episode. A random direction written at the same moments reaches only 29%.

### Links
- Paper / arXiv: [arXiv:2612.00519](https://arxiv.org/abs/2612.00519)
- Base policy: [Azuma413/pi05-libero-selfrollout-lora](https://huggingface.co/Azuma413/pi05-libero-selfrollout-lora)
- Training data of the base policy: [Azuma413/libero-pi05-success-rollouts](https://huggingface.co/datasets/Azuma413/libero-pi05-success-rollouts)
`,
    imageUrl: '/images/miku/og.png',
    tags: ['VLA', 'Human Intervention', 'Flow Matching', 'Retrieval', 'Training-Free Adaptation', 'LIBERO-plus'],
  },

  {
    slug: 'verify-act-distill',
    category: 'research',
    date: '2026-10-10',
    venue: 'ArXiv',
    title: 'Verify, Act, Distill: Turning Test-Time Compute into Test-Time Adaptation for Vision-Language-Action Models',
    description:
      'Distilling verifier-guided action aggregation into a VLA retains about 74% of the test-time compute gain in single-candidate inference and improves subsequent candidate aggregation.',
    longDescription: `
### Paper
**Kaneyoshi Hiratsuka, Satoshi Yamamori, Jun Morimoto** — Kyoto University.

[Read the paper on arXiv](https://arxiv.org/abs/2610.14885) · [PDF](https://arxiv.org/pdf/2610.14885)

### Overview
Test-time compute can improve a vision-language-action (VLA) model by generating and evaluating multiple action candidates. When the policy stays frozen, however, this extra computation must be repeated at every execution.

**Verify, Act, Distill** turns these execution decisions into training data for the VLA itself. A fixed verifier scores candidate action chunks, their weighted aggregate is executed, and successful adaptation episodes provide supervision for a small LoRA update. The resulting policy can retain the improvement with a single candidate and no verifier, or use candidate aggregation again for further gains.

### Method
1. **Verify.** Generate eight action chunks with a flow-matching VLA (SmolVLA) and score them with a fixed action verifier.
2. **Act.** Convert the scores into softmax weights and execute the first 10 steps of the weighted aggregate. Store the observation and the full 50-step aggregated plan.
3. **Distill.** After collecting 10 adaptation episodes per task, keep the successful episodes and train only the action expert's LoRA parameters using the standard flow-matching loss.

The policy and verifier remain fixed during episode collection. Adaptation reuses the plans already computed for execution, without additional reinforcement learning or separate rollouts for teacher generation. LoRA parameters are initialized and trained separately for each task; if no episode succeeds, the base policy is retained.

*In the overview figure, “Best-of-N” refers to weighted candidate aggregation. The verifier scores the first 10 steps, while the distillation target contains the complete 50-step plan.*

### Main results
Experiments on **40 LIBERO tasks** use a SmolVLA checkpoint trained for 5k steps, with 10 adaptation episodes per task and evaluation on 50 new episodes per task.

| Policy | Mean success | LIBERO-Long |
| --- | ---: | ---: |
| Base, single candidate | 54.1% | 17.4% |
| Base + eight-candidate aggregation (Agg-8) | 76.4% | 44.0% |
| Distilled, single candidate | **70.6%** | **33.2%** |
| Distilled + Agg-8 | **82.3%** | **57.8%** |

Single-candidate distillation retains approximately **74% of the improvement** from Agg-8: (70.6 − 54.1) / (76.4 − 54.1). Reapplying aggregation to the distilled policy raises the mean success rate further, with a particularly large improvement on long-horizon tasks.

![Per-task success rates before and after distillation, with single-candidate inference on the left and eight-candidate aggregation on the right](/images/verify-act-distill/scatter.png)

*Each point represents one task; points above the diagonal improve after distillation. Single-candidate success improves on 34 of 40 tasks, ties on one, and decreases on five. With aggregation, 24 improve, six tie, and ten decrease.*

### What makes distillation effective?
Filtering for successful adaptation episodes matters: without this filter, mean success falls to 64.4% for single-candidate inference and 78.8% with aggregation. Distilling the base policy's own successful rollouts reaches 63.7% with a single candidate, compared with 70.6% when learning from verifier-aggregated plans.

For the more thoroughly trained 10k checkpoint, single-candidate success also improves, from **83.2% to 86.2%**. On the common 140-task LIBERO-plus subset with distribution shifts, it increases from **20.7% to 24.5%**. Additional gains from reapplying aggregation are limited in these settings.

### Qualitative example
![Rollouts from the same initial state on LIBERO-Long task 9, comparing the base policy, Agg-8, and the distilled policy with Agg-8](/images/verify-act-distill/rollout-long-t9.png)

*On this example, only the distilled policy with Agg-8 completes the task. Thin lines show candidate trajectories, thick lines show the executed weighted average, and rows show time progressing. This is an illustrative case selected as the first evaluation seed where the base policy fails and the distilled policy with Agg-8 succeeds.*

### Scope and limitations
The experiments use simulation, one VLA architecture, one training seed, and separate LoRA parameters per task. Adaptation requires successful episodes: 66 of the 140 LIBERO-plus tasks produced none within the adaptation budget and received no update. Some tasks regress after distillation, and stronger policies do not consistently benefit from applying aggregation again. Real-robot validation and safeguards against regressions remain future work.
`,
    imageUrl: '/images/verify-act-distill/overview.png',
    tags: ['VLA', 'Test-Time Compute', 'Test-Time Adaptation', 'Distillation', 'LoRA', 'LIBERO'],
  },

  {
    slug: 'ihr-2026',
    category: 'project',
    date: '2026-09-19',
    venue: 'iHR 2026',
    title: 'iHR 2026: Building a VLA Evaluation Platform at KUPAC',
    description:
      'A talk on building a low-cost VLA evaluation platform with ILOHA, Quest 3, and LeRobot, from demonstration collection to cloth folding and practical deployment.',
    longDescription: `
### Overview
On 19 September 2026, I gave a talk titled **KUPACにおけるVLA検証基盤の構築** (Building a VLA Evaluation Platform at KUPAC) at the [15th Intelligent Home Robotics Workshop (iHR)](https://www.i-homerobotics.org/activity/iHR15), held at Soka University.

The talk followed our work at KUPAC to build an affordable platform for the complete robot-learning cycle: collecting demonstrations, training policies, deploying them on a real robot, and using the results to improve the system.

### Building the platform
- **ILOHA hardware.** Our custom dual-arm robot combines Robstride QDD motors near the base with Dynamixel motors near the end effectors. Each arm has six joints and a gripper; the setup costs approximately JPY 500,000.
- **MR teleoperation.** Meta Quest 3 controllers act as virtual leader arms. Inverse kinematics converts their poses into joint commands, reducing the cost and space needed for physical leader arms.
- **A PC-centered pipeline.** Quest 3 handles input and inverse kinematics, while the PC manages robot control and data recording. WebSocket carries control commands and UDP carries joint-angle updates.
- **LeRobot integration.** Camera images and joint states are recorded as LeRobot datasets, connecting demonstration collection, policy training, and deployment through a shared robot interface.

### From pick-and-place to cloth folding
We first validated the pipeline by training ACT to move snacks into a box, then tackled folding a 30 cm square handkerchief twice with **X-VLA**.

We collected approximately **307 demonstrations**, varying the initial cloth placement, background, and lighting. After visually assessing demonstration quality, we used 200 high-quality and 53 lower-quality episodes for training, with quality labels added to the language instructions. A clear behavioral difference between the labels had not yet been confirmed; their quantitative benefit remains an open question.

The cloth-folding policy was fine-tuned from X-VLA weights pretrained on garment folding. At the SusHi Tech Tokyo 2026 venue, changes in lighting, background, and camera pose reduced success to roughly **60-70%**. Collecting 50 successful on-site episodes and fine-tuning with the existing data brought success back to nearly **90%**, as reported in the talk.

### Lessons from real hardware
The presentation also covered the practical work needed to keep experiments running: stabilizing inverse kinematics near singularities, improving wireless communication, distributing cameras across USB host controllers, and resolving unreliable motor connections. Similar joint layouts did not guarantee dataset compatibility either: differences in wrist motion prevented direct reuse of an existing bimanual dataset.

These experiences emphasized that reliable hardware and a repeatable data-to-deployment workflow are essential to evaluating VLA policies in practice.

### Related links
Workshop information and the two Qiita articles on which the presentation is based:

- [iHR 2026 workshop website and program](https://www.i-homerobotics.org/activity/iHR15)
- [Qiita: 【MR×LeRobot】Quest 3と自作ロボットで，低コストにロボットデータ収集システムを構築した話](https://qiita.com/hirekatsu0523/items/0b850d63bb9c7182e2fb)
- [Qiita: 【SusHi Tech Tokyo 2026】自作双腕ロボット×VLAで布畳みロボを展示した話](https://qiita.com/hirekatsu0523/items/781b6a368d735f5a6bbe)
`,
    imageUrl: '/images/ihr2026.jpg',
    tags: ['VLA', 'Robotics', 'LeRobot', 'Teleoperation', 'Cloth Folding', 'Talk'],
  },

  {
    slug: 'catch-robo-2026',
    category: 'project',
    date: '2026-09-13',
    venue: 'Catch Robo',
    title: 'Catch Robo 2026: Fully Automated Teaching-Based Control',
    description:
      'Fully automated robot operation using pre-collected trajectories with optimized speeds and positional offsets. Received the Judges\' Special Award at Catch Robo Battle Contest 2026.',
    longDescription: `
### Overview
On 13 September 2026, we participated in **Catch Robo Battle Contest 2026 (キャチロボバトルコンテスト2026)** and received the **Judges' Special Award (審査員特別賞)**.

This year's system achieved fully automated operation through teaching-based control, using trajectories collected in advance.

### Control approach
- **Collect trajectories in advance.** Record the robot motions needed for the task as the basis for teaching-based execution.
- **Optimize speed and offsets.** Adjust the speeds and positional offsets of the collected trajectories before execution.
- **Automate execution.** Execute the optimized trajectories through teaching-based control to perform the task fully automatically.

### YouTube Demo
<iframe width="812" height="461" src="https://www.youtube.com/embed/t6P4GBufZrY" title="Catch Robo Battle Contest 2026 demonstration" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>

[Watch on YouTube](https://youtu.be/t6P4GBufZrY)

### Related
[Catch Robo 2025: MR Teleoperation System](/projects/catch-robo-2025)
`,
    imageUrl: '/images/catchrobo2026.jpg',
    tags: ['Robotics', 'Teaching', 'Trajectory Optimization', 'Automation'],
  },

  {
    slug: 'gatedvla',
    category: 'research',
    date: '2026-11',
    venue: 'AlpaSim Challenge',
    title: 'GatedVLA with Camera-Based Emergency Braking: AlpaSim E2E Closed Loop Challenge Technical Report',
    description:
      'A driving VLA (Qwen-Drive-1.0-4B + flow-matching action expert) with a budgeted visual mask on the expert\'s cross-attention, plus camera-based emergency braking, for the NVIDIA AlpaSim E2E Closed Loop Challenge.',
    // NOTE: /projects/gatedvla is rendered by components/GatedVLAPage.tsx (a dedicated
    // paper-style page), not by the generic Markdown detail page. This
    // longDescription is what the build-time SEO prerender indexes.
    longDescription: `
### Abstract
This report presents **GatedVLA**, our entry (Team HogeHoge) for the Physical AI AV (PAI-AV) track of the NVIDIA AlpaSim E2E Closed Loop Challenge. The learned vision-language-action (VLA) policy pairs the driving-pretrained **Qwen-Drive-1.0-4B** vision-language model with a layer-wise **flow-matching action expert** that outputs a 2.5 s horizon of acceleration and curvature controls, augmented with a **soft visual mask** applied to the expert's cross-attention.

Compared with an identically trained baseline, the masked policy reaches comparable overall open-loop error while reducing error on left turns. In local closed-loop evaluation over the same 150 scenes (two rollouts per scene), the visual mask raises the mean scene score from 0.479 to 0.517. Adding a rule-based **automatic emergency braking (AEB)** module at deployment raises it further to **0.599** and cuts the mean number of scenes with at-fault collisions from 34.0 to 11.0.

### Method
- **Policy** — two front-camera frames and a fixed prompt go into the VLM; a 32-block π₀-style Diffusion Transformer reads each VLM layer through cross-attention and predicts 25 steps of [acceleration, curvature] conditioned on ego history and a route target point 25 m ahead.
- **Budgeted visual mask** — a gating head scores each image token; a bisection-solved bias fixes the mean retention at 0.2 by construction, and $\log m_p$ is added to the expert's cross-attention logits. The gate is trained by self-distillation so that it keeps the tokens carrying navigation intent.
- **Emergency braking** — an RT-DETRv2 detector, flat-ground projection, and a corridor check along the planned path re-time the plan to slow down when the policy fails to brake.

### Links
- Paper / arXiv: [arXiv:2611.01663](https://arxiv.org/abs/2611.01663)
- Code: [github.com/Azuma413/GatedVLA](https://github.com/Azuma413/GatedVLA)
- Challenge: [AlpaSim E2E Closed Loop Challenge 2026](https://huggingface.co/spaces/nvidia/AlpasimE2EClosedLoopChallenge2026)
`,
    imageUrl: '/images/gatedvla/system.png',
    tags: [
      'Autonomous Driving',
      'VLA',
      'Flow Matching',
      'Closed-Loop Evaluation',
      'Emergency Braking',
      'AlpaSim',
    ],
  },

  {
    slug: 'rsj-2026-latent-world-model-vla',
    category: 'research',
    date: '2026-09',
    venue: 'RSJ 2026',
    title: 'Adapting VLAs to Environment Changes with a Latent World Model',
    description:
      '潜在世界モデルを用いたVLAの環境変化への適応 — a verifier scores Best-of-N candidates from a frozen VLA, and its choice becomes the GRPO reward that adapts a noise-space steering policy at test time.',
    longDescription: `
### Overview
*潜在世界モデルを用いたVLAの環境変化への適応*
(Adapting Vision-Language-Action Models to Environment Changes Using a Latent World Model)

Presented as talk **2A1-03** on 3 September 2026 at the 44th Annual Conference of the Robotics Society of Japan (第44回日本ロボット学会学術講演会, RSJ 2026), Kanazawa University Kakuma Campus.

Co-authors: Satoshi Yamamori, Jun Morimoto (Graduate School of Informatics, Kyoto University).

### Motivation
VLA policies lose a large amount of performance when the environment changes — on real hardware, a lighting change or a camera that has drifted a few centimetres is enough. Two families of methods try to fix this at inference time:

- **Test-Time Computing (TTC)** — spend more compute, generate $N$ action candidates and let a verifier pick the best one (RoboMonkey, RoVer). The evaluation is thrown away after the pick; it never improves the policy.
- **Test-Time Adaptation (TTA)** — update weights online from interaction (DSRL, EVOLVE-VLA). The hard part is obtaining a learning signal from the environment at all.

This work closes the loop between the two: **the verifier's selection is itself the reward** used to update a steering policy at test time, while the VLA stays frozen.

### Method
At inference, per step:

1. A **DSRL-style steering policy** outputs a noise action $\\epsilon \\sim \\mathcal{N}(\\mu_\\theta, \\sigma^2)$, added to the base noise $\\epsilon_0 \\sim \\mathcal{N}(0, 1)$.
2. The VLA's **action expert** takes that noise and generates $N$ action candidates $\\{A_i\\}_{i=1}^{N}$.
3. A **verifier** scores the candidates; the best one is executed.
4. The selection is turned into a **GRPO update** of the steering policy — top-1 advantage (+1 for the argmax, $-1/(N-1)$ otherwise), with $\\mu$ clipped so the shift cannot run away, and updates taken **only from successful episodes**.

Everything except the steering policy — vision encoder, action expert, verifier, world model — is frozen, so the VLA itself is never touched.

Two verifiers are compared:

- $V_{act}$ — takes the observation latent tokens $z_t$ and a candidate action $a_{t:t+H}$ and outputs a score.
- $V_{latent}$ — a **latent world model** first predicts the latent-token residual that executing the candidate would produce (conditioned on 3 past latent steps, proprioception, and the candidate action); the verifier then scores the *predicted* latent $\\hat{z}_{t+H}$.

Both verifiers are trained with a Bradley–Terry ranking loss over 8 candidates sampled from the same state, ranked by their RMSE against the expert action.

### Experimental setup
- **Benchmarks** — LIBERO (50 rollouts per task from varied initial placements) and LIBERO-plus (each task perturbed 7 ways).
- **Data** — 10,000 rollout episodes collected in LIBERO with a pretrained $\\pi_{0.5}$, roughly half successes and half failures.
- **Policy** — SmolVLA, behaviour-cloned on the successful trajectories only; checkpoints from 4k to 20k steps give a spread of policy strengths.
- **Adaptation budget** — the steering policy is zero-initialised per task and updated from just **10 Best-of-8 episodes** before evaluation.

### Results

![Best-of-N sweeps and GRPO adaptation on LIBERO-Object / LIBERO-Long](/images/rsj2026/sweeps.png)

- **Gains concentrate where the base policy is weak.** For a weak policy (5k steps), Best-of-8 alone is worth +8 to +22 pt, and GRPO adds up to **+19 pt** on top. Running **GRPO + Best-of-1** afterwards still keeps +4–6 pt, i.e. the adaptation survives without any extra test-time compute.
- **Sample-efficient.** 10 adaptation episodes are already worth +9 pt — fewer than DSRL needs.

![Verifier ablation — the world model must use the VLA's own feature space](/images/rsj2026/verifier-ablation.png)

- **Out of distribution, $V_{latent}$ is the most robust**, and the latent world model has to be built on the *policy's* feature space: with the SmolVLA encoder it reaches 71% on LIBERO-Long against 45% for a DINOv2 encoder. A probing analysis suggests why — SmolVLA features are not more visually OOD-robust than DINOv2 (94% vs 62% on nearest-neighbour task retrieval, so that hypothesis is rejected), but they carry markedly more state and action information.

![LIBERO-plus success rate by perturbation category](/images/rsj2026/plus-categories.png)

- Camera viewpoint and sensor noise are where the base policy suffers most, and where Best-of-8 with $V_{latent}$ roughly doubles the success rate (6% → 13%, 10% → 15%).

![Reward hacking under an unguarded latent reward, and its removal](/images/rsj2026/mechanism.png)

- **Limitations.** Above roughly 90% base success rate the method is slightly harmful. And the raw $V_{latent}$ reward is exploitable — without guards the learned shift $\\|\\mu\\|$ runs away and success collapses; filtering updates to successful episodes removes the runaway.

### Qualitative results
LIBERO-Long task 8 — *put both moka pots on the stove*. Baseline (SmolVLA 5k steps) on the left, ours (GRPO 10 episodes, Best-of-8) on the right.

<video src="/images/rsj2026/long-t8-baseline.mp4" controls loop muted playsinline width="480"></video>
<video src="/images/rsj2026/long-t8-ours.mp4" controls loop muted playsinline width="480"></video>

LIBERO-Long task 9 — *put the yellow and white mug in the microwave and close it*.

<video src="/images/rsj2026/long-t9-baseline.mp4" controls loop muted playsinline width="480"></video>
<video src="/images/rsj2026/long-t9-ours.mp4" controls loop muted playsinline width="480"></video>

### Outlook
Two threads remain open: understanding *why* the VLA's own feature space is what makes the latent world model work, and finding a formulation that does not lose ground on already-strong policies.

### Related
The noise-space policy comes out of the Diffusion/Flow policy RL work done for the [AIRoA VLA Competition](/projects/airoa-vla-competition).
`,
    imageUrl: '/images/rsj2026/overview.png',
    tags: [
      'VLA',
      'Test-Time Adaptation',
      'World Model',
      'GRPO',
      'Reinforcement Learning',
      'LIBERO',
    ],
  },

  {
    slug: 's2a2',
    category: 'research',
    date: '2026-07',
    venue: 'CoRL 2026',
    title: 'S2A2: Audio-Visual Imitation Learning for Manipulation Tasks Using Acoustic Spatial Information',
    description:
      'A multimodal imitation learning framework that fuses acoustic spatial maps and spotformed spectrograms with vision, plus a new suite of acoustic-aware manipulation tasks.',
    // NOTE: /projects/s2a2 is rendered by components/S2A2Page.tsx (a dedicated
    // paper-style page), not by the generic Markdown detail page. This
    // longDescription is what the build-time SEO prerender indexes.
    longDescription: `
### Abstract
Acoustic information provides rich cues about object location, material properties, and changes caused by contact or motion. This work introduces a new set of **acoustic-aware manipulation tasks** for imitation learning, in which a robot must use auditory cues to determine what to manipulate and where to put it. These tasks require sound source localization and identification for active exploration in robotic manipulation.

We propose **Spatial-Spectral Audio Action (S2A2)**, a multimodal imitation learning framework that integrates visual features with acoustic *spatial* information (an acoustic spatial map computed with MUSIC over multiple microphone arrays) and acoustic *signal* information (a spectrogram extracted by Spotforming). S2A2 is implemented on top of four policies — ACT, Diffusion Policy, VQ-BeT, and $\\pi_0$. Simulation experiments show that the full framework is the most effective for tasks that require both position and timbre, and real-robot experiments confirm that both the tasks and the framework transfer to real-world manipulation.

### Tasks
- **Localization** — two visually identical objects; only one emits sound. Spatial information alone determines the target.
- **Identification** — one object emitting one of two sounds; the timbre determines the destination box.
- **Localization & Identification (L&I)** — both cues are required at once.
- **Exploratory** — neither object sounds at rest; the robot must shake each one to find the one that rattles.

### Results
On the L&I task the full S2A2 model is the only configuration that performs well across policies (e.g. 89.7% with Diffusion Policy vs. 9.3% for a vision-only baseline), while ablations that drop a pipeline collapse on the task requiring that modality. On the real robot, S2A2 reaches 72% on L&I (baseline 5%) and 50% on the exploratory task (baseline 12%).

### Status
**Accepted to CoRL 2026** (Conference on Robot Learning) on 5 September 2026.

### Links
- Paper / arXiv: [arXiv:2607.26047](https://arxiv.org/abs/2607.26047)
- Code: [github.com/Azuma413/S2A2](https://github.com/Azuma413/S2A2)
`,
    imageUrl: '/images/s2a2/overview.jpg',
    tags: [
      'Imitation Learning',
      'Robot Audition',
      'Multimodal',
      'Manipulation',
      'Sound Source Localization',
      'Diffusion Policy',
    ],
  },

  {
    slug: 'jsai-2026-acoustic-imitation',
    category: 'research',
    date: '2026-06',
    venue: 'JSAI 2026',
    title: 'Multimodal Imitation Learning Using Acoustic Spatial Information',
    description:
      '音空間情報を用いたマニピュレータのためのマルチモーダル模倣学習 — sound source localization and separation over microphone arrays, fused with vision for manipulation policies.',
    longDescription: `
### Overview
*音空間情報を用いたマニピュレータのためのマルチモーダル模倣学習*
(Multimodal Imitation Learning for Robotic Manipulators Using Acoustic Spatial Information)

Imitation learning has made complex manipulation learnable mostly from visual observations, but non-visual cues — contact sounds, and the ambient sound produced while an object is being manipulated — remain underused. This work proposes a multimodal imitation learning method for robotic manipulators that exploits **acoustic spatial information**.

### Approach
- Apply sound source localization and sound source separation to the signals captured by several microphone arrays.
- Extract an acoustic representation that reflects the *spatial distribution* of the sound sources.
- Fuse it with visual observations so that the manipulator learns from sound and vision together.

Experiments show the method improves both learning efficiency and success rate on manipulation tasks where the acoustic environment is a necessary cue.

### Related
This is the domestic-conference presentation of the line of work developed in [S2A2](/projects/s2a2) and started in [RSJ 2025](/projects/audio-imitation-learning).

Co-authors: Ryosuke Kojima (Kyoto University, RIKEN), Benjamin Yen (RIKEN, Institute of Science Tokyo).
`,
    imageUrl: '/images/s2a2/simulation-setup.png',
    tags: ['Imitation Learning', 'Robot Audition', 'Multimodal', 'Manipulation', 'JSAI'],
  },

  {
    slug: 'matsuo-institute-vla',
    category: 'project',
    date: '2025-12',
    venue: 'Matsuo Lab',
    title: 'Matsuo Institute: VLA for Autonomous Driving',
    description: 'Engaged in closed-loop autonomous driving verification and model refinement in CARLA, building upon Simlingo and OpenEMMA.',
    longDescription: `
### Overview
At Matsuo Institute, I am working on the development of a Vision-Language-Action (VLA) model for autonomous driving. This project builds upon existing research such as Simlingo and OpenEMMA.

### Key Activities
- Conducted closed-loop autonomous driving verification using CARLA, an Unreal Engine-based simulator.
- Focused on identifying failure cases and continuously improving the model's capabilities to navigate complex driving scenarios.
`,
    imageUrl: '/images/openema.png',
    tags: ['VLA', 'Autonomous Driving', 'CARLA', 'Simlingo', 'Generative AI'],
  },

  {
    slug: 'differentiable-bone-metabolism',
    category: 'research',
    date: '2026-02',
    venue: 'Graduation Thesis',
    title: 'In-Silico Bone Biopsy: Fusing Machine Learning with a Differentiable Bone Metabolism Simulator',
    description:
      'A gray-box system that estimates a patient\'s internal bone state — trabecular microstructure, signalling molecule and cell distributions, stress state — from non-invasive clinical data, by inverting a differentiable bone remodelling simulator. Patent filed.',
    longDescription: `
### Overview
Fragility fractures caused by osteoporosis are a major obstacle to healthy life expectancy in an ageing society. Bone strength is governed not only by bone *density* but also by bone *quality* — the structural and material properties of trabecular bone. The clinical standard, DXA, is non-invasive but only yields a 2D density measure; obtaining detailed bone-quality indices or the underlying metabolic dynamics requires an invasive bone biopsy. Diagnosis therefore faces a hard trade-off between non-invasiveness and information content.

My graduation thesis (Kyoto University, Faculty of Engineering, February 2026; supervised by Prof. Taiji Adachi) proposes **In-Silico Bone Biopsy (ISBB)**: a computational system that estimates and visualizes a patient's internal bone state from non-invasively obtainable clinical data.

> **A patent application has been filed on this work.**

![In-Silico Bone Biopsy — system concept](/images/isbb/isbb-concept.png)

### Approach: a modular gray-box system
Black-box machine learning adapts well to individual data but is hard to interpret; white-box mathematical models are physiologically consistent but hard to personalize. ISBB loosely couples the two:

1. **Machine learning module.** A model predicts bone mineral density (BMD) from serum biomarkers, anthropometrics, and demographics, trained on two cycles (1999–2002) of the NHANES cohort (8,722 subjects). Among the candidates, a **heteroscedastic regression model** — which predicts the mean *and* the variance — generalized best, so the boundary conditions carry a quantified uncertainty rather than a single point estimate. Predicted BMD and bone turnover markers (uNTx, BAP) are mapped to BV/TV and to patient-specific formation/resorption rates.

2. **Differentiable simulator: D-Bone.** A bone remodelling simulator built on **JAX**. Stress analysis (FEM, EBE-PCG) → mechanical-to-biochemical transduction (convolution) → signalling molecule transport (reaction–diffusion) → osteoclast/osteoblast dynamics (advection–reaction–diffusion) → bone surface motion (phase field). Writing every stage as a continuous field makes the whole loop end-to-end differentiable.

![D-Bone — the differentiable bone metabolism loop](/images/isbb/d-bone-overview.png)

### Forward analysis
D-Bone stably reproduces mechanical adaptation from a single trabecula up to the tissue scale, and reproduces the progression of a range of bone pathologies under modulated mechanical and biochemical factors.

![Mechanical adaptation of a single trabecula](/images/isbb/d-bone-remodeling.png)

### Inverse analysis
Because the simulator is differentiable, gradients can be used to search the high-dimensional parameter space of the remodelling model. Twin experiments show that gradient-based optimization (AdamW) attains higher accuracy and stability than the conventional gradient-free baseline (Nelder–Mead), in both normal and abnormal regimes.

![Twin experiment: AdamW vs. Nelder-Mead](/images/isbb/twin-experiment.png)

![Gradient-based inverse analysis in progress](/images/isbb/inverse-optimization.gif)

A case study on real clinical data then recovers the internal bone state — static trabecular geometry together with the dynamic metabolic state (mechanical stimulus ratio, sclerostin / RANKL / MDGF concentrations, osteoblast and osteoclast densities) — and tracks its change over time.

![Estimated internal bone state for two subjects](/images/isbb/trabecular-inverse.jpg)

### Contribution
ISBB establishes a basis for inferring, from non-invasive clinical data alone, the detailed internal bone information that previously required an invasive biopsy — and for observing how it evolves. This should deepen our understanding of osteoporosis and support treatment planning tailored to each patient's metabolic state.

### Thesis
[Download the thesis (PDF, Japanese)](/thesis-isbb-hiratsuka.pdf) — 機械学習と微分可能シミュレータの融合による In-Silico Bone Biopsy の実現
`,
    imageUrl: '/images/isbb/isbb-concept.png',
    tags: [
      'Differentiable Simulation',
      'JAX',
      'Biomechanics',
      'Inverse Analysis',
      'Machine Learning',
      'Patent',
    ],
  },

  {
    slug: 'audio-imitation-learning',
    category: 'research',
    date: '2025-09',
    venue: 'RSJ 2025',
    title: 'Audio-informed Imitation Learning',
    description: 'A novel method to integrate audio signals for manipulation tasks unsolvable with visual information alone.',
    longDescription: `
### Overview
This research proposed a new task called "Acoustic-Informed Pick-and-Place," where sound is essential to distinguish between objects that look identical.

### Key Achievements
- Developed a framework that represents sound information from a microphone array as a 2D "acoustic map."
- This map is combined with visual information and fed into an imitation learning model.
- Experiments in both simulation and the real world showed this method significantly improves success rates on tasks that depend on sound.
- Currently extending this research to see how incorporating audio spectrograms impacts performance.

### YouTube Demo
<iframe width="890" height="509" src="https://www.youtube.com/embed/dJeQImQlrfs" title="音環境認識ピックアンドプレース" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>

`,
    imageUrl: '/images/rsj2025.png',
    tags: ['Imitation Learning', 'Robotics', 'Multimodal', 'Acoustics', 'Computer Vision'],
  },

  {
    slug: 'video-world-models',
    category: 'project',
    date: '2024-09',
    venue: 'Matsuo Lab · Internship',
    title: 'Video Generation World Models',
    description: 'Developed and optimized Transformer-Diffusion models for autonomous driving simulators at Matsuo Institute.',
    longDescription: `
### Internship Project at Matsuo Institute
During my internship, I helped develop video generation world models (combining a Transformer-Based autoregressive model and a Diffusion model) for autonomous driving.

### Key Contributions
- **Solved "Color Shift":** Identified and fixed unnatural colors in-camera generation by implementing 'v-prediction,' which stabilizes training and prevents color drift.
- **Prevented VQ Collapse:** Implemented the "rotation trick" as an alternative to STE, which redefines gradient flow during quantization to ensure more balanced codebook use and richer representations.
- **Awarded "Best Poster"** at an internal research presentation for this work.
- Currently involved in a new project to develop a VLA for autonomous driving based on the Simlingo architecture.

### Award
最優秀賞 (Best Poster Award) — 松尾・岩澤研究室主催 ポスターDay, The University of Tokyo, 25 September 2024, for 「自動運転のための世界モデル構築」 (Building World Models for Autonomous Driving).

![Best Poster Award certificate](/images/best-poster-award.jpg)
`,
    imageUrl: '/images/gaia_diffusion.png',
    tags: ['Diffusion Models', 'Transformers', 'World Models', 'Autonomous Driving', 'Generative AI'],
  },

  {
    slug: 'sound-source-tracking',
    category: 'research',
    date: '2024-07',
    venue: 'JSAI SIG-Challenge 2024',
    title: 'Sound Source Tracking with World Models',
    description: 'Developed a robot with a microphone array that uses a DreamerV3 world model to track sound sources in vision-denied scenarios.',
    longDescription: `
### Overview
This research focused on situations where vision fails, such as finding objects in the dark. I developed a robot with a microphone array to track a sound source.

### Key Achievements
- Implemented the DreamerV3 world model-based RL method.
- The agent learned the temporal and spatial dynamics of the sound's direction, allowing it to build an internal model of the acoustic environment.
- This internal model enabled the agent to learn efficient, long-term exploration strategies.

### YouTube Demo
<iframe width="556" height="1355" src="https://www.youtube.com/embed/M2v6pbK3IeE" title="音源追跡" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>

Paper: [https://www.jstage.jst.go.jp/article/jsaisigtwo/2024/Challenge-066/2024_07/_article/-char/ja/](https://www.jstage.jst.go.jp/article/jsaisigtwo/2024/Challenge-066/2024_07/_article/-char/ja/)
`,
    imageUrl: '/images/sigai2024.png',
    tags: ['Robotics', 'RL', 'World Models', 'DreamerV3', 'Acoustics'],
  },

  {
    slug: 'sim2real-drq-v2',
    category: 'project',
    date: '2024-11',
    venue: 'KaiRA Journal vol.8',
    title: 'Sim2Real RL for Line-Following Robot',
    description: 'Trained a vision-based RL policy (DrQ-v2) in simulation and achieved zero-shot transfer to a real Raspberry Pi-based robot.',
    longDescription: `
### Overview
This project tackled the Sim2Real challenge for a line-following robot. The goal was to train a policy in simulation using the DrQ-v2 algorithm and transfer it, zero-shot, to a real-world robot.

### Key Innovations
- **Diverse Simulation:** Wrote a program using a Breadth-First Search (BFS) algorithm to automatically generate thousands of complex and diverse courses, boosting model robustness.
- **Model Efficiency:** Modified the DrQ-v2 architecture to accept both image and low-dimensional inputs (orientation, velocity), drastically reducing model size for efficient execution on a Raspberry Pi 5.

### YouTube Demo
<iframe width="890" height="509" src="https://www.youtube.com/embed/tTh6BYUjfMs" title="DrQ-v2でライントレース（実機）" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>

Also featured in KaiRA Journal vol.8: [https://kyoto-kaira.github.io/works/collection_of_journals.html](https://kyoto-kaira.github.io/works/collection_of_journals.html)
`,
    imageUrl: '/images/sim2real-line-follower.png',
    tags: ['Reinforcement Learning', 'Sim2Real', 'DrQ-v2', 'Robotics', 'Raspberry Pi'],
  },

  {
    slug: 'kyoto-univ-nf-act',
    category: 'project',
    date: '2025-11',
    venue: 'Kyoto Univ NF',
    title: 'Kyoto University NF: Imitation Learning Demo with a Self-Built ALOHA',
    description:
      'Built an ALOHA-compatible bimanual manipulator on a student budget, collected demonstrations by teleoperating it from a Meta Quest 3, trained an ACT policy, and ran it live at the Kyoto University November Festival.',
    longDescription: `
### Overview
An ALOHA costs millions of yen, which is not a student budget. So we built **ILOHA** — an ALOHA-compatible bimanual manipulator — designed the data-collection pipeline around a Meta Quest 3, trained an [ACT](https://tonyzhaozh.github.io/aloha/) policy on what we recorded, and demonstrated it live at the Kyoto University November Festival (NF).

### The robot: a hybrid actuator layout
The cost of an ALOHA is dominated by its actuators, but not every joint needs the same one:

- **Wrist / distal joints — Dynamixel.** These sit inside the camera's field of view, and how they look genuinely matters to a vision-based policy, so we kept the standard part here.
- **Base / proximal joints — QDD motors (Robstride).** These are barely visible in the observations, so a much cheaper actuator does the job.

The result stays faithful to the reference design where the policy can see it, and saves money where it cannot.

### Data collection: teleoperation from a Quest 3
Rather than build a leader arm, we teleoperate from a Meta Quest 3:

- Controller pose → **inverse kinematics** → target joint angles, sent to the robot through a PC.
- A RealSense camera records images synchronized with the robot state, in the format the **LeRobot** library expects — so recorded data flows into training with no conversion step.

Getting this stable took more work than the IK itself:

- **Gimbal lock** near singular poses was handled with a singularity-avoidance step on the Quest side.
- **Runaway motion** was prevented on the PC side with angle unwrapping, per-step relative motion limits, and exponential smoothing of the commands.
- **Packet loss** turned out to be the real enemy. Swapping the mobile router for a Wi-Fi 6 router fixed the dropouts that were corrupting control signals — a recurring theme in this kind of work: the network, not the algorithm.

### Result
The trained ACT policy reliably picked up a snack and placed it in a box, and ran autonomously in front of a public audience for the length of the festival.

### Technical Details
- **Qiita Article:** [Read the detailed technical write-up on Qiita](https://qiita.com/hirekatsu0523/items/0b850d63bb9c7182e2fb)

### YouTube Demo
<iframe width="890" height="509" src="https://www.youtube.com/embed/rdS3Xbs53qA" title="Kyoto Univ NF ILOHA Demo" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
`,
    imageUrl: '/images/nf.png',
    tags: ['Robotics', 'Imitation Learning', 'ACT', 'Teleoperation', 'Meta Quest 3', 'LeRobot', 'ILOHA'],
  },

  {
    slug: 'nhk-robocon-2024',
    category: 'project',
    date: '2024-04',
    venue: 'NHK Robocon',
    title: 'NHK Robocon 2024 Software Lead',
    description: 'Led the software team to build an autonomous mobile robot, developing a modular task architecture with Behavior Trees and ROS, and a 3D perception system.',
    longDescription: `
### Role & Responsibilities
As the Software Lead for Kyoto University's NHK Robocon 2024 team, I spearheaded the development of an autonomous mobile robot capable of operating in uncertain environments.

### Key Technologies
- **3D Perception & Pose Estimation:** Developed a system combining a YOLO model with a depth camera to compute the precise 3D global coordinates of objects.
- **Modular Task Execution:** Implemented a scalable architecture using Behavior Trees (instead of hard-coded logic) combined with async communication in ROS for modular task development and debugging.

### YouTube Demo
<iframe width="890" height="509" src="https://www.youtube.com/embed/1SvK_JmMgQU" title="NHK学生ロボコン2024" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
`,
    imageUrl: '/images/nhk2024_ros.png',
    tags: ['Robotics', 'ROS', 'Behavior Trees', 'Computer Vision', 'YOLO'],
  },

  {
    slug: 'catch-robo-2025',
    category: 'project',
    date: '2025-09',
    venue: 'Catch Robo',
    title: 'Catch Robo 2025: MR Teleoperation System',
    description: 'Developed a low-cost, intuitive teleoperation system for a 6-axis arm using a Meta Quest 3 and inverse kinematics.',
    longDescription: `
### Overview
For the 2025 Catch Robo contest, my friends and I developed a custom 6-axis manipulator focused on human-robot collaboration. I designed its control system.

### Key Innovation
- Built an intuitive and immersive teleoperation system on a budget using the Meta Quest 3.
- Leveraged Mixed Reality to render a virtual master arm, which the operator manipulated with Quest controllers.
- The system captured the controller's pose in real-time, solved the inverse kinematics, and sent joint commands to the physical robot, creating a seamless, low-latency user experience.

### YouTube Demo
3:06:53 mark:
<iframe width="812" height="461" src="https://www.youtube.com/embed/UVwL7Nwp02o" title="第15回キャチロボバトルコンテスト・ライブ配信" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
`,
    imageUrl: '/images/aloha_arm.jpg',
    tags: ['Robotics', 'Teleoperation', 'Mixed Reality', 'Meta Quest', 'Inverse Kinematics'],
  },

  {
    slug: 'ai-debate-stream',
    category: 'project',
    // NOTE: was '2023', but the write-up uses gemini-2.0-flash-thinking-exp
    // (released Dec 2024), so the entry has been moved to 2025. Adjust if wrong.
    date: '2025-02',
    venue: 'Personal Project',
    title: 'AI Vtuber: A Multi-Agent LLM Debate Streaming System',
    description:
      'A live YouTube streaming system in which several LLM agents search the web in real time and debate a topic against each other, embodied as Unity avatars and steered by viewer comments.',
    longDescription: `
### Overview
A single LLM answering a question sounds authoritative whether or not it is right — hallucinations are hard to notice precisely because nothing contradicts them. This project takes the opposite approach: instead of one assistant handing down an answer, several agents are given **opposing positions and made to argue**, live, while the audience watches and joins in. The friction between them is the point; it gives a viewer a handle for scrutinizing the claims themselves.

The result is an AI Vtuber debate stream on YouTube: agents collect information from the live web, argue in character, and respond to viewer comments in real time.

### Backend
- **LLM** — Gemini API on Vertex AI, using \`gemini-2.0-flash-thinking-exp\` where extra reasoning helps.
- **Agent orchestration** — [LangGraph](https://langchain-ai.github.io/langgraph/), so the debate flow (research → statement → rebuttal → summary) is an explicit graph rather than one long prompt.
- **Live information gathering** — \`browser-use\` drives a real Chrome instance, so an agent can go look something up mid-debate instead of relying on its training data.
- **Memory** — past utterances are embedded into ChromaDB and retrieved (RAG) so agents stay consistent with what they already argued.
- **Infrastructure** — the GPU-bound parts run on GCE; the UI runs locally. Splitting it this way keeps the interface responsive and the cloud bill bounded.

### Frontend & streaming
- **Unity** drives the avatars — expression and gesture animations are triggered from the agent output, so the debate reads as embodied rather than as a wall of subtitles.
- **AivisSpeech** for speech synthesis, with lip-sync driven by the audio.
- **WebSocket** carries comments and utterances; **WebRTC** shares the agent's browser screen so viewers can see what it is reading.
- **OBS Studio** composites everything and pushes it to a YouTube live stream — which conveniently makes the audience size somebody else's scaling problem.

### Things I liked building
- **Comment clustering.** Viewer comments are sentence-embedded and projected to 2D with UMAP, so the chat becomes a visible map of opinion instead of a scrolling wall. Euclidean distance in that space can even be used to judge which side of the debate the audience drifted toward.
- **Tunable personalities.** Each agent's system prompt is a parameter, so the same machinery can be dialled from a rigorous logical debate to pure entertainment.

### Write-up
[マルチエージェントによるディベート配信システムを作った話 (Zenn)](https://zenn.dev/hirekatsu0523/articles/8b0583ba9a01f6)

### YouTube Demo
<iframe width="890" height="509" src="https://www.youtube.com/embed/zS5Wg6DVSHs" title="AI Vtuber ディベート" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
`,
    imageUrl: '/images/ai-debate-unity.png',
    tags: ['LLM', 'Multi-Agent', 'LangGraph', 'RAG', 'Unity', 'Embodied AI', 'Live Streaming'],
  },

  {
    slug: 'meti-nep-clothing',
    category: 'project',
    date: '2025',
    venue: 'METI NEP',
    title: 'METI NEP: Automation of Clothing Measurement',
    description: 'Selected for the METI NEP grant to develop and commercialize a system for automating clothing measurement using imitation learning.',
    longDescription: `
### Overview
A friend and I were selected for the METI NEP grant program for our project, "Automation of Clothing Measurement Using Imitation Learning."

### Key Goals
- We aim to commercialize the technology.
- We are developing a prototype that uses a pseudo ALOHA arm to handle garments while a vision system takes measurements automatically.

### YouTube Demo
<iframe width="890" height="509" src="https://www.youtube.com/embed/rp29SOOsv8U" title="SO-101 Genesis" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
`,
    imageUrl: '/images/meti-nep.png',
    tags: ['Imitation Learning', 'Robotics', 'ALOHA', 'Computer Vision', 'Entrepreneurship'],
  },

  {
    slug: 'sony-ssup-momentum',
    category: 'project',
    date: '2025-03',
    venue: 'Sony SSUP',
    title: 'Sony SSUP: Real-time Momentum Visualization',
    description: 'Developed a system for Sony SSUP that visualizes human momentum in real-time using IMUs, a lightweight CNN, and a biomechanical model.',
    longDescription: `
### Overview
For Sony's SSUP program, I developed a system that visualizes human momentum in real-time, with potential applications in sports science and rehabilitation.

### Key Technologies
- Uses a Sony Spresense board with multiple IMU sensors.
- Time-series data from the IMUs are fed into a lightweight CNN to classify motion (e.g., "walking").
- This classification, combined with a biomechanical model, is used to calculate and visualize the user's momentum.

### YouTube Demo
<iframe width="860" height="484" src="https://www.youtube.com/embed/lkN7b5Yi3QY" title="Spresense運動量推定" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
`,
    imageUrl: '/images/sony_ssup.png',
    tags: ['Wearable', 'IMU', 'CNN', 'Real-time', 'Biomechanics', 'Sony Spresense'],
  },

  {
    slug: 'airoa-vla-competition',
    category: 'project',
    date: '2025-09',
    venue: 'AIRoA Competition',
    title: 'AIRoA VLA Competition (Diffusion/Flow Policies)',
    description: 'Implemented and evaluated advanced methods like ReinFlow and DSRL to stably train VLA policies based on Diffusion and Flow Matching.',
    longDescription: `
  ### Overview
  In the AIRoA VLA Competition, I focused on training VLA models that use Diffusion or Flow Matching as their policy, which often suffer from policy collapse.

  ### Key Achievements
  - Implemented and evaluated advanced methods like ReinFlow, which adapts DPPO for Flow Matching models by framing the denoising process as an MDP.
  - Worked on reproducing DSRL, a method that applies an RL framework to generative models by treating noise inputs as actions.
  - Gained a deep theoretical and practical understanding of how to stably train these cutting-edge models.
  `,
    imageUrl: '/images/airoa-vla.gif',
    tags: ['VLA', 'Diffusion Models', 'Flow Matching', 'Reinforcement Learning', 'ReinFlow', 'DSRL'],
  },

  {
    slug: 'kakusei-project-r8',
    category: 'project',
    date: '2026',
    venue: 'AIST 覚醒プロジェクト',
    title: 'Selected for the AIST "Kakusei" Project (FY2026)',
    description:
      'Selected for 覚醒プロジェクト, AIST\'s programme backing original deep-tech R&D by young researchers with funding, access to ABCI 3.0, and mentoring.',
    longDescription: `
### Overview
I was selected for the **令和8年度 覚醒プロジェクト** (FY2026 "Kakusei" Project), run by the National Institute of Advanced Industrial Science and Technology (AIST) with Kadokawa ASCII Research Laboratories as the secretariat.

The programme backs young researchers pursuing original, unconventional deep-tech R&D that tackles societal problems, across four fields: AI, life engineering, materials & chemistry, and quantum.

### What the programme provides
- **Funding** — up to ¥3M (salary + research expenses).
- **Facilities** — access to AIST's leading-edge research infrastructure, including the ABCI 3.0 supercomputer and the MPI platform.
- **People** — a dedicated project manager, plus a network of fellow awardees and experienced mentors.

![令和8年度 覚醒プロジェクト](/images/kakusei-project.jpg)

Programme page: [kakusei.aist.go.jp/r8](https://kakusei.aist.go.jp/r8/)
`,
    imageUrl: '/images/kakusei-project.jpg',
    tags: ['Deep Tech', 'AIST', 'Research Grant', 'ABCI', 'Physical AI'],
  },

  {
    slug: 'sushi-tech-tokyo-2026',
    category: 'project',
    date: '2026-04',
    venue: 'SusHi Tech Tokyo',
    title: 'SusHi Tech Tokyo 2026: Cloth-Folding VLA on a Self-Built Bimanual Robot',
    description:
      'Exhibited a handkerchief-folding demo at SusHi Tech Tokyo 2026 with KUPAC, running a fine-tuned X-VLA policy on ILOHA, our self-built bimanual robot.',
    longDescription: `
### Overview
With [KUPAC](https://www.kupac.org/ja/), the student-led Physical AI community at Kyoto University, we exhibited a **cloth-folding demonstration** at SusHi Tech Tokyo 2026, running a Vision-Language-Action policy on **ILOHA** — the open-source bimanual manipulator we build ourselves.

### Summary Movie
<iframe width="890" height="509" src="https://www.youtube.com/embed/mP7oChvzbms" title="SusHi Tech Tokyo 2026 サマリームービー" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>

### What we did
- Collected roughly **300 teleoperated episodes** of handkerchief folding.
- Compared candidate VLA models and settled on **X-VLA**, fine-tuned on a dataset in which high- and low-quality demonstrations carry an explicit quality label.
- On site, the lighting, background, and camera angles differed enough from our lab that the policy degraded. We collected **50 extra episodes at the venue** and re-fine-tuned for 3.5 hours, taking the success rate from roughly 60% to over 90%.

### The Robot in Action
<iframe width="890" height="509" src="https://www.youtube.com/embed/pBRmm-Ko0Rc" title="SusHi Tech Tokyo 2026 実機デモ" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>

### Lesson learned
The bottleneck was not the model. Cable reliability and USB bandwidth were what actually limited the demo — a reminder that in Physical AI the hardware plumbing decides how much of your policy the audience ever gets to see.

### Write-up
[【SusHi Tech Tokyo 2026】自作双腕ロボット×VLAで布畳みロボを展示した話 (Qiita)](https://qiita.com/hirekatsu0523/items/781b6a368d735f5a6bbe)
`,
    imageUrl: '/images/noimage.png',
    tags: ['VLA', 'Imitation Learning', 'Robotics', 'ILOHA', 'Exhibition', 'KUPAC'],
  },
];

export const researchEntries = projectsData.filter((p) => p.category === 'research');
export const projectEntries = projectsData.filter((p) => p.category === 'project');
