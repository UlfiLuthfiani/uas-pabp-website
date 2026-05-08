'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase, Report } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import StatusBadge from '@/components/StatusBadge'

export default function AdminLaporanDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [profile, setProfile] = useState<any>(null)
  const [report, setReport] = useState<Report | null>(null)
  const [loading, setLoading] = useState(true)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null)

  const fetchReport = async () => {
    // FIXED: ambil report tanpa join profiles
    const { data } = await supabase.from('reports')
      .select('*, categories(*), report_photos(*), comments(*)')
      .eq('id', params.id).single()

    if (!data) { setReport(null); return }

    // Ambil profile pelapor
    const { data: reporterProfile } = await supabase
      .from('profiles').select('*').eq('id', data.user_id).single()

    // Ambil profiles untuk setiap comment
    let commentsWithProfiles = []
    if (data.comments && data.comments.length > 0) {
      const commentUserIds = [...new Set(data.comments.map((c: any) => c.user_id))] as string[]
      const { data: commentProfiles } = await supabase
        .from('profiles').select('*').in('id', commentUserIds)
      const profileMap = Object.fromEntries((commentProfiles || []).map((p: any) => [p.id, p]))
      commentsWithProfiles = data.comments.map((c: any) => ({
        ...c,
        profiles: profileMap[c.user_id] || null
      }))
    }


    const adminNoteComment = (data as any).admin_note ? [{
      id: 'admin_note',
      content: (data as any).admin_note,
      created_at: data.updated_at,
      profiles: { full_name: 'Admin (Mobile)', role: 'admin' }
    }] : []

    setReport({
      ...data,
      profiles: reporterProfile || null,
      comments: [...adminNoteComment, ...commentsWithProfiles]
    })
  }

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      if (prof?.role !== 'admin') { router.push('/dashboard'); return }
      setProfile(prof)
      await fetchReport()
      setLoading(false)
    }
    init()
  }, [params.id, router])

  const updateStatus = async (status: 'pending' | 'proses' | 'selesai') => {
    await supabase.from('reports').update({ status, updated_at: new Date().toISOString() }).eq('id', params.id)
    await fetchReport()
  }

  const sendComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim()) return
    setSubmitting(true)
    const { data: { session } } = await supabase.auth.getSession()
    await supabase.from('comments').insert({ report_id: params.id, user_id: session!.user.id, content: comment })
    setComment('')
    await fetchReport()
    setSubmitting(false)
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
    </div>
  )

  if (!report) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="text-5xl mb-3">😕</div>
        <p className="text-gray-600 font-semibold">Laporan tidak ditemukan</p>
        <Link href="/admin/laporan" className="btn-primary inline-block mt-4">Kembali</Link>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar role="admin" userName={profile?.full_name} />

      {selectedPhoto && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setSelectedPhoto(null)}>
          <img src={selectedPhoto} alt="" className="max-w-full max-h-full rounded-xl object-contain" />
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between gap-3 mb-8">
          <div className="flex items-center gap-3">
            <Link href="/admin/laporan" className="text-gray-400 hover:text-gray-600 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <h1 className="text-xl font-extrabold text-gray-900">Detail Laporan</h1>
          </div>
          <StatusBadge status={report.status} />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Report info */}
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xl">{report.categories?.icon}</span>
                <span className="text-xs font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">{report.categories?.name}</span>
              </div>
              <h2 className="text-xl font-extrabold text-gray-900 mb-3">{report.title}</h2>
              <p className="text-gray-600 leading-relaxed mb-4">{report.description}</p>
              <div className="flex flex-wrap gap-4 text-sm text-gray-500 pt-4 border-t border-gray-100">
                <span className="flex items-center gap-1.5">📍 {report.location_name || '-'}</span>
                <span className="flex items-center gap-1.5">📅 {new Date(report.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              </div>
            </div>

            {/* Photos */}
            {report.report_photos && report.report_photos.length > 0 && (
              <div className="card">
                <h2 className="font-bold text-gray-900 mb-4">📷 Foto Kerusakan</h2>
                <div className="grid grid-cols-3 gap-3">
                  {report.report_photos.map(photo => (
                    <img key={photo.id} src={photo.photo_url} alt=""
                      className="w-full aspect-square object-cover rounded-xl cursor-pointer hover:opacity-90 hover:scale-105 transition-all"
                      onClick={() => setSelectedPhoto(photo.photo_url)} />
                  ))}
                </div>
              </div>
            )}

            {/* Comments */}
            <div className="card">
              <h2 className="font-bold text-gray-900 mb-4">💬 Komentar & Update</h2>
              <div className="space-y-3 mb-4 max-h-80 overflow-y-auto">
                {!report.comments || report.comments.length === 0 ? (
                  <div className="text-center py-6">
                    <div className="text-3xl mb-2">💬</div>
                    <p className="text-gray-400 text-sm">Belum ada komentar</p>
                  </div>
                ) : report.comments.map((c: any) => (
                  <div key={c.id} className={`p-3 rounded-xl ${c.profiles?.role === 'admin' ? 'bg-primary-50 border border-primary-100' : 'bg-gray-50'}`}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${c.profiles?.role === 'admin' ? 'bg-primary-600 text-white' : 'bg-gray-300 text-gray-600'}`}>
                        {c.profiles?.full_name?.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-xs font-bold text-gray-800">{c.profiles?.full_name}</span>
                      {c.profiles?.role === 'admin' && <span className="text-xs bg-primary-100 text-primary-700 font-bold px-1.5 py-0.5 rounded-full">Admin</span>}
                      <span className="text-xs text-gray-400 ml-auto">{new Date(c.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-gray-700 text-sm">{c.content}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={sendComment} className="flex gap-2">
                <input value={comment} onChange={e => setComment(e.target.value)}
                  className="input-field flex-1 py-2.5 text-sm" placeholder="Tulis update untuk pelapor..." />
                <button type="submit" disabled={submitting || !comment.trim()} className="btn-primary px-4 py-2.5 disabled:opacity-60">
                  {submitting ? '...' : 'Kirim'}
                </button>
              </form>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Pelapor */}
            <div className="card">
              <h2 className="font-bold text-gray-900 mb-4">👤 Pelapor</h2>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-bold">
                  {(report.profiles as any)?.full_name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{(report.profiles as any)?.full_name}</p>
                  <p className="text-gray-400 text-xs">Mahasiswa</p>
                </div>
              </div>
            </div>

            {/* Update Status */}
            <div className="card">
              <h2 className="font-bold text-gray-900 mb-4">🔄 Update Status</h2>
              <div className="space-y-2">
                {[
                  { value: 'pending', label: '⏳ Menunggu', desc: 'Laporan baru masuk' },
                  { value: 'proses', label: '🔧 Diproses', desc: 'Sedang ditindaklanjuti' },
                  { value: 'selesai', label: '✅ Selesai', desc: 'Kerusakan sudah diperbaiki' },
                ].map(s => (
                  <button key={s.value} onClick={() => updateStatus(s.value as any)}
                    className={`w-full p-3 rounded-xl border-2 text-left transition-all ${
                      report.status === s.value
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-primary-300 bg-white'
                    }`}>
                    <p className={`text-sm font-bold ${report.status === s.value ? 'text-primary-700' : 'text-gray-700'}`}>{s.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{s.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
