'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError('Email atau password salah.'); setLoading(false); return }
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single()
    if (profile?.role === 'admin') router.push('/admin/laporan')
    else router.push('/dashboard')
  }

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900">
      {/* Left branding */}
      <div className="hidden lg:flex flex-col justify-center gap-8 w-1/2 p-16 text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-xl backdrop-blur-sm">🏫</div>
          <span className="text-xl font-bold">KampusLapor</span>
        </div>
        <div>
          <h1 className="text-5xl font-extrabold leading-tight mb-6">
            Laporkan<br />Fasilitas<br />Rusak.
          </h1>
          <p className="text-primary-200 text-lg leading-relaxed max-w-sm">
            Platform pelaporan kerusakan fasilitas kampus yang cepat, mudah, dan terorganisir.
          </p>
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 lg:p-10">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-sm">🏫</div>
            <span className="font-bold text-primary-700">KampusLapor</span>
          </div>
          <h2 className="text-2xl font-extrabold text-gray-900 mb-1">Selamat datang!</h2>
          <p className="text-gray-500 mb-8 text-sm">Masuk untuk melanjutkan</p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl px-4 py-3 mb-6 text-sm flex items-center gap-2">
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                className="input-field" placeholder="email" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                className="input-field" placeholder="password" required />
            </div>
            <button type="submit" disabled={loading}
              className="btn-primary w-full text-center disabled:opacity-60 disabled:cursor-not-allowed mt-2">
              {loading ? 'Memuat...' : 'Masuk'}
            </button>
          </form>

          <p className="text-center text-gray-500 text-sm mt-6">
            Belum punya akun?{' '}
            <Link href="/register" className="text-primary-600 font-semibold hover:underline">Daftar sekarang</Link>
          </p>
        </div>
      </div>
    </div>
  )
}