# PloiBib (ปล่อยบิบ)

แพลตฟอร์มตลาดซื้อ-ขาย-แลกเปลี่ยนบิบวิ่ง, ห้องโรงแรม, อุปกรณ์วิ่ง และรองเท้าวิ่ง สำหรับนักวิ่งในประเทศไทย

> P2P Marketplace สำหรับคนรักการวิ่ง — จับคู่ผู้ซื้อและผู้ขายผ่านระบบ Order Book แบบ real-time

---

## Features

### Marketplace

- **5 หมวดหมู่สินค้า** — บิบถนน, บิบเทรล, โรงแรม, อุปกรณ์วิ่ง, รองเท้าวิ่ง
- **Event Order Book** — แสดงคำสั่งซื้อ/ขายแบบเรียลไทม์ แยกตามงานวิ่ง พร้อมกรองตามระยะทาง (5K, 10K, 21.1K, 42.2K)
- **ค้นหาและกรอง** — ค้นหาตามหมวดหมู่ วันที่ ชื่องาน พร้อม Map View แสดงรายการใกล้เคียง
- **โหมดราคา** — เปิดเผยราคา หรือซ่อนราคา (ตกลงกันภายหลัง)

### ระบบจับคู่และดีล

1. ผู้ใช้ลงประกาศ → ปรากฏบน Marketplace
2. ผู้สนใจส่ง Offer → แจ้งเตือนผ่าน Push Notification
3. เจ้าของประกาศ Accept / Reject
4. ทั้งสองฝ่ายยืนยันการส่งมอบ → ดีลสำเร็จ
5. ให้คะแนนและรีวิว → อัพเดท Reputation

### ระบบจัดส่ง

- **นัดรับ** — เลือกสถานที่ วันที่ เวลา
- **ส่งพัสดุ** — รองรับ Kerry, Flash, ไปรษณีย์ไทย, J&T พร้อมเลขพัสดุ (คัดลอกได้)

### ผู้ใช้และ Reputation

- สมัครด้วย Email/Password
- ระดับความน่าเชื่อถือ: ใหม่ → Trusted (56+ คะแนน) → Highly Trusted (81+ คะแนน)
- คะแนนจาก: ดีลสำเร็จ (+5), ยกเลิก (-15), ไม่ตอบ (-10)

### จัดการประกาศ

- **แก้ไขประกาศ** — เปลี่ยนราคาหรือโน้ตได้จากหน้า Profile (ไม่เปลี่ยนหมวดหมู่)
- **ลบประกาศ** — ลบได้เฉพาะประกาศที่ยังไม่มี offer ที่ตกลงกันแล้ว

### อื่น ๆ

- Push Notifications (PWA)
- แชทระหว่างผู้ซื้อ-ผู้ขาย พร้อม date separator แยกวัน
- แผนที่แสดงรายการใกล้เคียง (Leaflet)
- Trending Events & งานวิ่งที่กำลังจะมาถึง

---

## Tech Stack

| Layer        | Technology                          |
| ------------ | ----------------------------------- |
| Framework    | Next.js 15 (App Router, Turbopack) |
| Language     | TypeScript 5                        |
| Styling      | Tailwind CSS 3                      |
| Database     | Supabase (PostgreSQL)               |
| Auth         | Supabase Auth                       |
| Maps         | Leaflet                             |
| Notification | Web Push (PWA)                      |
| Deployment   | Vercel                              |

---

## Project Structure

```
src/
├── app/                    # Pages (App Router)
│   ├── page.tsx            # หน้าแรก — Trending Events, Featured Listings
│   ├── login/              # เข้าสู่ระบบ / สมัครสมาชิก
│   ├── create/             # สร้างประกาศ
│   ├── search/             # ค้นหาตลาด + แผนที่
│   ├── event/[id]/         # Order Book ของงานวิ่ง
│   ├── matches/            # การแจ้งเตือน + จัดการดีล
│   ├── offer/[id]/         # รายละเอียด Offer (ฝั่งซื้อ)
│   ├── sell-offer/[id]/    # รายละเอียด Offer (ฝั่งขาย)
│   ├── chat/[offerId]/     # แชท
│   ├── profile/            # โปรไฟล์
│   └── api/                # API Routes (notify, push, confirm)
├── components/             # Shared Components
│   ├── BottomNav.tsx       # Navigation 5 แท็บ
│   ├── Header.tsx          # Header พร้อมปุ่มกลับ
│   ├── *Map*.tsx           # Map Components (Leaflet)
│   └── PushNotificationBanner.tsx
├── lib/                    # Utilities
│   ├── supabase-client.ts  # Supabase client (browser)
│   ├── supabase-server.ts  # Supabase client (server)
│   ├── categories.ts       # ค่าคงที่หมวดหมู่
│   └── push-notifications.ts
└── types/                  # TypeScript Definitions
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- Supabase project (สร้างได้ที่ [supabase.com](https://supabase.com))

### Installation

```bash
# Clone repository
git clone <repo-url>
cd Ploibib

# Install dependencies
npm install

# ตั้งค่า Environment Variables
cp .env.example .env.local
```

### Environment Variables

```env
NEXT_PUBLIC_SUPABASE_URL=<your-supabase-url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
NEXT_PUBLIC_VAPID_PUBLIC_KEY=<for-push-notifications>
```

### Database Setup

รัน SQL migration files ใน Supabase Dashboard **ตามลำดับเลขเวอร์ชัน** (ระวัง: เรียงชื่อไฟล์ตามตัวอักษรจะได้ลำดับผิด เพราะ v10 มาก่อน v3):

```
supabase-migration.sql        (v1-v2)
supabase-migration-v3.sql
supabase-migration-v4.sql
supabase-migration-v5.sql
supabase-migration-v6-fix-status-check.sql
supabase-migration-v7.sql
supabase-migration-v8.sql
supabase-migration-v9.sql
supabase-migration-v10.sql
supabase-migration-v11.sql
supabase-migration-v12.sql
supabase-migration-v13.sql
supabase-migration-v14.sql
supabase-migration-v15.sql
```

### Run Development Server

```bash
npm run dev
```

### Build for Production

```bash
npm run build
npm start
```

---

## Deployment

ดูคู่มือการ Deploy แบบละเอียดได้ที่ [DEPLOY.md](./DEPLOY.md)

---

## Database Schema (หลัก)

| Table                | คำอธิบาย                                |
| -------------------- | --------------------------------------- |
| `users`              | ข้อมูลผู้ใช้ (ชื่อ, อวาตาร์, เบอร์โทร)   |
| `events`             | งานวิ่ง (ชื่อ, วันที่, จังหวัด, ระยะทาง)  |
| `listings`           | ประกาศซื้อ/ขาย (ราคา, หมวดหมู่, สถานะ)   |
| `offers`             | ข้อเสนอ (ราคา, สถานะ, ข้อมูลจัดส่ง)       |
| `reviews`            | รีวิวและคะแนน                            |
| `user_stats`         | สถิติผู้ใช้ (ดีลสำเร็จ, ยกเลิก)           |
| `push_subscriptions` | ข้อมูล Push Notification                 |
| `listing_private`    | ราคาซ่อน min/max (อ่านได้เฉพาะเจ้าของ)    |
| `event_subscriptions`| Bib Alert ติดตามงานวิ่ง                   |
