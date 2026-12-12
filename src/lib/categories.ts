// ─── Category definitions for PloiBib marketplace ───────────────────────────

export type CategoryKey = 'bib_road' | 'bib_trail' | 'hotel' | 'gear' | 'shoes'

export interface CategoryDef {
  key: CategoryKey
  label: string
  labelShort: string
  icon: string
  color: string        // tailwind bg class
  colorText: string    // tailwind text class
  colorHex: string     // hex for map markers
  requiresEvent: boolean
  maxPhotos: number
}

export const CATEGORIES: Record<CategoryKey, CategoryDef> = {
  bib_road: {
    key: 'bib_road',
    label: 'บิบวิ่งถนน',
    labelShort: 'บิบถนน',
    icon: '🏃',
    color: 'bg-blue-500',
    colorText: 'text-blue-600',
    colorHex: '#3b82f6',
    requiresEvent: true,
    maxPhotos: 3,
  },
  bib_trail: {
    key: 'bib_trail',
    label: 'บิบวิ่งเทรล',
    labelShort: 'บิบเทรล',
    icon: '🥾',
    color: 'bg-green-600',
    colorText: 'text-green-700',
    colorHex: '#16a34a',
    requiresEvent: true,
    maxPhotos: 3,
  },
  hotel: {
    key: 'hotel',
    label: 'โรงแรมช่วงงานวิ่ง',
    labelShort: 'โรงแรม',
    icon: '🏨',
    color: 'bg-purple-500',
    colorText: 'text-purple-600',
    colorHex: '#a855f7',
    requiresEvent: true,
    maxPhotos: 10,
  },
  gear: {
    key: 'gear',
    label: 'อุปกรณ์วิ่ง',
    labelShort: 'อุปกรณ์',
    icon: '🎽',
    color: 'bg-orange-500',
    colorText: 'text-orange-600',
    colorHex: '#f97316',
    requiresEvent: false,
    maxPhotos: 5,
  },
  shoes: {
    key: 'shoes',
    label: 'รองเท้าวิ่ง',
    labelShort: 'รองเท้า',
    icon: '👟',
    color: 'bg-rose-500',
    colorText: 'text-rose-600',
    colorHex: '#f43f5e',
    requiresEvent: false,
    maxPhotos: 5,
  },
}

export const CATEGORY_KEYS: CategoryKey[] = ['bib_road', 'bib_trail', 'hotel', 'gear', 'shoes']

// ─── Gear types (head to toe, excluding shoes) ──────────────────────────────

export const GEAR_TYPES = [
  'หมวก/Visor',
  'แว่นกันแดด',
  'ผ้าบัฟ/ที่คาดผม',
  'นาฬิกา GPS / สมาร์ทวอทช์',
  'สายรัดหน้าอก HR',
  'หูฟังสำหรับวิ่ง',
  'เสื้อวิ่ง',
  'สปอร์ตบรา',
  'กางเกงวิ่ง',
  'เข็มขัดวิ่ง/กระเป๋าคาดเอว',
  'กระเป๋าเป้วิ่ง/Running Vest',
  'ขวดน้ำ/Hydration Pack',
  'ไม้เท้าเทรล',
  'ถุงเท้าวิ่ง',
  'เกเตอร์',
  'ปลอกรัดน่อง/เข่า',
  'แผ่นรองพื้นรองเท้า',
  'ไฟฉายคาดหัว',
  'เสื้อกันฝน/กันลม',
  'อื่นๆ',
]

// ─── Shoe brands ─────────────────────────────────────────────────────────────

export const SHOE_BRANDS = [
  'Nike',
  'Adidas',
  'ASICS',
  'New Balance',
  'Hoka',
  'Brooks',
  'Saucony',
  'Mizuno',
  'On',
  'Altra',
  'Salomon',
  'Under Armour',
  'Puma',
  'อื่นๆ',
]

// ─── Hotel amenities ─────────────────────────────────────────────────────────

