import type { Page } from '@playwright/test'

export async function fresh(page: Page, path = '/') {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.goto(path)
  await page.waitForSelector('h1')
}
export async function demo(page: Page) {
  const panel = page.getByTestId('demo-panel')
  if (!(await panel.getByRole('region', { name: 'Prototype Demo Controls' }).isVisible().catch(() => false))) {
    await panel.getByRole('button', { name: /Prototype Demo Controls/ }).click()
  }
  return panel
}
export async function closeDemo(page: Page) {
  const panel = page.getByTestId('demo-panel')
  if (await panel.getByRole('region', { name: 'Prototype Demo Controls' }).isVisible().catch(() => false)) {
    await panel.getByRole('button', { name: 'Collapse demo controls' }).click()
    await panel.getByRole('region', { name: 'Prototype Demo Controls' }).waitFor({ state: 'hidden' })
  }
}
export async function setRole(page: Page, name: 'Keisha' | 'Maya' | 'Jake') {
  const panel = await demo(page)
  await panel.getByRole('button', { name: new RegExp(`^${name}`) }).click()
  await closeDemo(page)
}
export async function demoButton(page: Page, name: string | RegExp) {
  const panel = await demo(page)
  await panel.getByRole('button', { name }).click()
  await closeDemo(page)
}
/** Navigate inside the SPA without a reload so persisted state is used. */
export async function go(page: Page, path: string) {
  await page.evaluate((p) => { window.history.pushState({}, '', p); window.dispatchEvent(new PopStateEvent('popstate')) }, path)
  await page.waitForSelector('h1')
}
