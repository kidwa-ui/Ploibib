'use client'

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase-client'
import Header from '@/components/Header'
import PushNotificationBanner from '@/components/PushNotificationBanner'

export default function LoginWrapper() {
  return (
    <Suspense fallback={<div className="pb-24"><Header title="เข้าสู่ระบบ" showBack /><div className="p-4 text-center py-16 text-gray-400">กำลังโหลด...</div></div>}>
      <LoginPage />
    </Suspense>
  )
}

function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  // Only allow same-site paths — a full URL here would be an open redirect
  const rawRedirect = searchParams.get('redirect') || '/'
  const redirect = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/'

  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const supabase = createClient()

  const handleLogin = async () => {
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    setSuccess(true)
    setTimeout(() => { window.location.href = redirect }, 1000)
  }

  const handleRegister = async () => {
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { display_name: name || email.split('@')[0] } },
    })
    if (error) { setError(error.message); setLoading(false); return }
    const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
    if (!loginError) {
      setSuccess(true)
      setTimeout(() => { window.location.href = redirect }, 1000)
    } else {
      // Auto-login fails when "Confirm email" is enabled in Supabase —
      // without this message the user is stuck on a silent screen
      setError('สมัครสำเร็จแล้ว! กรุณากดยืนยันในอีเมลของคุณ แล้วกลับมาเข้าสู่ระบบอีกครั้ง')
      setTab('login')
    }
    setLoading(false)
  }

  // Success screen
  if (success) {
    return (
      <div className="pb-24">
        <Header title="เข้าสู่ระบบ" />
        <div className="p-4 flex flex-col items-center justify-center min-h-[60vh]">
          <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mb-4 animate-bounce">
            <svg className="w-10 h-10 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-1">เข้าสู่ระบบสำเร็จ!</h2>
          <p className="text-gray-400 text-sm">กำลังพาไป...</p>
        </div>
        <PushNotificationBanner />
      </div>
    )
  }

  return (
    <div className="pb-24">
      <Header title="เข้าสู่ระบบ" showBack />
      <div className="p-4 space-y-4">
        <div className="text-center py-6">
          <div className="text-5xl mb-3">🏃</div>
          <h2 className="text-xl font-bold text-gray-800">PloiBib | ปล่อยบิบ</h2>
          <p className="text-sm text-gray-400 mt-1">หาคนรับบิบแทน อย่างปลอดภัยกว่าเดิม</p>
        </div>

        <div className="flex bg-gray-100 rounded-xl p-1">
          {[{ v: 'login' as const, l: 'เข้าสู่ระบบ' }, { v: 'register' as const, l: 'สมัครสมาชิก' }].map(t =>
            <button key={t.v} onClick={() => { setTab(t.v); setError('') }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${tab === t.v ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>{t.l}</button>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm space-y-4">
          {tab === 'register' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อที่แสดง</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="ชื่อของคุณ" className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">อีเมล</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">รหัสผ่าน</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="อย่างน้อย 6 ตัวอักษร" className="w-full p-3 border border-gray-200 rounded-xl text-sm"
              onKeyDown={e => e.key === 'Enter' && (tab === 'login' ? handleLogin() : handleRegister())} />
          </div>

          {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-xl">{error}</div>}

          <button onClick={tab === 'login' ? handleLogin : handleRegister} disabled={loading || !email || !password}
            className="w-full py-3.5 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm shadow-blue-600/20 disabled:opacity-50">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                กำลังดำเนินการ...
              </span>
            ) : tab === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
          </button>
        </div>
      </div>
    </div>
  )
}
