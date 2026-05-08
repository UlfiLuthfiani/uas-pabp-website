'use client'
import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase, Category } from '@/lib/supabase'
import Navbar from '@/components/Navbar'

export default function BuatLaporanPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<any>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [form, setForm] = useState({ title: '', description: '', category_id: '', location_name: '' })
  const [photos, setPhotos] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setProfile(prof)
      const { data: cats } = await supabase.from('categories').select('*').order('name')
      setCategories(cats || [])
    }
    init()
  }, [router])

  const processFiles = (files: File[]) => {
    const imageFiles = files.filter(f => f.type.startsWith('image/')).slice(0, 3)
    setPhotos(imageFiles)
    setPreviews(imageFiles.map(f => URL.createObjectURL(f)))
  }

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    processFiles(Array.from(e.target.files || []))
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const files = Array.from(e.dataTransfer.files)
    processFiles(files)
  }

  const removePhoto = (index: number) => {
    const newPhotos = photos.filter((_, i) => i !== index)
    const newPreviews = previews.filter((_, i) => i !== index)
    setPhotos(newPhotos)
    setPreviews(newPreviews)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.category_id) { setError('Pilih kategori kerusakan.'); return }
    setLoading(true); setError('')
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { router.push('/login'); return }

    const { data: report, error: reportError } = await supabase.from('reports').insert({
      user_id: session.user.id,
      category_id: form.category_id,
      title: form.title,
      description: form.description,
      location_name: form.location_name,
      status: 'pending',
    }).select().single()

    if (reportError) { setError('Gagal membuat laporan. Coba lagi.'); setLoading(false); return }

    for (const photo of photos) {
      const ext = photo.name.split('.').pop()
      const filename = `${report.id}/${Date.now()}.${ext}`
      const { data: uploadData } = await supabase.storage.from('foto-laporan').upload(filename, photo)
      if (uploadData) {
        const { data: { publicUrl } } = supabase.storage.from('foto-laporan').getPublicUrl(filename)
        await supabase.from('report_photos').insert({ report_id: report.id, photo_url: publicUrl })
      }
    }

    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar role="mahasiswa" userName={profile?.full_name} />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center gap-3 mb-8">
          <Link href="/dashboard" className="text-gray-400 hover:text-gray-600 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">Buat Laporan Baru</h1>
            <p className="text-gray-500 text-sm mt-0.5">Laporkan kerusakan fasilitas kampus</p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl px-4 py-3 mb-6 text-sm flex items-center gap-2">
            <span>⚠️</span> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Kategori */}
          <div className="card">
            <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">🏷️ Kategori Kerusakan</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {categories.map(cat => (
                <button key={cat.id} type="button"
                  onClick={() => setForm({...form, category_id: cat.id})}
                  className={`p-3 rounded-xl border-2 transition-all text-center ${
                    form.category_id === cat.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-primary-300 bg-white'
                  }`}>
                  <div className="text-2xl mb-1">{cat.icon}</div>
                  <div className={`text-xs font-semibold ${form.category_id === cat.id ? 'text-primary-700' : 'text-gray-600'}`}>
                    {cat.name}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Detail */}
          <div className="card space-y-4">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">📝 Detail Laporan</h2>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Judul Laporan</label>
              <input value={form.title} onChange={e => setForm({...form, title: e.target.value})}
                className="input-field" placeholder="Contoh: AC Gedung A Lantai 3 Tidak Dingin" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Deskripsi Kerusakan</label>
              <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})}
                className="input-field min-h-[120px] resize-none" rows={4}
                placeholder="Jelaskan detail kerusakan yang kamu temukan..." required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">📍 Lokasi</label>
              <input value={form.location_name} onChange={e => setForm({...form, location_name: e.target.value})}
                className="input-field" placeholder="Contoh: Gedung A Lantai 3 Ruang 301" required />
            </div>
          </div>

          {/* Foto - Drag & Drop */}
          <div className="card">
            <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">📷 Foto Kerusakan</h2>
            
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
                isDragging
                  ? 'border-primary-500 bg-primary-50 scale-[1.01]'
                  : 'border-gray-200 hover:border-primary-400 hover:bg-primary-50'
              }`}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoChange}
                className="hidden"
              />
              <div className="text-4xl mb-2">{isDragging ? '📂' : '📁'}</div>
              <p className="font-semibold text-gray-600 text-sm">
                {isDragging ? 'Lepaskan file di sini...' : 'Drag & drop foto atau klik untuk upload'}
              </p>
              <p className="text-gray-400 text-xs mt-1">Maksimal 3 foto (JPG, PNG)</p>
            </div>

            {previews.length > 0 && (
              <div className="flex gap-3 mt-4 overflow-x-auto pb-1">
                {previews.map((p, i) => (
                  <div key={i} className="relative flex-shrink-0">
                    <img src={p} alt="" className="w-24 h-24 object-cover rounded-xl border-2 border-primary-100" />
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center hover:bg-red-600 transition-colors">
                      ✕
                    </button>
                  </div>
                ))}
                {previews.length < 3 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-24 h-24 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center text-gray-400 hover:border-primary-400 hover:text-primary-500 transition-all flex-shrink-0">
                    <span className="text-2xl">+</span>
                    <span className="text-xs mt-1">Tambah</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full text-center disabled:opacity-60">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                Mengirim laporan...
              </span>
            ) : '🚀 Kirim Laporan'}
          </button>
        </form>
      </div>
    </div>
  )
}