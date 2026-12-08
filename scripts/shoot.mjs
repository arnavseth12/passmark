import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const base = process.env.BASE ?? 'http://127.0.0.1:3000'
const out = 'shots'
mkdirSync(out, { recursive: true })

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })
const page = await ctx.newPage()

page.on('console', (m) => {
  if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text())
})
page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message))

await page.goto(base, { waitUntil: 'networkidle' })
await page.waitForTimeout(700)
await page.screenshot({ path: `${out}/01-onboarding.png` })
console.log('shot 01-onboarding')

await page.getByRole('button', { name: /load six weeks of demo practice/i }).click()
await page.waitForTimeout(800)
await page.screenshot({ path: `${out}/02-today.png` })
console.log('shot 02-today')

const nav = page.getByRole('navigation', { name: 'Main' })
for (const [name, file] of [
  ['Readiness', '03-readiness'],
  ['Plan', '04-plan'],
  ['Topics', '05-topics'],
  ['History', '06-history'],
]) {
  await nav.getByRole('button', { name, exact: true }).first().click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${out}/${file}.png` })
  console.log(`shot ${file}`)
}

await nav.getByRole('button', { name: 'Today', exact: true }).first().click()
await page.waitForTimeout(300)
await page.getByRole('button', { name: 'Log a session', exact: true }).first().click()
await page.waitForTimeout(500)
await page.screenshot({ path: `${out}/07-log.png` })
console.log('shot 07-log')

const saved = await page.evaluate(() => localStorage.getItem('passmark.v1'))

const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
await mctx.addInitScript((s) => {
  localStorage.setItem('passmark.v1', s)
}, saved)
const m = await mctx.newPage()
m.on('pageerror', (e) => console.log('MOBILE PAGE ERROR:', e.message))
await m.goto(base, { waitUntil: 'networkidle' })
await m.waitForTimeout(700)
await m.screenshot({ path: `${out}/08-mobile-today.png` })
console.log('shot 08-mobile-today')

await m.screenshot({ path: `${out}/09-mobile-full.png`, fullPage: true })
console.log('shot 09-mobile-full')

await browser.close()
console.log('done')
