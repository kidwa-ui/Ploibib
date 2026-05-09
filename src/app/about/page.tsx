import type { Metadata } from 'next'
import Header from '@/components/Header'

export const metadata: Metadata = {
  title: 'เกี่ยวกับ PloiBib | PloiBib',
  description: 'แพลตฟอร์มซื้อขายบิบ ที่พัก อุปกรณ์วิ่ง สำหรับนักวิ่งไทย',
}

export default function AboutPage() {
  return (
    <div className="pb-24">
      <Header title="เกี่ยวกับ PloiBib" showBack />

      <div className="p-4 space-y-4">
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="text-center mb-5">
            <div className="text-5xl mb-2">🏃</div>
            <h2 className="text-2xl font-extrabold tracking-tight">
              <span>Ploi</span><span style={{ color: '#FFB800' }}>Bib</span>
            </h2>
            <p className="text-sm text-gray-400 mt-1">ตลาดนักวิ่ง — ซื้อขายอย่างปลอดภัย</p>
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

        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-gray-800 mb-3">สิ่งที่ซื้อขายได้</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex gap-2"><span>🎽</span><span>บิบ Road / Trail (พร้อมเสื้อ, เหรียญ, finisher)</span></li>
            <li className="flex gap-2"><span>🏨</span><span>ที่พักใกล้จุดสตาร์ทงานวิ่ง</span></li>
            <li className="flex gap-2"><span>👟</span><span>รองเท้าวิ่งมือสอง / ใหม่</span></li>
            <li className="flex gap-2"><span>🎒</span><span>อุปกรณ์วิ่งทั่วไป (gear)</span></li>
          </ul>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-5">
          <h3 className="font-bold text-gray-800 mb-2">ทำไมต้อง PloiBib?</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>✓ ระบบ Trust Score ดูประวัติคู่ค้าก่อนตัดสินใจ</li>
            <li>✓ โหมดราคาซ่อน — ราคาเป็นธรรมทั้งสองฝั่ง</li>
            <li>✓ แจ้งเตือนทันทีเมื่อมีบิบงานที่อยากได้</li>
            <li>✓ รองรับนัดรับสินค้าและส่งไปรษณีย์</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
