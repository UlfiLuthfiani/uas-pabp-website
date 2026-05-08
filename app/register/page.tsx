'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirm: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirm) { setError('Password tidak cocok.'); return }
    if (form.password.length < 6) { setError('Password minimal 6 karakter.'); return }
    setLoading(true); setError('')
    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { full_name: form.full_name } }
    })
    if (error) { setError(error.message); setLoading(false); return }
    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900">
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-16 text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-xl">🏫</div>
          <span className="text-xl font-bold">KampusLapor</span>
        </div>
        <div>
          <h1 className="text-5xl font-extrabold leading-tight mb-6">Bergabung<br />Sekarang</h1>
          <p className="text-primary-200 text-lg leading-relaxed max-w-sm">
            Daftar dan mulai laporkan kerusakan fasilitas kampus dengan mudah.
          </p>
        </div>
        <p className="text-primary-300 text-sm">Gratis untuk seluruh civitas akademik</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 lg:p-10">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-sm">🏫</div>
            <span className="font-bold text-primary-700">KampusLapor</span>
          </div>
          <h2 className="text-2xl font-extrabold text-gray-900 mb-1">Buat akun baru</h2>
          <p className="text-gray-500 mb-8 text-sm">Isi data diri kamu di bawah ini</p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl px-4 py-3 mb-6 text-sm flex items-center gap-2">
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Lengkap</label>
              <input value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})}
                className="input-field" placeholder="Nama lengkap kamu" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email</label>
              <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
                className="input-field" placeholder="email" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
              <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})}
                className="input-field" placeholder="Password Min. 6 karakter" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Konfirmasi Password</label>
              <input type="password" value={form.confirm} onChange={e => setForm({...form, confirm: e.target.value})}
                className="input-field" placeholder="Ulangi password" required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full text-center disabled:opacity-60 mt-2">
              {loading ? 'Mendaftarkan...' : 'Daftar Sekarang'}
            </button>
          </form>

          <p className="text-center text-gray-500 text-sm mt-6">
            Sudah punya akun?{' '}
            <Link href="/login" className="text-primary-600 font-semibold hover:underline">Masuk di sini</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
