import type { Metadata } from 'next'
import Header from '@/components/Header'

export const metadata: Metadata = {
  title: 'คำแนะนำการโพสต์ | PloiBib',
  description: 'วิธีลงประกาศ ปล่อยบิบ ตั้งรับ และโหมดราคาซ่อน',
}

export default function PostingGuidePage() {
  return (
    <div className="pb-24">
      <Header title="คำแนะนำการโพสต์" showBack />

      <div className="p-4 space-y-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm">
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

        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <h2 className="font-bold text-gray-800 mb-3">✅ เคล็ดลับการเขียนประกาศที่ดี</h2>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>• ใส่รูปบิบจริง (ไม่บิดเบือนเลขบิบ) ช่วยให้คู่ค้าตัดสินใจได้เร็ว</li>
            <li>• ระบุของแถมให้ครบ: เสื้อ, เหรียญ, finisher size, sex บิบ</li>
            <li>• เขียน note สั้นๆ บอกเหตุผลที่ปล่อย เพิ่มความน่าเชื่อถือ</li>
            <li>• เปิด GPS เพื่อให้คนใกล้เคียงเจอประกาศของคุณก่อน</li>
            <li>• ลงราคาที่สมเหตุสมผล (ไม่เกินราคา BIB จริง × 1.3 เท่า)</li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <h2 className="font-bold text-gray-800 mb-3">⚠️ ข้อจำกัด</h2>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>• ลงได้สูงสุด <span className="font-bold text-red-500">3 ประกาศต่อวัน</span> ต่อ 1 บัญชี</li>
            <li>• เลขบิบเดียวกันในงาน+ระยะเดียวกันลงซ้ำไม่ได้</li>
            <li>• ห้ามโพสต์เนื้อหาที่ละเมิดสิทธิ์/หลอกลวง — admin มีสิทธิ์ลบประกาศ</li>
          </ul>
        </div>

        {/* Hidden price explainer */}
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
      </div>
    </div>
  )
}
