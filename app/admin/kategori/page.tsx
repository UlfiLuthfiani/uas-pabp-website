'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase, Category } from '@/lib/supabase'
import Navbar from '@/components/Navbar'

export default function AdminKategoriPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<any>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ name: '', icon: '' })
  const [adding, setAdding] = useState(false)
  const [showForm, setShowForm] = useState(false)

  const fetchCategories = async () => {
    const { data } = await supabase.from('categories').select('*').order('name')
    setCategories(data || [])
  }

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      if (prof?.role !== 'admin') { router.push('/dashboard'); return }
      setProfile(prof)
      await fetchCategories()
      setLoading(false)
    }
    init()
  }, [router])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setAdding(true)
    await supabase.from('categories').insert({ name: form.name, icon: form.icon || '🔧' })
    setForm({ name: '', icon: '' })
    setShowForm(false)
    await fetchCategories()
    setAdding(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus kategori ini?')) return
    await supabase.from('categories').delete().eq('id', id)
    await fetchCategories()
  }

  const ICONS = ['⚡', '🚽', '❄️', '🪑', '📶', '🧹', '🔧', '🚪', '💡', '🏗️', '🖥️', '🔥', '💧', '🪟', '📺']

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar role="admin" userName={profile?.full_name} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">Manajemen Kategori</h1>
            <p className="text-gray-500 text-sm mt-0.5">Kelola kategori kerusakan fasilitas</p>
          </div>
          <button onClick={() => setShowForm(!showForm)} className="btn-primary inline-flex items-center gap-2">
            {showForm ? '✕ Batal' : 'Tambah Kategori'}
          </button>
        </div>

        {showForm && (
          <div className="card mb-6 border-2 border-primary-100">
            <h2 className="font-bold text-gray-900 mb-4">Tambah Kategori Baru</h2>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Kategori</label>
                <input value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                  className="input-field" placeholder="Contoh: Lift & Eskalator" required />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Pilih Icon</label>
                <div className="flex flex-wrap gap-2">
                  {ICONS.map(icon => (
                    <button key={icon} type="button" onClick={() => setForm({...form, icon})}
                      className={`w-10 h-10 rounded-xl text-xl transition-all ${
                        form.icon === icon ? 'bg-primary-100 border-2 border-primary-500 scale-110' : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                      }`}>
                      {icon}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3">
                <button type="submit" disabled={adding} className="btn-primary disabled:opacity-60">
                  {adding ? 'Menyimpan...' : 'Simpan Kategori'}
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Batal</button>
              </div>
            </form>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          {categories.map(cat => (
            <div key={cat.id} className="card flex items-center justify-between group hover:border-primary-100 hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center text-2xl">{cat.icon}</div>
                <span className="font-semibold text-gray-900">{cat.name}</span>
              </div>
              <button onClick={() => handleDelete(cat.id)}
                className="text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 p-1">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        {categories.length === 0 && (
          <div className="card text-center py-16">
            <div className="text-5xl mb-3">🏷️</div>
            <p className="text-gray-600 font-semibold">Belum ada kategori</p>
            <p className="text-gray-400 text-sm mt-1">Tambahkan kategori kerusakan di atas</p>
          </div>
        )}
      </div>
    </div>
  )
}
