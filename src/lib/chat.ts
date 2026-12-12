// Chat window rules — mirror the messages INSERT policy in migration v15:
//   pending / accepted     → open
//   completed              → open for 2 days after completion
//   rejected / cancelled   → open for 2 days after closing
export const CHAT_GRACE_DAYS = 2
const GRACE_MS = CHAT_GRACE_DAYS * 24 * 60 * 60 * 1000

// ms timestamp when the chat closes; null = open with no deadline; 0 = closed
export function chatClosesAt(offer: any): number | null {
  if (!offer) return 0
  switch (offer.status) {
    case 'pending':
    case 'accepted':
      return null
    case 'completed':
      return offer.completed_at ? new Date(offer.completed_at).getTime() + GRACE_MS : null
    case 'rejected':
    case 'cancelled': {
      const t = offer.closed_at
      return t ? new Date(t).getTime() + GRACE_MS : 0
    }
    default:
      return 0
  }
}

export function isChatOpen(offer: any): boolean {
  const closes = chatClosesAt(offer)
  return closes === null || Date.now() < closes
}

// "อีก 1 วัน 5 ชม." style countdown, or '' if no deadline
export function chatTimeLeft(offer: any): string {
  const closes = chatClosesAt(offer)
  if (!closes) return ''
  const ms = closes - Date.now()
  if (ms <= 0) return ''
  const hours = Math.floor(ms / 3600000)
  if (hours < 1) return 'ไม่ถึง 1 ชม.'
  const days = Math.floor(hours / 24)
  const rem = hours % 24
  return days > 0 ? `${days} วัน${rem ? ` ${rem} ชม.` : ''}` : `${hours} ชม.`
}

export const OFFER_STATUS_LABEL: Record<string, string> = {
  pending: 'รอตอบรับ',
  accepted: 'กำลังดำเนินการ',
  completed: 'ดีลสำเร็จแล้ว',
  rejected: 'ถูกปฏิเสธ',
  cancelled: 'ยกเลิกแล้ว',
}