export const HOTEL_AMENITIES = [
  { key: 'breakfast', label: 'อาหารเช้า' },
  { key: 'spa', label: 'สปา' },
  { key: 'early_checkin', label: 'Early Check-in' },
  { key: 'late_checkout', label: 'Late Check-out' },
  { key: 'other', label: 'อื่นๆ โปรดระบุ' },
]

// ─── Shoe includes ───────────────────────────────────────────────────────────

export const SHOE_INCLUDES = [
  { key: 'box', label: 'กล่องรองเท้า' },
  { key: 'receipt', label: 'ใบเสร็จ' },
  { key: 'other', label: 'อื่นๆ โปรดระบุ' },
]

// ─── Shirt sizes ─────────────────────────────────────────────────────────────

export const SHIRT_SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL']
export const DEFAULT_DISTANCES = ['5K', '10K', '21.1K', '42.2K']

// ─── Display helpers (work for every category) ───────────────────────────────
// Pages used to hard-code `${event} • ${distance}`, which renders blank or
// "• null" for hotel / gear / shoes listings.

// Fields a query must select for these helpers to work
export const LISTING_DISPLAY_FIELDS =
  'category, distance, hotel_name, room_type, gear_type, listing_mode, shoe_brand, shoe_model, shoe_size'

const isBib = (l: any) => !l?.category || l.category === 'bib_road' || l.category === 'bib_trail'

// Main title: event name for bibs, the item itself for everything else
export function listingTitle(l: any): string {
  if (!l) return ''
  if (l.category === 'hotel') return l.hotel_name || 'โรงแรม'
  if (l.category === 'gear') return l.gear_type || 'อุปกรณ์วิ่ง'
  if (l.category === 'shoes') return [l.shoe_brand, l.shoe_model].filter(Boolean).join(' ') || 'รองเท้าวิ่ง'
  return l.events?.name || 'งานวิ่ง'
}

// Secondary line: distance for bibs; room / size / event for the rest
export function listingSubtitle(l: any): string {
  if (!l) return ''
  const ev = l.events?.name
  if (l.category === 'hotel') return [l.room_type, ev].filter(Boolean).join(' • ')
  if (l.category === 'gear') return [l.listing_mode === 'rent' ? 'ให้เช่า' : null, ev].filter(Boolean).join(' • ')
  if (l.category === 'shoes') return [l.shoe_size ? `ไซส์ ${l.shoe_size}` : null, ev].filter(Boolean).join(' • ')
  return l.distance || ''
}

// "Title • subtitle" on one line
export function listingLabel(l: any): string {
  return [listingTitle(l), listingSubtitle(l)].filter(Boolean).join(' • ')
}

// What's included, as chips
export function listingIncludes(l: any): string[] {
  if (!l) return []
  const out: string[] = []
  const fromJson = (items: any, defs: { key: string; label: string }[]) => {
    if (!Array.isArray(items)) return
    items.forEach(it => {
      if (typeof it === 'string') {
        const def = defs.find(d => d.key === it)
        if (def && def.key !== 'other') out.push(def.label)
      } else if (it?.other) {
        out.push(it.other)
      }
    })
  }

  if (l.category === 'hotel') {
    if (l.max_guests) out.push(`พักได้ ${l.max_guests} คน`)
    fromJson(l.hotel_includes, HOTEL_AMENITIES)
    return out
  }
  if (l.category === 'shoes') {
    fromJson(l.shoe_includes, SHOE_INCLUDES)
    return out
  }
  if (!isBib(l)) return out

  if (l.includes_bib) out.push(`บิบ${l.bib_gender ? ` (${l.bib_gender})` : ''}`)
  if (l.includes_shirt) out.push(`เสื้อ${l.shirt_size ? ` ${l.shirt_size}` : ''}`)
  if (l.includes_finisher_shirt) out.push(`Finisher${l.finisher_shirt_size ? ` ${l.finisher_shirt_size}` : ''}`)
  if (l.includes_medal) out.push('เหรียญ')
  if (l.includes_other) out.push(l.includes_other)
  return out
}
