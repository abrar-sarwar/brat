import { expect, test } from '@playwright/test'
import { fresh, go, setRole } from './helpers'

const READ = (page: import('@playwright/test').Page) => page.evaluate(() => JSON.parse(localStorage.getItem('brat-prototype-state')!))

test.describe('US13 revised: rendered check-in interface', () => {
  test('AC4: a refund-pending booking renders exactly like a paid booking, with no refund trace anywhere at the desk', async ({ page }) => {
    await fresh(page, '/reservations?departure=D-4478')
    const refundRow = page.getByTestId('booking-BRAT-260230')
    const paidRow = page.getByTestId('booking-BRAT-260101')
    await expect(refundRow).toContainText('Paid in Full')
    // identical badge styling
    const cls = async (row: typeof refundRow) => row.locator('span', { hasText: 'Paid in Full' }).first().getAttribute('class')
    expect(await cls(refundRow)).toBe(await cls(paidRow))
    // filters and counts: no refund filter; the booking sits under Paid in Full
    await expect(page.getByRole('group', { name: 'Filter by payment status' })).not.toContainText(/refund/i)
    await expect(page.getByRole('button', { name: /^Paid in Full/ })).toContainText('2')
    // drawer
    await refundRow.click()
    const dlg = page.getByRole('dialog')
    await expect(dlg).toContainText('Paid in Full')
    await expect(dlg).toContainText('No additional payment step required.')
    await expect(dlg.getByRole('button', { name: 'Record balance payment' })).toHaveCount(0)
    // nothing refund-like in the whole rendered page (including hidden attributes such as title/aria-label)
    const html = await page.content()
    expect(await page.locator('body').innerText()).not.toMatch(/refund/i)
    expect(html).not.toMatch(/refund/i)
    // the underlying status really is refund pending (read from the persisted state, not the UI)
    const st = await READ(page)
    expect(st.bookings.find((b: { booking_id: string }) => b.booking_id === 'BRAT-260230').payment_status).toBe('refund_pending')
    // and the lead guide never sees payment or refund
    await setRole(page, 'Jake')
    await go(page, '/manifest?departure=D-4478')
    const body = await page.locator('body').innerText()
    for (const bad of [/payment/i, /refund/i, /paid/i, /balance/i, /invoice/i, /BRAT-\d+/, /\$\d/]) expect(body).not.toMatch(bad)
  })

  test('AC1/AC2/AC3/AC6: paid, balance owed, invoiced and unknown display', async ({ page }) => {
    await fresh(page, '/reservations?departure=D-4478')
    await expect(page.getByTestId('booking-BRAT-260101')).toContainText('Paid in Full')
    await expect(page.getByTestId('booking-BRAT-260145')).toContainText('Balance Owed')
    await expect(page.getByTestId('booking-BRAT-260188')).toContainText('Invoiced')
    await expect(page.getByTestId('booking-BRAT-260188')).not.toContainText(/Paid in Full|Balance Owed/)
    await expect(page.getByTestId('booking-BRAT-260275')).toContainText('Payment Status Unknown')
    await page.getByTestId('booking-BRAT-260275').click()
    const dlg = page.getByRole('dialog')
    await expect(dlg).toContainText('Confirm it with the organiser')
    await expect(dlg).not.toContainText('Paid in Full')
    await dlg.getByRole('button', { name: 'Close panel' }).click()
    await page.getByTestId('booking-BRAT-260145').click()
    await expect(page.getByRole('dialog').getByText('Not cleared to board')).toBeVisible()
  })

  test('AC5: corrections are recorded with staff, time and earlier status; cancel records nothing; persists across reload', async ({ page }) => {
    await fresh(page, '/reservations?departure=D-4478&booking=BRAT-260145')
    const dlg = page.getByRole('dialog')
    await dlg.getByRole('button', { name: 'Correct payment status' }).click()
    const form = dlg.getByRole('form', { name: 'Correct payment status' })
    await expect(form).toContainText('BRAT-260145')
    await expect(form).toContainText('Balance Owed')
    await expect(form.getByRole('option', { name: /refund/i })).toHaveCount(0)
    await expect(form.getByRole('button', { name: 'Save correction' })).toBeDisabled()
    // cancel path
    await form.getByLabel('Corrected status').selectOption('invoiced')
    await form.getByRole('button', { name: 'Cancel' }).click()
    await expect(dlg.getByTestId('payment-history-item')).toHaveCount(0)
    expect((await READ(page)).paymentCorrections).toHaveLength(0)
    // save path
    await dlg.getByRole('button', { name: 'Correct payment status' }).click()
    await dlg.getByLabel('Corrected status').selectOption('paid_in_full')
    await dlg.getByRole('button', { name: 'Save correction' }).click()
    await expect(dlg.getByTestId('payment-history-item')).toHaveCount(1)
    await expect(dlg.getByTestId('payment-history-item').first()).toContainText('Deposit Recorded')
    await expect(dlg.getByTestId('payment-history-item').first()).toContainText('Paid in Full')
    await expect(dlg.getByTestId('payment-history-item').first()).toContainText('Keisha Williams')
    // second correction preserves the first
    await dlg.getByRole('button', { name: 'Correct payment status' }).click()
    await dlg.getByLabel('Corrected status').selectOption('balance_due')
    await dlg.getByRole('button', { name: 'Save correction' }).click()
    await expect(dlg.getByTestId('payment-history-item')).toHaveCount(2)
    // persists across a full reload
    await page.reload()
    await page.waitForSelector('h1')
    await expect(page.getByRole('dialog').getByTestId('payment-history-item')).toHaveCount(2)
    const st = await READ(page)
    expect(st.paymentCorrections.map((c: { previous_status: string; new_status: string; corrected_by_name: string }) => [c.previous_status, c.new_status, c.corrected_by_name]))
      .toEqual([['deposit_recorded', 'paid_in_full', 'Keisha Williams'], ['paid_in_full', 'balance_due', 'Keisha Williams']])
    // the guide manifest is untouched by payment corrections
    await setRole(page, 'Jake')
    await go(page, '/manifest?departure=D-4478')
    expect(await page.locator('body').innerText()).not.toMatch(/payment|paid|balance|refund|Keisha/i)
  })

  test('AC5: history of a refund-pending booking never reveals the hidden status at the desk', async ({ page }) => {
    await fresh(page, '/reservations?departure=D-4478&booking=BRAT-260230')
    const dlg = page.getByRole('dialog')
    await dlg.getByRole('button', { name: 'Correct payment status' }).click()
    await dlg.getByLabel('Corrected status').selectOption('balance_due')
    await dlg.getByRole('button', { name: 'Save correction' }).click()
    await expect(dlg.getByTestId('payment-history-item')).toHaveCount(1)
    await expect(dlg.getByTestId('payment-history-item').first()).toContainText('Paid in Full')
    expect(await page.content()).not.toMatch(/refund/i)
    expect((await READ(page)).paymentCorrections[0].previous_status).toBe('refund_pending')
  })
})
