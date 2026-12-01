import type { Booking, PaymentStatus } from './types'

const KNOWN: PaymentStatus[] = ['deposit_recorded', 'paid_in_full', 'balance_due', 'invoiced', 'refund_pending', 'refunded', 'credited']

/** Parses the STORED value. Blank or unreadable is "unknown" and NEVER defaults to paid_in_full (US13-AC5). */
export function parsePaymentStatus(raw: string | null | undefined): PaymentStatus {
  const v = (raw ?? '').trim().toLowerCase()
  return (KNOWN as string[]).includes(v) ? (v as PaymentStatus) : 'unknown'
}

/**
 * What the reservations desk is shown. This is a PRESENTATION value, deliberately narrower than the
 * stored Booking.payment_status. The stored value is never rewritten to change its label.
 */
export type CheckinDisplay = 'paid_in_full' | 'balance_owed' | 'invoiced' | 'unknown'

export const DISPLAY_LABEL: Record<CheckinDisplay, string> = {
  paid_in_full: 'Paid in Full',
  balance_owed: 'Balance Owed',
  invoiced: 'Invoiced',
  unknown: 'Payment Status Unknown',
}

/**
 * THE single stored-status -> check-in-display mapping (revised US13).
 * refund_pending reads "Paid in Full" at the desk (US13-AC4): a pending refund is an office matter.
 * refunded / credited are in the ERD enumeration but NOT in the revised US13 mapping; they fall to the
 * safe "unknown" display rather than being invented as paid (open issue, see assumptions).
 */
export function checkinDisplay(stored: string | null | undefined): CheckinDisplay {
  switch (parsePaymentStatus(stored)) {
    case 'paid_in_full':
    case 'refund_pending':
      return 'paid_in_full'
    case 'deposit_recorded':
    case 'balance_due':
      return 'balance_owed'
    case 'invoiced':
      return 'invoiced'
    default:
      return 'unknown'
  }
}

export type PaymentGate = 'clear' | 'balance_owed' | 'confirm_status' | 'no_collection'

export interface PaymentView {
  /** Check-in presentation. The stored status is intentionally NOT part of this view. */
  display: CheckinDisplay
  label: string
  gate: PaymentGate
  /** Whether the payment gate alone would allow boarding. */
  paymentCleared: boolean
  guidance: string
}

/** Payment gate for the check-in desk. Only balance_owed and unknown block boarding. */
export function paymentView(b: Pick<Booking, 'payment_status'>): PaymentView {
  const display = checkinDisplay(b.payment_status)
  const label = DISPLAY_LABEL[display]
  switch (display) {
    case 'paid_in_full':
      return { display, label, gate: 'clear', paymentCleared: true, guidance: 'No additional payment step required.' }
    case 'balance_owed':
      return {
        display, label, gate: 'balance_owed', paymentCleared: false,
        guidance: 'Collect the balance before the group boards, then record the payment here.',
      }
    case 'invoiced':
      return {
        display, label, gate: 'no_collection', paymentCleared: true,
        guidance: 'Corporate booking billed by invoice. No collection step is applied at the desk (no documented corporate rule).',
      }
    default:
      return {
        display: 'unknown', label, gate: 'confirm_status', paymentCleared: false,
        guidance: 'Payment status is blank or unreadable. Confirm it with the organiser before check-in. It is never assumed to be paid.',
      }
  }
}

/**
 * Statuses the desk may set when correcting a booking. Refund / credit outcomes are office matters
 * (W24, office exception record) and are deliberately not offered at check-in.
 */
export const DESK_CORRECTABLE: PaymentStatus[] = ['paid_in_full', 'deposit_recorded', 'balance_due', 'invoiced']

/** Raw labels used only for the five desk-visible stored values in the correction history. */
const RAW_DESK_LABEL: Partial<Record<PaymentStatus, string>> = {
  paid_in_full: 'Paid in Full',
  deposit_recorded: 'Deposit Recorded',
  balance_due: 'Balance Due',
  invoiced: 'Invoiced',
  unknown: 'Payment Status Unknown',
}

/**
 * Label for a historical stored value on a check-in-facing screen. Office-held values
 * (refund_pending, refunded, credited) are shown through the check-in mapping, so the desk never
 * sees a refund indicator, even in history.
 */
export function deskHistoryLabel(stored: string | null | undefined): string {
  return RAW_DESK_LABEL[parsePaymentStatus(stored)] ?? DISPLAY_LABEL[checkinDisplay(stored)]
}
