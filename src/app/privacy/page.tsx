import type { Metadata } from 'next'
import Header from '@/components/Header'

export const metadata: Metadata = {
  title: 'นโยบายข้อมูลส่วนบุคคล | PloiBib',
  description: 'นโยบายการเก็บและใช้ข้อมูลส่วนบุคคลของ PloiBib',
}

export default function PrivacyPage() {
  return (
    <div className="pb-24">
      <Header title="นโยบายข้อมูลส่วนบุคคล" showBack />

      <div className="p-4 space-y-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <p className="text-sm text-gray-700 leading-relaxed">
            PloiBib (ปล่อยบิบ) ให้ความสำคัญกับการคุ้มครองข้อมูลส่วนบุคคลของผู้ใช้
            นโยบายฉบับนี้อธิบายว่าเราเก็บข้อมูลอะไร ใช้อย่างไร และคุณมีสิทธิ์อะไรบ้าง
          </p>
          <div className="text-xs text-gray-400 mt-3">
            อัปเดตล่าสุด: {new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm">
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

        <div className="bg-white rounded-2xl p-5 shadow-sm">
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

        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <h2 className="font-bold text-gray-800 mb-3">🔐 การคุ้มครองข้อมูล</h2>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>• ข้อมูลถูกเก็บในระบบที่มีการเข้ารหัส (TLS in-transit, AES at-rest)</li>
            <li>• ไม่ขายหรือแบ่งปันข้อมูลส่วนตัวให้บุคคลที่สาม</li>
            <li>• จำกัดการเข้าถึงข้อมูลเฉพาะผู้ดูแลระบบที่จำเป็น</li>
            <li>• ตรวจสอบและอัปเดตมาตรการความปลอดภัยอย่างสม่ำเสมอ</li>
            <li>• ใช้ Row Level Security ของ Supabase ป้องกันการเข้าถึงข้อมูลข้ามบัญชี</li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm">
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
      </div>
    </div>
  )
}
