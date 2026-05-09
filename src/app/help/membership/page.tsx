import type { Metadata } from 'next'
import Header from '@/components/Header'

export const metadata: Metadata = {
  title: 'สิทธิ์การใช้งานของสมาชิก | PloiBib',
  description: 'ระดับ Trust Score และสิทธิ์ที่ปลดล็อกตามระดับ',
}

export default function MembershipPage() {
  return (
    <div className="pb-24">
      <Header title="สิทธิ์ของสมาชิก" showBack />

      <div className="p-4 space-y-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <h2 className="font-bold text-gray-800 mb-3">🎫 สิทธิ์พื้นฐาน (ทุกบัญชี)</h2>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>✓ ลงประกาศ ปล่อยบิบ / ตั้งรับ ได้สูงสุด 3 ประกาศ/วัน</li>
            <li>✓ ค้นหาและกดสนใจประกาศของผู้อื่น</li>
            <li>✓ แชทกับคู่ค้าหลังจับคู่</li>
            <li>✓ รีวิวคู่ค้าหลังดีลสำเร็จ</li>
            <li>✓ รับ Bib Alert เมื่อมีบิบงานที่ subscribe ไว้</li>
          </ul>
        </div>

        {/* Trust Score */}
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

        {/* Unlocks */}
        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <h2 className="font-bold text-gray-800 mb-3">🔓 สิทธิ์ที่ปลดล็อกตามระดับ</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-400 border-b">
                <th className="text-left pb-2">สิทธิ์</th>
                <th className="text-center pb-2">เงื่อนไข</th>
              </tr>
            </thead>
            <tbody className="text-gray-700">
              <tr className="border-b border-gray-50">
                <td className="py-2.5">โหมดราคาซ่อน 🔒</td>
                <td className="text-center text-xs text-gray-500">ดีลสำเร็จ ≥ 1</td>
              </tr>
              <tr className="border-b border-gray-50">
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
      </div>
    </div>
  )
}
