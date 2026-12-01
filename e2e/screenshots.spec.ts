import { test, type Page } from '@playwright/test'
import { closeDemo, demoButton, fresh, go, setRole } from './helpers'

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
  await clearToasts(page)
  await shot(page, 'fig01_US1-US10-US13_operations-overview')

  await go(page, '/readiness?departure=D-4471')
  await clearToasts(page)
  await shot(page, 'fig02_US1-AC4-AC7_participant-readiness')

  await go(page, '/readiness?departure=D-4471&participant=P-0007')
  await clearToasts(page)
  await shot(page, 'fig03_US1-AC11_missing-waiver')

  await go(page, '/readiness?departure=D-4471&participant=P-0008')
  await clearToasts(page)
  await shot(page, 'fig04_US1-AC5_pending-paper-waiver')

  // timeout and late response (Hana Kim, R-1042)
  await go(page, '/waiver-review?departure=D-4471&review=R-1042')
  await demoButton(page, '+120 seconds')
  await page.getByRole('button', { name: 'Valid response' }).click()
  await clearToasts(page)
  await page.getByRole('button', { name: 'Submit response' }).click()
  await page.getByText('Rejected: response is late', { exact: true }).first().waitFor()
  await shot(page, 'fig05_US1-AC9-AC10_review-timeout-late-response')

  // fresh review after correction (Luis Ortega) -> ready
  await go(page, '/readiness?departure=D-4471&participant=P-0007')
  await page.getByRole('dialog').getByRole('button', { name: 'Request waiver review' }).click()
  await page.getByRole('dialog').getByRole('link', { name: 'Open in Waiver Review' }).click()
  await page.getByRole('button', { name: 'Valid response' }).click()
  await clearToasts(page)
  await page.getByRole('button', { name: 'Submit response' }).click()
  await page.getByText('Accepted: waiver verified', { exact: true }).first().waitFor()
  await go(page, '/readiness?departure=D-4471')
  await clearToasts(page)
  await shot(page, 'fig06_US1-AC11_corrected-participant-readiness')

  // US13 check-in interface (departure D-4478)
  await go(page, '/reservations?departure=D-4478&booking=BRAT-260101')
  await clearToasts(page)
  await shot(page, 'fig07_US13-AC1_paid-in-full')

  await go(page, '/reservations?departure=D-4478&booking=BRAT-260145')
  await clearToasts(page)
  await shot(page, 'fig08_US13-AC2_balance-owed')

  await go(page, '/reservations?departure=D-4478&booking=BRAT-260188')
  await clearToasts(page)
  await shot(page, 'fig09_US13-AC3_invoiced-corporate')

  await go(page, '/reservations?departure=D-4478&booking=BRAT-260230')
  await clearToasts(page)
  await shot(page, 'fig10_US13-AC4_refund-pending-fixture-shows-paid-in-full')

  await go(page, '/reservations?departure=D-4478&booking=BRAT-260275')
  await clearToasts(page)
  await shot(page, 'fig11_US13-AC5_payment-status-unknown')

  await go(page, '/reservations?departure=D-4478&booking=BRAT-260145')
  const dlg = page.getByRole('dialog')
  await dlg.getByRole('button', { name: 'Correct payment status' }).click()
  await dlg.getByLabel('Corrected status').selectOption('paid_in_full')
  await clearToasts(page)
  await shot(page, 'fig12_US13-AC6_payment-correction-form')
  await dlg.getByRole('button', { name: 'Save correction' }).click()
  await dlg.getByRole('button', { name: 'Correct payment status' }).click()
  await dlg.getByLabel('Corrected status').selectOption('balance_due')
  await dlg.getByRole('button', { name: 'Save correction' }).click()
  await dlg.getByTestId('payment-history-item').nth(1).waitFor()
  await clearToasts(page)
  await dlg.getByRole('heading', { name: 'Payment status history' }).scrollIntoViewIfNeeded()
  await shot(page, 'fig13_US13-AC6_payment-correction-history')

  // issue manifest v2, then Jake
  await go(page, '/departures/D-4471?tab=manifest')
  await page.getByRole('button', { name: /Issue manifest v2/ }).click()
  await setRole(page, 'Jake')
  await go(page, '/manifest?departure=D-4471')
  await clearToasts(page)
  await shot(page, 'fig14_US10-AC6_lead-guide-manifest-no-payment-data')

  await page.setViewportSize(MOBILE)
  await page.waitForTimeout(300)
  await clearToasts(page)
  await shot(page, 'fig15_US10-AC6_mobile-lead-guide-manifest')

  // acknowledge v2, then staff issues v3, 15 minutes pass, ops sees the warning
  await page.getByTestId('ack-button').click()
  await page.setViewportSize(DESKTOP)
  await setRole(page, 'Keisha')
  await go(page, '/departures/D-4471?tab=manifest')
  await demoButton(page, /Issue next version/)
  await demoButton(page, '+15 minutes')
  await setRole(page, 'Maya')
  await go(page, '/monitoring?departure=D-4471')
  await clearToasts(page)
  await shot(page, 'fig16_US10-AC4-AC5_unacknowledged-outdated-manifest')

  await closeDemo(page)
  await page.setViewportSize(MOBILE)
  await setRole(page, 'Jake')
  await go(page, '/manifest?departure=D-4471')
  await page.getByTestId('ack-button').click()
  await page.getByTestId('ack-done').waitFor()
  await shot(page, 'fig17_US10-AC5_latest-version-acknowledged')
})
