import { test, type Page } from '@playwright/test'
import { demoButton, fresh, go, setRole } from './helpers'

const DIR = 'docs/milestone3/screenshots'
const DESKTOP = { width: 1440, height: 1000 }
const MOBILE = { width: 390, height: 844 }
/** Dismiss any toasts so each screenshot only shows the feedback it is about. */
const clearToasts = async (page: Page) => {
  for (const b of await page.getByRole('button', { name: 'Dismiss' }).all()) await b.click({ timeout: 800 }).catch(() => {})
  await page.waitForTimeout(350)
}
const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(450) // let drawer / toast animations settle
  await page.screenshot({ path: `${DIR}/${name}.png` })
}

test('capture screenshots from the running prototype', async ({ page }) => {
  test.setTimeout(240_000)
  await page.setViewportSize(DESKTOP)
  await fresh(page)

  await go(page, '/readiness?departure=D-4471')
  await clearToasts(page)
  await shot(page, 'fig01_US1-AC4-AC7_participant-readiness')

  // timeout and late response (Hana Kim, R-1042)
  await go(page, '/waiver-review?departure=D-4471&review=R-1042')
  await demoButton(page, '+120 seconds')
  await page.getByRole('button', { name: 'Valid response' }).click()
  await clearToasts(page)
  await page.getByRole('button', { name: 'Submit response' }).click()
  await page.getByText('Rejected: response is late', { exact: true }).first().waitFor()
  await shot(page, 'fig02_US1-AC9-AC10_review-timeout-late-response')

  // US13 check-in interface (departure D-4478)
  await go(page, '/reservations?departure=D-4478&booking=BRAT-260145')
  await clearToasts(page)
  await shot(page, 'fig03_US13-AC2_balance-owed')

  await go(page, '/reservations?departure=D-4478&booking=BRAT-260230')
  await clearToasts(page)
  await shot(page, 'fig04_US13-AC4_refund-pending-fixture-shows-paid-in-full')

  await go(page, '/reservations?departure=D-4478&booking=BRAT-260275')
  await clearToasts(page)
  await shot(page, 'fig05_US13-AC6_payment-status-unknown')

  await go(page, '/reservations?departure=D-4478&booking=BRAT-260145')
  const dlg = page.getByRole('dialog')
  await dlg.getByRole('button', { name: 'Correct payment status' }).click()
  await dlg.getByLabel('Corrected status').selectOption('paid_in_full')
  await dlg.getByRole('button', { name: 'Save correction' }).click()
  await dlg.getByRole('button', { name: 'Correct payment status' }).click()
  await dlg.getByLabel('Corrected status').selectOption('balance_due')
  await dlg.getByRole('button', { name: 'Save correction' }).click()
  await dlg.getByTestId('payment-history-item').nth(1).waitFor()
  await clearToasts(page)
  await dlg.getByRole('heading', { name: 'Payment status history' }).scrollIntoViewIfNeeded()
  await shot(page, 'fig06_US13-AC5_payment-correction-history')

  // issue manifest v2, then Jake on a phone
  await go(page, '/departures/D-4471?tab=manifest')
  await page.getByRole('button', { name: /Issue manifest v2/ }).click()
  await setRole(page, 'Jake')
  await go(page, '/manifest?departure=D-4471')
  await page.setViewportSize(MOBILE)
  await page.waitForTimeout(300)
  await clearToasts(page)
  await shot(page, 'fig07_US10-AC6_mobile-lead-guide-manifest')

  // acknowledge v2, staff issues v3, the departure time passes, ops sees the unacknowledged version
  await page.getByTestId('ack-button').click()
  await page.setViewportSize(DESKTOP)
  await setRole(page, 'Keisha')
  await go(page, '/departures/D-4471?tab=manifest')
  await demoButton(page, /Issue next version/)
  await demoButton(page, '+2 hours')
  await setRole(page, 'Maya')
  await go(page, '/monitoring?departure=D-4471')
  await clearToasts(page)
  await shot(page, 'fig08_US10-AC4_unacknowledged-manifest-version')
})
