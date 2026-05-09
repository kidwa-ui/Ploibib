'use client'

import { useEffect, useState } from 'react'

export type Section = 'about' | 'posting' | 'membership' | 'privacy' | 'install'

const TITLES: Record<Section, string> = {
  about:      'เกี่ยวกับ PloiBib',
  posting:    'คำแนะนำการโพสต์',
  membership: 'สิทธิ์การใช้งานของสมาชิก',
  privacy:    'นโยบายข้อมูลส่วนบุคคล',
  install:    'ติดตั้งแอป PloiBib',
}

export default function InfoModal({ section, onClose }: { section: Section; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label={TITLES[section]}>
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]"
        onClick={onClose}
      />

      <div className="absolute inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center pointer-events-none">
        <div className="pointer-events-auto bg-white w-full md:max-w-2xl md:rounded-2xl rounded-t-2xl shadow-2xl max-h-[92vh] md:max-h-[85vh] flex flex-col animate-[slideUp_0.25s_cubic-bezier(0.16,1,0.3,1)] md:animate-[fadeIn_0.2s_ease-out]">
          <div className="sticky top-0 px-5 py-3.5 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-t-2xl flex items-center justify-between">
            <h2 className="text-[16px] font-bold tracking-tight">{TITLES[section]}</h2>
            <button
              onClick={onClose}
              aria-label="ปิด"
              className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition active:scale-95"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="overflow-y-auto p-4 pb-24 md:pb-4 space-y-4">
            {section === 'about'      && <AboutContent />}
            {section === 'posting'    && <PostingContent />}
            {section === 'membership' && <MembershipContent />}
            {section === 'privacy'    && <PrivacyContent />}
            {section === 'install'    && <InstallContent />}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Section: About ──────────────────────────────────────────────
function AboutContent() {
  return (
    <>
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6">
        <div className="text-center mb-5">
          <div className="text-5xl mb-2">🏃</div>
          <h2 className="text-2xl font-extrabold tracking-tight">
            <span>Ploi</span><span style={{ color: '#FFB800' }}>Bib</span>
          </h2>
          <p className="text-sm text-gray-500 mt-1">ตลาดนักวิ่ง — ซื้อขายอย่างปลอดภัย</p>
        </div>
        <div className="space-y-4 text-gray-700 text-[15px] leading-relaxed">
          <p>
            <span className="font-bold">PloiBib</span> (ปล่อยบิบ) คือแพลตฟอร์มที่ให้นักวิ่งซื้อ–ขาย–แลกเปลี่ยน
            บิบ ที่พัก รองเท้า และอุปกรณ์วิ่งกันได้อย่างง่ายดายและน่าเชื่อถือ
          </p>
          <p>
            เกิดจากปัญหาที่นักวิ่งต้องเจอบ่อย: ลงงานวิ่งแล้วไปไม่ได้ → อยากปล่อยต่อให้คนที่ต้องการจริง
            หรืออยากได้บิบงานที่ปิดรับสมัครไปแล้ว → ไม่รู้จะหาที่ไหน เราจึงสร้าง PloiBib ขึ้นมา
            เพื่อรวมทั้งสองฝั่งให้มาเจอกัน
          </p>
        </div>
      </div>

      <div className="bg-gray-50 rounded-2xl p-5">
        <h3 className="font-bold text-gray-800 mb-3">สิ่งที่ซื้อขายได้</h3>
        <ul className="space-y-2 text-sm text-gray-600">
          <li className="flex gap-2"><span>🎽</span><span>บิบ Road / Trail (พร้อมเสื้อ, เหรียญ, finisher)</span></li>
          <li className="flex gap-2"><span>🏨</span><span>ที่พักใกล้จุดสตาร์ทงานวิ่ง</span></li>
          <li className="flex gap-2"><span>👟</span><span>รองเท้าวิ่งมือสอง / ใหม่</span></li>
          <li className="flex gap-2"><span>🎒</span><span>อุปกรณ์วิ่งทั่วไป (gear)</span></li>
        </ul>
      </div>

      <div className="bg-gradient-to-br from-emerald-50 to-blue-50 rounded-2xl p-5">
        <h3 className="font-bold text-gray-800 mb-2">ทำไมต้อง PloiBib?</h3>
        <ul className="space-y-2 text-sm text-gray-600">
          <li>✓ ระบบ Trust Score ดูประวัติคู่ค้าก่อนตัดสินใจ</li>
          <li>✓ โหมดราคาซ่อน — ราคาเป็นธรรมทั้งสองฝั่ง</li>
          <li>✓ แจ้งเตือนทันทีเมื่อมีบิบงานที่อยากได้</li>
          <li>✓ รองรับนัดรับสินค้าและส่งไปรษณีย์</li>
        </ul>
      </div>
    </>
  )
}

// ─── Section: Posting ────────────────────────────────────────────
function PostingContent() {
  return (
    <>
      <div className="bg-gray-50 rounded-2xl p-5">
        <h2 className="font-bold text-gray-800 mb-3">📝 ขั้นตอนการลงประกาศ</h2>
        <ol className="space-y-3 text-sm text-gray-600">
          <li className="flex gap-3">
            <span className="shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">1</span>
            <span>กดปุ่ม <span className="font-bold text-blue-600">+ ลงขาย</span> ที่หน้าหลัก</span>
          </li>
          <li className="flex gap-3">
            <span className="shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">2</span>
            <span>เลือกหมวด: บิบถนน/บิบเทรล/ที่พัก/รองเท้า/อุปกรณ์</span>
          </li>
          <li className="flex gap-3">
            <span className="shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">3</span>
            <span>เลือกรูปแบบ: <span className="font-medium text-emerald-600">ปล่อยบิบ (ขาย)</span> หรือ <span className="font-medium text-blue-600">ตั้งรับ (ซื้อ)</span></span>
          </li>
          <li className="flex gap-3">
            <span className="shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">4</span>
            <span>กรอกรายละเอียด → อัปโหลดรูป → กดยืนยัน</span>
          </li>
        </ol>
      </div>

      <div className="bg-gray-50 rounded-2xl p-5">
        <h2 className="font-bold text-gray-800 mb-3">✅ เคล็ดลับการเขียนประกาศที่ดี</h2>
        <ul className="space-y-2 text-sm text-gray-600">
          <li>• ใส่รูปบิบจริง (ไม่บิดเบือนเลขบิบ) ช่วยให้คู่ค้าตัดสินใจได้เร็ว</li>
          <li>• ระบุของแถมให้ครบ: เสื้อ, เหรียญ, finisher size, sex บิบ</li>
          <li>• เขียน note สั้นๆ บอกเหตุผลที่ปล่อย เพิ่มความน่าเชื่อถือ</li>
          <li>• เปิด GPS เพื่อให้คนใกล้เคียงเจอประกาศของคุณก่อน</li>
          <li>• ลงราคาที่สมเหตุสมผล (ไม่เกินราคา BIB จริง × 1.3 เท่า)</li>
        </ul>
      </div>

      <div className="bg-gray-50 rounded-2xl p-5">
        <h2 className="font-bold text-gray-800 mb-3">⚠️ ข้อจำกัด</h2>
        <ul className="space-y-2 text-sm text-gray-600">
          <li>• ลงได้สูงสุด <span className="font-bold text-red-500">3 ประกาศต่อวัน</span> ต่อ 1 บัญชี</li>
          <li>• เลขบิบเดียวกันในงาน+ระยะเดียวกันลงซ้ำไม่ได้</li>
          <li>• ห้ามโพสต์เนื้อหาที่ละเมิดสิทธิ์/หลอกลวง — admin มีสิทธิ์ลบประกาศ</li>
        </ul>
      </div>

      <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl p-5 border border-indigo-100">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-2xl">🔒</span>
          <h2 className="font-bold text-gray-800">ราคาซ่อน (Hidden Price) คืออะไร?</h2>
        </div>
        <p className="text-sm text-gray-700 mb-4 leading-relaxed">
          ราคาซ่อนเป็นโหมดเสนอราคาที่ <span className="font-bold">ผู้ขายและผู้ซื้อจะไม่เห็นราคาของอีกฝ่าย</span>
          ระบบจะคำนวณ <span className="font-bold text-indigo-700">ราคาที่เป็นธรรมตรงกลาง</span> ให้เองอัตโนมัติ
        </p>
        <div className="space-y-3">
          <div className="bg-white rounded-xl p-4">
            <div className="text-xs font-bold text-emerald-600 mb-1">📤 ผู้ขาย (ปล่อยบิบ)</div>
            <p className="text-sm text-gray-600">กรอก <span className="font-medium">"ราคาต่ำสุดที่รับได้"</span> เช่น 1,500 บาท → ผู้ซื้อจะไม่เห็นเลขนี้</p>
          </div>
          <div className="bg-white rounded-xl p-4">
            <div className="text-xs font-bold text-blue-600 mb-1">🔍 ผู้ซื้อ (ตั้งรับ)</div>
            <p className="text-sm text-gray-600">กรอก <span className="font-medium">"ราคาสูงสุดที่จ่ายได้"</span> เช่น 2,500 บาท → ผู้ขายจะไม่เห็นเลขนี้</p>
          </div>
          <div className="bg-indigo-100 rounded-xl p-4">
            <div className="text-xs font-bold text-indigo-700 mb-1">⚡ ผลลัพธ์</div>
            <p className="text-sm text-gray-700">
              ถ้า <span className="font-medium">ราคาผู้ซื้อ ≥ ผู้ขาย</span> → match!
              ระบบใช้ <span className="font-bold">ค่าเฉลี่ย ≈ 2,000 บาท</span> เป็นราคาดีล
            </p>
            <p className="text-xs text-gray-500 mt-2">
              ถ้าผู้ซื้อเสนอต่ำกว่าผู้ขาย → ระบบขึ้น "ราคาไม่ตรงกัน" โดยไม่เปิดเผยตัวเลขใดๆ
            </p>
          </div>
        </div>
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
          💡 <span className="font-bold">เปิดใช้งาน:</span> ต้องทำดีลสำเร็จอย่างน้อย 1 ครั้งก่อน เพื่อป้องกัน abuse
        </div>
      </div>
    </>
  )
}

// ─── Section: Membership ─────────────────────────────────────────
function MembershipContent() {
  return (
    <>
      <div className="bg-gray-50 rounded-2xl p-5">
        <h2 className="font-bold text-gray-800 mb-3">🎫 สิทธิ์พื้นฐาน (ทุกบัญชี)</h2>
        <ul className="space-y-2 text-sm text-gray-600">
          <li>✓ ลงประกาศ ปล่อยบิบ / ตั้งรับ ได้สูงสุด 3 ประกาศ/วัน</li>
          <li>✓ ค้นหาและกดสนใจประกาศของผู้อื่น</li>
          <li>✓ แชทกับคู่ค้าหลังจับคู่</li>
          <li>✓ รีวิวคู่ค้าหลังดีลสำเร็จ</li>
          <li>✓ รับ Bib Alert เมื่อมีบิบงานที่ subscribe ไว้</li>
        </ul>
      </div>

      <div className="bg-gradient-to-br from-emerald-50 to-blue-50 rounded-2xl p-5 border border-emerald-100">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-2xl">⭐</span>
          <h2 className="font-bold text-gray-800">Trust Score คืออะไร?</h2>
        </div>
        <p className="text-sm text-gray-700 mb-4 leading-relaxed">
          คะแนนความน่าเชื่อถือที่คำนวณจากประวัติการซื้อขาย แสดงเป็นป้ายข้างชื่อโปรไฟล์
          ช่วยให้ทั้งสองฝ่ายมั่นใจในการทำดีล
        </p>
        <div className="bg-white rounded-xl p-4 mb-4">
          <div className="text-xs font-bold text-gray-700 mb-2">สูตรคำนวณ</div>
          <div className="font-mono text-sm bg-gray-50 rounded-lg p-3 leading-relaxed">
            <div>Score = <span className="text-gray-500">50</span></div>
            <div>+ <span className="text-emerald-600 font-bold">5</span> × ดีลที่สำเร็จ</div>
            <div>− <span className="text-red-500 font-bold">15</span> × ดีลที่ยกเลิก</div>
            <div>− <span className="text-orange-500 font-bold">10</span> × ครั้งที่ไม่ตอบ</div>
          </div>
        </div>
        <div className="space-y-2">
          <div className="bg-white rounded-xl p-4 flex items-start gap-3">
            <span className="w-3 h-3 rounded-full bg-gray-300 mt-1.5 shrink-0" />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-gray-700">ใหม่ (New)</span>
                <span className="text-xs text-gray-400">&lt; 56</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">บัญชีใหม่หรือมีประวัติยกเลิกบ่อย</p>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 flex items-start gap-3 border border-blue-100">
            <span className="w-3 h-3 rounded-full bg-blue-500 mt-1.5 shrink-0" />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-blue-700">Trusted</span>
                <span className="text-xs text-gray-400">56 – 80</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">ผ่านดีลมาแล้ว ~2 ครั้งโดยไม่มีปัญหา</p>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 flex items-start gap-3 border border-emerald-200">
            <span className="w-3 h-3 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-emerald-700">Highly Trusted</span>
                <span className="text-xs text-gray-400">≥ 81</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">ผ่านดีล 7+ ครั้งโดยไม่มี cancel/no-response</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gray-50 rounded-2xl p-5">
        <h2 className="font-bold text-gray-800 mb-3">🔓 สิทธิ์ที่ปลดล็อกตามระดับ</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-400 border-b">
              <th className="text-left pb-2">สิทธิ์</th>
              <th className="text-center pb-2">เงื่อนไข</th>
            </tr>
          </thead>
          <tbody className="text-gray-700">
            <tr className="border-b border-gray-100">
              <td className="py-2.5">โหมดราคาซ่อน 🔒</td>
              <td className="text-center text-xs text-gray-500">ดีลสำเร็จ ≥ 1</td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="py-2.5">ป้าย Trusted แสดงให้คนเห็น</td>
              <td className="text-center text-xs text-blue-600 font-medium">Trusted+</td>
            </tr>
            <tr>
              <td className="py-2.5">ป้าย Highly Trusted (sticky)</td>
              <td className="text-center text-xs text-emerald-600 font-medium">Highly Trusted</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800">
        ⚠️ <span className="font-bold">การ ban:</span> หากมีรายงานการหลอกลวง / ปลอมบิบ /
        ไม่จัดส่งหลังรับเงิน admin จะระงับบัญชีและรีวิว
      </div>
    </>
  )
}

// ─── Section: Privacy ────────────────────────────────────────────
function PrivacyContent() {
  return (
    <>
      <div className="bg-gray-50 rounded-2xl p-5">
        <p className="text-sm text-gray-700 leading-relaxed">
          PloiBib (ปล่อยบิบ) ให้ความสำคัญกับการคุ้มครองข้อมูลส่วนบุคคลของผู้ใช้
          นโยบายฉบับนี้อธิบายว่าเราเก็บข้อมูลอะไร ใช้อย่างไร และคุณมีสิทธิ์อะไรบ้าง
        </p>
        <div className="text-xs text-gray-400 mt-3">
          อัปเดตล่าสุด: {new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      <div className="bg-gray-50 rounded-2xl p-5">
        <h2 className="font-bold text-gray-800 mb-3">📋 ข้อมูลที่เราเก็บ</h2>
        <ul className="space-y-2 text-sm text-gray-600">
          <li>• ชื่อผู้ใช้ อีเมล และรหัสผ่าน (เข้ารหัสแบบ one-way hash)</li>
          <li>• ข้อมูลโปรไฟล์ (รูป, เบอร์โทร, สถานที่นัดหมาย — เฉพาะที่คุณใส่เอง)</li>
          <li>• ประวัติการลงประกาศ การยื่นข้อเสนอ และข้อความแชท</li>
          <li>• พิกัด GPS (เฉพาะตอนคุณกด "เปิดใช้งาน" สำหรับฟีเจอร์ "ใกล้ฉัน")</li>
          <li>• ข้อมูลการใช้งาน (เวลาเข้าใช้, อุปกรณ์, browser)</li>
          <li>• Push subscription (เฉพาะเมื่อกดอนุญาตการแจ้งเตือน)</li>
        </ul>
      </div>

      <div className="bg-gray-50 rounded-2xl p-5">
        <h2 className="font-bold text-gray-800 mb-3">🎯 วัตถุประสงค์การใช้ข้อมูล</h2>
        <ul className="space-y-2 text-sm text-gray-600">
          <li>• ให้บริการแพลตฟอร์ม PloiBib</li>
          <li>• คำนวณ Trust Score และจับคู่ราคาซ่อน</li>
          <li>• ยืนยันตัวตนและป้องกันการใช้งานผิดประเภท</li>
          <li>• ปรับปรุงประสบการณ์ผู้ใช้</li>
          <li>• ส่งการแจ้งเตือนที่เกี่ยวข้อง (เฉพาะถ้าคุณยินยอม)</li>
          <li>• แสดงประกาศใกล้คุณ (เฉพาะเมื่ออนุญาต GPS)</li>
        </ul>
      </div>

      <div className="bg-gray-50 rounded-2xl p-5">
        <h2 className="font-bold text-gray-800 mb-3">🔐 การคุ้มครองข้อมูล</h2>
        <ul className="space-y-2 text-sm text-gray-600">
          <li>• ข้อมูลถูกเก็บในระบบที่มีการเข้ารหัส (TLS in-transit, AES at-rest)</li>
          <li>• ไม่ขายหรือแบ่งปันข้อมูลส่วนตัวให้บุคคลที่สาม</li>
          <li>• จำกัดการเข้าถึงข้อมูลเฉพาะผู้ดูแลระบบที่จำเป็น</li>
          <li>• ตรวจสอบและอัปเดตมาตรการความปลอดภัยอย่างสม่ำเสมอ</li>
          <li>• ใช้ Row Level Security ของ Supabase ป้องกันการเข้าถึงข้อมูลข้ามบัญชี</li>
        </ul>
      </div>

      <div className="bg-gray-50 rounded-2xl p-5">
        <h2 className="font-bold text-gray-800 mb-3">⚖️ สิทธิ์ของคุณ</h2>
        <ul className="space-y-2 text-sm text-gray-600">
          <li>• เข้าถึงและขอสำเนาข้อมูลของตนเอง</li>
          <li>• แก้ไขข้อมูลให้ถูกต้อง (ผ่านหน้าโปรไฟล์)</li>
          <li>• ลบบัญชีและข้อมูลทั้งหมด</li>
          <li>• คัดค้านการประมวลผลข้อมูล</li>
          <li>• ถอนความยินยอมได้ทุกเมื่อ (ปิด GPS / ปิด push notifications)</li>
        </ul>
      </div>

      <div className="bg-blue-50 rounded-2xl p-5 border border-blue-100">
        <h2 className="font-bold text-gray-800 mb-2">📧 ติดต่อเรา</h2>
        <p className="text-sm text-gray-600">
          หากมีคำถามเกี่ยวกับนโยบายฉบับนี้ หรือต้องการใช้สิทธิ์ของคุณ
          สามารถติดต่อได้ผ่านช่องทางที่ระบุไว้ในเว็บไซต์
        </p>
      </div>
    </>
  )
}

// ─── Section: Install ────────────────────────────────────────────
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type Platform = 'android-chrome' | 'ios-safari' | 'desktop' | 'unknown' | 'standalone'

function detectPlatform(): Platform {
  if (typeof window === 'undefined') return 'unknown'
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true
  if (isStandalone) return 'standalone'
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios-safari'
  if (/Android/i.test(ua)) return 'android-chrome'
  return 'desktop'
}

function InstallContent() {
  const [platform, setPlatform] = useState<Platform>('unknown')
  const [hasPrompt, setHasPrompt] = useState(false)
  const [installing, setInstalling] = useState(false)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    setPlatform(detectPlatform())
    setHasPrompt(!!(window as any).__deferredInstallPrompt)

    const onAvail = () => setHasPrompt(true)
    const onInstalled = () => { setInstalled(true); setHasPrompt(false) }
    window.addEventListener('ploibib:install-available', onAvail)
    window.addEventListener('ploibib:installed', onInstalled)
    return () => {
      window.removeEventListener('ploibib:install-available', onAvail)
      window.removeEventListener('ploibib:installed', onInstalled)
    }
  }, [])

  const handleInstall = async () => {
    const prompt = (window as any).__deferredInstallPrompt as BeforeInstallPromptEvent | null
    if (!prompt) return
    setInstalling(true)
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    if (outcome === 'accepted') setInstalled(true)
    ;(window as any).__deferredInstallPrompt = null
    setHasPrompt(false)
    setInstalling(false)
  }

  return (
    <>
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-6 text-white text-center shadow-xl shadow-blue-600/30">
        <div className="w-20 h-20 mx-auto mb-3 rounded-2xl bg-white flex items-center justify-center text-3xl font-extrabold">
          <span className="text-blue-600">P</span><span style={{ color: '#FFB800' }}>B</span>
        </div>
        <h2 className="text-xl font-extrabold mb-1">ติดตั้ง PloiBib</h2>
        <p className="text-sm text-blue-100">เปิดเร็วขึ้น • รับแจ้งเตือน • ใช้แบบเต็มจอ</p>
      </div>

      {(platform === 'standalone' || installed) && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center">
          <div className="text-4xl mb-2">✅</div>
          <h3 className="font-bold text-emerald-700 mb-1">ติดตั้งแล้ว!</h3>
          <p className="text-sm text-emerald-600">PloiBib ถูกเพิ่มลงในเครื่องของคุณเรียบร้อย</p>
        </div>
      )}

      {platform === 'android-chrome' && !installed && (
        <div className="bg-gray-50 rounded-2xl p-5">
          <h3 className="font-bold text-gray-800 mb-3">📱 Android</h3>
          {hasPrompt ? (
            <button
              onClick={handleInstall}
              disabled={installing}
              className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition shadow-sm shadow-blue-600/20 disabled:opacity-50"
            >
              {installing ? 'กำลังติดตั้ง...' : '⬇️  ติดตั้งทันที'}
            </button>
          ) : (
            <div className="text-sm text-gray-600 space-y-2">
              <p>ถ้าปุ่มติดตั้งไม่แสดง ทำตามขั้นตอน:</p>
              <ol className="list-decimal list-inside space-y-1 text-gray-500">
                <li>กดเมนู ⋮ มุมขวาบนของ Chrome</li>
                <li>เลือก <span className="font-medium">"ติดตั้งแอป"</span> หรือ <span className="font-medium">"เพิ่มลงในหน้าจอหลัก"</span></li>
                <li>กด <span className="font-medium">"ติดตั้ง"</span></li>
              </ol>
            </div>
          )}
        </div>
      )}

      {platform === 'ios-safari' && !installed && (
        <div className="bg-gray-50 rounded-2xl p-5">
          <h3 className="font-bold text-gray-800 mb-3">🍎 iPhone / iPad</h3>
          <div className="text-sm text-gray-600 space-y-3">
            <p className="text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs">
              ⚠️ iOS ต้องเปิดด้วย <span className="font-bold">Safari</span> เท่านั้น (ไม่รองรับ Chrome/Firefox บน iOS)
            </p>
            <ol className="space-y-3">
              <li className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">1</span>
                <span>กดปุ่ม <span className="font-medium">"แชร์"</span> ที่แถบด้านล่างของ Safari</span>
              </li>
              <li className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">2</span>
                <span>เลื่อนลงและเลือก <span className="font-medium">"เพิ่มไปยังหน้าจอเริ่มต้น"</span></span>
              </li>
              <li className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">3</span>
                <span>กด <span className="font-medium">"เพิ่ม"</span> มุมขวาบน — ไอคอน PloiBib จะปรากฏที่หน้าจอ</span>
              </li>
            </ol>
          </div>
        </div>
      )}

      {platform === 'desktop' && !installed && (
        <div className="bg-gray-50 rounded-2xl p-5">
          <h3 className="font-bold text-gray-800 mb-3">💻 Desktop</h3>
          {hasPrompt ? (
            <button
              onClick={handleInstall}
              disabled={installing}
              className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition shadow-sm shadow-blue-600/20 disabled:opacity-50"
            >
              {installing ? 'กำลังติดตั้ง...' : '⬇️  ติดตั้งทันที'}
            </button>
          ) : (
            <div className="text-sm text-gray-600 space-y-2">
              <p>มองหาไอคอน <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 rounded text-xs">⬇</span> ที่แถบ URL ของ Chrome/Edge แล้วกดติดตั้ง</p>
              <p className="text-xs text-gray-400">หรือเลือก เมนู ⋮ → "ติดตั้ง PloiBib..."</p>
            </div>
          )}
        </div>
      )}

      <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-5 border border-amber-100">
        <h3 className="font-bold text-gray-800 mb-3">✨ ทำไมต้องติดตั้ง?</h3>
        <ul className="space-y-2 text-sm text-gray-600">
          <li>⚡ เปิดเร็วเหมือนแอปจริง ไม่ต้องเข้าผ่าน browser</li>
          <li>🔔 รับแจ้งเตือนเมื่อมีบิบงานที่ subscribe ไว้</li>
          <li>📱 แสดงผลเต็มจอ ไม่มีแถบ address</li>
          <li>💾 ใช้พื้นที่น้อยกว่าแอปทั่วไป (~100KB)</li>
          <li>🔄 อัปเดตอัตโนมัติเมื่อเปิดใช้งาน</li>
        </ul>
      </div>
    </>
  )
}
