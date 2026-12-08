# Passmark

A study plan for one exam that tells you the truth about it.

You already bought the question bank. Passmark is the layer that decides what you do today: it takes
your exam date, the blueprint weights, and every practice question you have logged, and turns them into
a daily set of blocks that re-plans itself when you miss a day. Then it projects a score and shows you
how much to trust it.

Public repo: [github.com/arnavseth12/passmark](https://github.com/arnavseth12/passmark)

## What it does

- **Today** — two to four blocks, with question counts and minutes, sized to what is actually weak.
  Logging one takes a topic, two numbers and a source, and does not reshuffle the blocks underneath you.
- **Plan** — the run-up to the exam, projected forward from your current accuracy. Days you miss stretch
  the days that follow, up to 45% more questions a day, instead of piling up.
- **Topics** — weight, attempts, accuracy, and a shrunk mastery figure per topic. Sortable. Weights are
  editable, so an official blueprint is a starting point, not a cage.
- **Readiness** — one projected score with an honest band, the topics that would move it most, a
  four-week accuracy trend, and coverage per topic.
- **History** — every session, filterable and deletable.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # typecheck + production build
```

On first load you can pick an exam blueprint and start, or press **Load six weeks of demo practice** to
see the app with a real history behind it.

## How the model works

All of it is deterministic and inspectable in `src/lib`.

**Mastery.** Per topic, correct over attempts, shrunk toward 62% by eight pseudo-attempts:

```
mastery = (correct + 0.62 × 8) / (attempts + 8)
```

One lucky 20-question set cannot read as mastery, and a topic with no data sits at the prior rather than
at zero.

**Need.** What the plan allocates by. Weight share × (1 − mastery) × a staleness multiplier that grows
once a topic has gone more than four days untouched.

**Projected score.** Mastery weighted by each topic's share of the exam. The band is 9 points below 75
logged questions, 5 below 250, and 3 after that — a statement about sample size, not a confidence
interval.

**Daily budget.** Your capacity, stretched by up to 45% when your logged volume falls behind the pace
you set, and again in the last ten days. A missed day is not redistributed as a debt; the following days
simply run at the higher budget until the pace is back.

**Rotation.** A topic practised yesterday is down-weighted, so the plan does not return to the same two
topics for a fortnight while the rest of the exam goes cold.

**Stability.** `planDay` deliberately ignores sessions dated on the day it is planning. The plan is built
from what you knew when you woke up, so logging a block never moves the blocks you are looking at.

**Validation.** Everything that reaches state goes through `sanitiseState` in `store.tsx` first: real
calendar dates, `correct ≤ questions`, non-negative weights and a target inside 0–100. A hand-edited
export or a half-written storage entry falls back to the first screen rather than reaching a view that
assumes an exam has topics.

**Exam phase.** `examPhase` and `runWindow` in `stats.ts` own the question of whether the exam is ahead,
today, or already gone, so the header, the run-up sheet, the sidebar and the plan cannot disagree about
it — including that a finished run does not count practice that happened after the exam.

Your target score is yours to set. Licensing boards publish a pass decision, not a percentage, so the app
never pretends otherwise.

## Stack

React 19, TypeScript, Vite, Tailwind v4. No backend: state lives in `localStorage` and can be exported
and imported as JSON. That is deliberate for a first version — it makes the whole thing testable without
an account, and the store in `src/lib/store.tsx` is the single seam where a real API would slot in.

```
src/
  lib/
    stats.ts       mastery, readiness, leverage, trend, exam phase
    scheduler.ts   daily plan, budget, forward projection
    exams.ts       blueprint presets
    demo.ts        deterministic six-week demo term
    store.tsx      persistence, validation and actions
  components/      screens and primitives
```

## Testing

Two Playwright scripts drive the real app. Start the dev server, then:

```bash
node scripts/verify.mjs   # 42 checks: onboarding, logging, persistence, every route, touch targets,
                          # malformed and impossible imports, exam day, a past exam date, and
                          # poisoned storage
node scripts/shoot.mjs    # screenshots into shots/ at 1280x900 and 390x844
```

`npm run verify` and `npm run shots` are aliases. Both need `npx playwright install chromium` once.

## Design

The interface follows the [unslop](https://github.com/heydamir/unslop) design skill by Damir Sokolovsky
([@heydamir](https://x.com/heydamir)), licensed CC BY 4.0. Direction: warm paper neutrals, one grading-pen
red used only for what matters, a serif for the one figure that counts, and a scanner bubble as the
signature detail — one bubble a day, filled in behind you.

## Roadmap

- Import a question-bank CSV export instead of typing counts
- Named plans for a second exam without losing the first
- A shared read-only plan link, for a study group or a tutor
- Accounts and sync, replacing the local store

## Licence

MIT.
