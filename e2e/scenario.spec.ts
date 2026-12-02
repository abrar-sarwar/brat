import { expect, test } from '@playwright/test'
import { closeDemo, demo, demoButton, fresh, go, setRole } from './helpers'

test.describe('Connected demonstration scenario', () => {
  test('staff → guide → operations across US1, US13 and US10', async ({ page }) => {
    await fresh(page)
    await expect(page.getByTestId('overview-summary')).toContainText('6 participant places need action')

    // ---- US1: Participant Readiness for D-4471 ----
    await page.getByTestId('dep-D-4471').click()
    await expect(page.getByRole('heading', { name: 'Whitewater Rafting' })).toBeVisible()
    await go(page, '/readiness?departure=D-4471')
    await expect(page.getByRole('button', { name: 'Unnamed Place 1', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Unnamed Place 2', exact: true })).toBeVisible()

    // missing waiver participant: request review, then submit an incomplete response
    await page.getByTestId('row-P-0007').click()
    const drawer = page.getByRole('dialog')
    await expect(drawer.getByText('No completed waiver on file')).toBeVisible()
    await drawer.getByRole('button', { name: 'Request waiver review' }).click()
    await expect(drawer.getByText('Waiver review in progress')).toBeVisible()
    await drawer.getByRole('link', { name: 'Open in Waiver Review' }).click()

    // empty response is rejected, participant is shown unverified
    await page.getByRole('button', { name: 'Empty response' }).click()
    await page.getByRole('button', { name: 'Submit response' }).click()
    await expect(page.getByText('Rejected at submission', { exact: true }).first()).toBeVisible()
    await go(page, '/readiness?departure=D-4471&participant=P-0007')
    await expect(page.getByRole('dialog').getByText('Waiver unverified')).toBeVisible()

    // correct information, request a fresh review, and complete a valid one
    await page.getByRole('dialog').getByRole('button', { name: 'Correct participant information' }).click()
    await page.getByLabel('Emergency contact').fill('Elena Ortega, 678-555-0191')
    await page.getByRole('button', { name: 'Submit corrected information' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Request fresh review' }).click()
    await page.getByRole('dialog').getByRole('link', { name: 'Open in Waiver Review' }).click()
    await page.getByRole('button', { name: 'Valid response' }).click()
    await page.getByRole('button', { name: 'Submit response' }).click()
    await expect(page.getByText('Accepted: waiver verified', { exact: true }).first()).toBeVisible()
    await go(page, '/readiness?departure=D-4471')
    await expect(page.getByTestId('row-P-0007')).toContainText('Ready')

    // ---- US13: booking with a balance cannot board until payment is recorded ----
    await go(page, '/reservations?departure=D-4471&booking=BRAT-251203')
    const bd = page.getByRole('dialog')
    await expect(bd.getByText('Balance Owed').first()).toBeVisible()
    await bd.getByRole('button', { name: 'Check in group' }).click()
    await expect(bd.getByText('Check-in blocked', { exact: true }).first()).toBeVisible()
    await bd.getByRole('button', { name: 'Record balance payment' }).click()
    await bd.getByRole('button', { name: 'Confirm payment received' }).click()
    await expect(bd.getByText('Paid in Full').first()).toBeVisible()
    // payment settled, but participants (emergency conflict, unreadable waiver) still block
    await bd.getByRole('button', { name: 'Check in group' }).click()
    await expect(bd.getByText(/not cleared/).first()).toBeVisible()

    // ---- US10: issue a manifest version (staff) ----
    await go(page, '/departures/D-4471?tab=manifest')
    await page.getByRole('button', { name: /Issue manifest v2/ }).click()
    await expect(page.getByText('Version 2', { exact: false }).first()).toBeVisible()

    // ---- Lead guide on a phone-size view ----
    await page.setViewportSize({ width: 390, height: 844 })
    await setRole(page, 'Jake')
    await expect(page).toHaveURL(/\/manifest/)
    await expect(page.getByTestId('manifest-version')).toHaveText('Manifest Version 2')
    const body = await page.locator('main').innerText()
    for (const bad of [/payment/i, /balance/i, /deposit/i, /refund/i, /invoice/i, /BRAT-\d+/, /\$\d/]) expect(body).not.toMatch(bad)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    expect(overflow).toBe(false)
    await page.getByTestId('ack-button').click()
    await expect(page.getByTestId('ack-done')).toContainText('You acknowledged Version 2')

    // a later version makes the earlier acknowledgement outdated
    await page.setViewportSize({ width: 1440, height: 1000 })
    await setRole(page, 'Keisha')
    await go(page, '/departures/D-4471?tab=manifest')
    await demoButton(page, /Issue next version/)
    await demoButton(page, /Simulate acknowledgement of older version/)
    await setRole(page, 'Maya')
    await go(page, '/monitoring?departure=D-4471')
    await expect(page.getByTestId('mon-D-4471')).toContainText('Older version acknowledged')

    // US10-AC4: 15 minutes later nothing changes (the old fixed window is gone) ...
    await demoButton(page, '+15 minutes')
    await expect(page.getByTestId('mon-D-4471')).toContainText('Older version acknowledged')
    // ... but once the 8:30 departure time passes without an acknowledgement, Operations is told
    await demoButton(page, '+2 hours')
    await expect(page.getByTestId('mon-D-4471')).toContainText('Not acknowledged')
    await page.keyboard.press('Escape') // close the departure panel opened by the deep link
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByRole('button', { name: /Notifications/ }).click()
    await expect(page.getByRole('dialog', { name: 'Notifications' })).toContainText('D-4471 Whitewater Rafting: manifest version 3')
    await page.keyboard.press('Escape')
    await page.mouse.click(10, 500)

    // Jake acknowledges the latest version; operations sees it
    await setRole(page, 'Jake')
    await go(page, '/manifest?departure=D-4471')
    await expect(page.getByTestId('manifest-version')).toHaveText('Manifest Version 3')
    await page.getByTestId('ack-button').click()
    await setRole(page, 'Maya')
    await go(page, '/monitoring?departure=D-4471')
    await expect(page.getByTestId('mon-D-4471')).toContainText('Acknowledged')
    await expect(page.getByTestId('mon-D-4471')).not.toContainText('Not acknowledged')
  })

  test('review timeout and late response (US1-AC9, AC10)', async ({ page }) => {
    await fresh(page, '/waiver-review?departure=D-4471')
    await expect(page.getByText('R-1042').first()).toBeVisible()
    await demoButton(page, '+120 seconds')
    await expect(page.getByText('Deadline passed: participant unverified', { exact: true }).first()).toBeVisible()
    await page.getByRole('button', { name: 'Valid response' }).click()
    await page.getByRole('button', { name: 'Submit response' }).click()
    await expect(page.getByText('Rejected: response is late', { exact: true }).first()).toBeVisible()
    await go(page, '/readiness?departure=D-4471')
    await expect(page.getByTestId('row-P-0008')).toContainText('Unverified')
  })

  test('queue failure then retry (US1-AC12)', async ({ page }) => {
    await fresh(page, '/readiness?departure=D-4471&participant=P-0007')
    await demoButton(page, /Simulate queue failure/)
    await page.getByRole('dialog').getByRole('button', { name: 'Request waiver review' }).click()
    await expect(page.getByRole('dialog').getByText('Waiver unverified')).toBeVisible()
    await page.getByRole('dialog').getByRole('button', { name: 'Retry failed review' }).click()
    await expect(page.getByRole('dialog').getByText('Waiver review in progress')).toBeVisible()
  })

  test('offline snapshot and queued acknowledgement (US10 offline)', async ({ page }) => {
    await fresh(page)
    await setRole(page, 'Jake')
    await go(page, '/manifest?departure=D-4485')
    await expect(page.getByTestId('manifest-version')).toHaveText('Manifest Version 3')
    await demoButton(page, 'Go offline')
    await expect(page.getByText('Offline snapshot. It may not be current.', { exact: true }).first()).toBeVisible()
    await page.getByTestId('ack-button').click()
    await expect(page.getByText('Operations has NOT received it yet').first()).toBeVisible()
    await demoButton(page, 'Restore')
    await expect(page.getByTestId('ack-done')).toBeVisible()
  })

  test('role switching changes what is reachable', async ({ page }) => {
    await fresh(page)
    await setRole(page, 'Jake')
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveCount(1)
    await go(page, '/reservations')
    await expect(page).toHaveURL(/\/manifest/)
    await setRole(page, 'Maya')
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Manifest Monitoring' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Reservations & Check-in' })).toHaveCount(0)
  })

  test('state persists across reload and reset restores fixtures', async ({ page }) => {
    await fresh(page, '/readiness?departure=D-4471&participant=P-0007')
    await page.getByRole('dialog').getByRole('button', { name: 'Request waiver review' }).click()
    await page.reload()
    await page.waitForSelector('h1')
    await expect(page.getByRole('dialog').getByText('Waiver review in progress')).toBeVisible()
    await demo(page)
    await page.getByRole('button', { name: 'Reset demonstration data' }).click()
    await closeDemo(page)
    await expect(page.getByRole('dialog').getByText('No completed waiver on file')).toBeVisible()
  })
})
