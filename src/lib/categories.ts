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
