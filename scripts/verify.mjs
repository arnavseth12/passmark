import { chromium } from 'playwright'

const base = process.env.BASE ?? 'http://127.0.0.1:3000'
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const page = await ctx.newPage()

const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
// Confirmations are accepted: importing asks before it replaces state.
page.on('dialog', (d) => void d.accept())

let failed = 0
function check(name, ok, extra = '') {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`)
}

const nav = page.getByRole('navigation', { name: 'Main' })
const go = async (name) => {
  await nav.getByRole('button', { name, exact: true }).first().click()
  await page.waitForTimeout(250)
}
const subline = () => page.locator('header p').nth(1).textContent()

await page.goto(base, { waitUntil: 'networkidle' })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(400)

check('fresh start lands on onboarding', await page.getByRole('heading', { name: /which exam are you sitting/i }).isVisible())

await page.getByRole('radio', { name: /real estate licence/i }).click()
await page.getByRole('button', { name: 'Continue' }).click()
await page.waitForTimeout(250)
check('step 2 asks for the date', await page.getByRole('heading', { name: /when is it/i }).isVisible())

await page.getByRole('button', { name: 'Continue' }).click()
await page.waitForTimeout(250)
check('step 3 asks for capacity', await page.getByRole('heading', { name: /how much can you do/i }).isVisible())

await page.getByRole('button', { name: 'Build my plan' }).click()
await page.waitForTimeout(400)
check('plan is built and today renders', await page.getByRole('heading', { name: /^Today's blocks$/ }).isVisible())
check('chosen exam carried through', await page.getByText('Real estate licence').first().isVisible())

const sub1 = await subline()
check('sub-line summarises the day', /\d+ blocks?, \d+ questions/.test(sub1 ?? ''), sub1 ?? '')
const blockCount = Number((sub1 ?? '').match(/(\d+) blocks?/)?.[1] ?? 0)
check('a sane number of blocks is planned', blockCount >= 2 && blockCount <= 4, `${blockCount} blocks`)
const plannedQuestions = Number((sub1 ?? '').match(/(\d+) questions/)?.[1] ?? 0)
check('planned questions match the daily capacity', plannedQuestions > 20 && plannedQuestions < 120, `${plannedQuestions} q`)

// Log a first session through the real UI.
await page.getByRole('button', { name: 'Log a session', exact: true }).first().click()
await page.waitForTimeout(300)
check('log sheet opens', await page.getByRole('dialog').isVisible())

await page.getByLabel('Questions', { exact: true }).fill('24')
await page.getByLabel('Correct', { exact: true }).fill('18')
await page.waitForTimeout(150)
const firstPreview = await page.getByText(/what this changes/i).locator('..').textContent()
check('first session explains the prior', /first data/i.test(firstPreview ?? ''), (firstPreview ?? '').slice(0, 50))

await page.getByRole('button', { name: 'Log session', exact: true }).click()
await page.waitForTimeout(400)
check('sheet closes after logging', (await page.getByRole('dialog').count()) === 0)

const sub2 = await subline()
check('today header counts the logged questions', /24 logged/.test(sub2 ?? ''), sub2 ?? '')

// A second session on the same topic should show a real delta.
await page.getByRole('button', { name: 'Log a session', exact: true }).first().click()
await page.waitForTimeout(300)
await page.getByLabel('Questions', { exact: true }).fill('20')
await page.getByLabel('Correct', { exact: true }).fill('17')
await page.waitForTimeout(150)
const secondPreview = await page.getByText(/what this changes/i).locator('..').textContent()
check('second session shows a mastery change', /Mastery \d/.test(secondPreview ?? ''), (secondPreview ?? '').slice(0, 70))
await page.getByRole('button', { name: 'Cancel' }).click()
await page.waitForTimeout(200)

// Persistence across a reload.
await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(400)
const sub3 = await subline()
check('session survives a reload', /24 logged/.test(sub3 ?? ''), sub3 ?? '')

// History reflects it.
await go('History')
const rowsBefore = await page.locator('tbody tr').count()
check('history lists the new session', rowsBefore === 1, `${rowsBefore} rows`)
await page.locator('tbody tr').first().hover()
await page.locator('tbody tr').first().getByRole('button', { name: /delete session/i }).click()
await page.waitForTimeout(300)
check(
  'deleting the only session shows the empty state',
  await page.getByText(/no sessions match this filter/i).isVisible(),
)

// Weights are editable.
await go('Topics')
await page.getByRole('button', { name: /edit weights/i }).click()
await page.waitForTimeout(200)
await page.getByLabel(/weight for/i).first().fill('30')
await page.waitForTimeout(200)
check('weight edit updates the total', await page.getByText(/Total weight 1\d\d%/).isVisible())
await page.getByRole('button', { name: /done editing/i }).click()

// Settings: load the demo term.
await page.getByRole('button', { name: /^Settings$/ }).first().click()
await page.waitForTimeout(300)
check('settings opens', await page.getByRole('dialog').isVisible())

// A hand-edited or foreign file must be refused, not crash the screen.
const broken = JSON.stringify({ version: 1, onboarded: true, exam: { name: 'broken' }, sessions: [] })
await page.setInputFiles('input[type=file]', {
  name: 'broken.json',
  mimeType: 'application/json',
  buffer: Buffer.from(broken),
})
await page.waitForTimeout(400)
check('malformed import is refused', await page.getByText(/not a Passmark export/i).isVisible())
check('app still renders after a bad import', await page.locator('h1').first().isVisible())

// The right shape with an impossible date must be refused too, not crash the screen.
const badDate = JSON.stringify({
  version: 1,
  onboarded: true,
  sources: ['UWorld'],
  exam: {
    name: 'Impossible',
    blueprintId: 'custom',
    examDate: '2026-13-45',
    target: 70,
    dailyQuestions: 40,
    startDate: '2026-01-01',
    topics: [{ id: 't1', name: 'Only topic', weight: 100 }],
  },
  sessions: [],
})
await page.setInputFiles('input[type=file]', {
  name: 'bad-date.json',
  mimeType: 'application/json',
  buffer: Buffer.from(badDate),
})
await page.waitForTimeout(400)
check('an export with an impossible date is refused', await page.getByText(/not a Passmark export/i).isVisible())
check(
  'a refused import leaves the data alone',
  (await page.getByLabel('Name', { exact: true }).inputValue()) === 'Real estate licence',
)

await page.getByRole('button', { name: /load demo term/i }).click()
await page.waitForTimeout(700)
check('demo term loads', (await page.getByRole('dialog').count()) === 0)

// A real export round-trips through the same button.
const exported = await page.evaluate(() => localStorage.getItem('passmark.v1'))
await page.getByRole('button', { name: /^Settings$/ }).first().click()
await page.waitForTimeout(300)
await page.setInputFiles('input[type=file]', {
  name: 'export.json',
  mimeType: 'application/json',
  buffer: Buffer.from(exported ?? '{}'),
})
await page.waitForTimeout(500)
check('a real export imports', await page.getByText('Imported.').isVisible())
await page.getByRole('button', { name: 'Done' }).click()
await page.waitForTimeout(300)

await go('Readiness')
check('demo produces a projection', await page.getByText(/Projected score/i).first().isVisible())
check('demo produces a trend', await page.getByText(/rolling seven-day average/i).first().isVisible())
const projection = await page.locator('section').first().textContent()
check('projection has a verdict', /(ahead|on track|borderline|behind)/i.test(projection ?? ''), (projection ?? '').slice(0, 60))

// Every route renders.
for (const name of ['Today', 'Plan', 'Topics', 'Readiness', 'History']) {
  await go(name)
  const h1 = await page.locator('h1').first().textContent()
  check(`route ${name} renders a heading`, Boolean(h1 && h1.trim().length > 3), h1 ?? '')
}

// The plan view has a row per remaining day.
await go('Plan')
const planRows = await page.locator('main ul li').count()
check('plan lists the remaining days', planRows >= 10, `${planRows} rows`)

// Row actions must be reachable without a mouse, since this layout ships on phones.
const saved = await page.evaluate(() => localStorage.getItem('passmark.v1'))
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })
await mctx.addInitScript((s) => localStorage.setItem('passmark.v1', s), saved)
const mobile = await mctx.newPage()
await mobile.goto(base, { waitUntil: 'networkidle' })
await mobile.waitForTimeout(500)
await mobile.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'History', exact: true }).click()
await mobile.waitForTimeout(300)
check(
  'delete is reachable on touch',
  await mobile.getByRole('button', { name: /delete session/i }).first().isVisible(),
)
await mobile.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Topics', exact: true }).click()
await mobile.waitForTimeout(300)
check(
  'logging from a topic row is reachable on touch',
  await mobile.getByRole('button', { name: /log practice for/i }).first().isVisible(),
)
await mctx.close()

// On the morning of the exam the app must not claim the date has passed.
const todayIso = new Date().toISOString().slice(0, 10)
await page.getByRole('button', { name: /^Settings$/ }).first().click()
await page.waitForTimeout(300)
await page.getByLabel('Exam date', { exact: true }).fill(todayIso)
await page.waitForTimeout(300)
await page.getByRole('button', { name: 'Done' }).click()
await page.waitForTimeout(300)
await go('Today')
check('exam day is not called past', await page.getByText(/the exam is today/i).first().isVisible())

// On exam day there is nothing left to project, and the plan must not pretend otherwise.
await go('Plan')
const examDayPlan = await page.locator('header p').nth(1).textContent()
check(
  'exam day plan does not promise a projection',
  !/moves as you log/i.test(examDayPlan ?? ''),
  (examDayPlan ?? '').slice(0, 60),
)

// A date that has already gone by is not exam day either.
const pastIso = new Date(Date.now() - 20 * 86_400_000).toISOString().slice(0, 10)
await page.getByRole('button', { name: /^Settings$/ }).first().click()
await page.waitForTimeout(300)
await page.getByLabel('Exam date', { exact: true }).fill(pastIso)
await page.waitForTimeout(300)
await page.getByRole('button', { name: 'Done' }).click()
await page.waitForTimeout(300)
await go('Today')
check(
  'a past exam date is reported as passed',
  await page.getByText(/the exam date has passed/i).first().isVisible(),
)
check('a past exam date is not called today', (await page.getByText(/exam is today/i).count()) === 0)

// A finished run must not count practice that happened after the exam.
const runUpText = (await page.getByText(/\d+ of \d+ days/).first().textContent()) ?? ''
const runUpMatch = runUpText.match(/(\d+) of (\d+) days/)
check(
  'a past run does not count practice after the exam',
  runUpMatch !== null && Number(runUpMatch[1]) <= Number(runUpMatch[2]),
  runUpText,
)

// Poisoned storage must fall back to onboarding rather than a blank page.
await page.evaluate(() =>
  localStorage.setItem(
    'passmark.v1',
    JSON.stringify({ version: 1, onboarded: true, exam: { name: 'x' }, sessions: [] }),
  ),
)
await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(500)
check(
  'poisoned storage falls back to onboarding',
  await page.getByRole('heading', { name: /which exam are you sitting/i }).isVisible(),
)

check('no runtime errors', errors.length === 0, errors.slice(0, 3).join(' | '))

await browser.close()
console.log(failed === 0 ? '\nALL CHECKS PASSED' : `\n${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)
