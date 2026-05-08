'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase, Report } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import StatusBadge from '@/components/StatusBadge'

export default function LaporanDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [profile, setProfile] = useState<any>(null)
  const [report, setReport] = useState<Report | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null)

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setProfile(prof)

      const { data } = await supabase.from('reports')
        .select('*, categories(*), report_photos(*), comments(*)')
        .eq('id', params.id).single()

      if (!data) { setReport(null); setLoading(false); return }

      let commentsWithProfiles: any[] = []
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

      setReport({ ...data, comments: [...adminNoteComment, ...commentsWithProfiles] })
      setLoading(false)
    }
    init()
  }, [params.id, router])

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
    </div>
  )

  if (!report) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <p className="text-gray-600 font-semibold">Laporan tidak ditemukan</p>
        <Link href="/dashboard" className="btn-primary inline-block mt-4">Kembali</Link>
      </div>
    </div>
  )

  const statusSteps = ['pending', 'proses', 'selesai']
  const currentStep = statusSteps.indexOf(report.status)

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar role={profile?.role} userName={profile?.full_name} />

      {selectedPhoto && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setSelectedPhoto(null)}>
          <img src={selectedPhoto} alt="" className="max-w-full max-h-full rounded-xl object-contain" />
        </div>
      )}

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center gap-3 mb-8">
          <Link href="/dashboard" className="text-gray-400 hover:text-gray-600 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </Link>
          <h1 className="text-xl font-extrabold text-gray-900">Detail Laporan</h1>
        </div>

        <div className="card mb-6">
          <h2 className="font-bold text-gray-900 mb-4">Status Laporan</h2>
          <div className="flex items-center justify-between">
            {['Menunggu', 'Diproses', 'Selesai'].map((step, i) => (
              <div key={step} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                    i <= currentStep ? 'bg-primary-600 text-white shadow-md' : 'bg-gray-100 text-gray-400'
                  }`}>
                    {i < currentStep ? '✓' : i === 0 ? '⏳' : i === 1 ? '🔧' : '✅'}
                  </div>
                  <span className={`text-xs font-semibold mt-2 ${i <= currentStep ? 'text-primary-700' : 'text-gray-400'}`}>{step}</span>
                </div>
                {i < 2 && <div className={`h-1 flex-1 mx-2 rounded-full transition-all ${i < currentStep ? 'bg-primary-500' : 'bg-gray-200'}`} />}
              </div>
            ))}
          </div>
        </div>

        <div className="card mb-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xl">{report.categories?.icon}</span>
                <span className="text-xs font-semibold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">{report.categories?.name}</span>
              </div>
              <h2 className="text-xl font-extrabold text-gray-900">{report.title}</h2>
            </div>
            <StatusBadge status={report.status} />
          </div>
          <p className="text-gray-600 leading-relaxed mb-4">{report.description}</p>
          <div className="flex flex-wrap gap-4 text-sm text-gray-500 pt-4 border-t border-gray-100">
            <span className="flex items-center gap-1.5">📍 {report.location_name || 'Lokasi tidak diset'}</span>
            <span className="flex items-center gap-1.5">📅 {new Date(report.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          </div>
        </div>

        {report.report_photos && report.report_photos.length > 0 && (
          <div className="card mb-6">
            <h2 className="font-bold text-gray-900 mb-4">Foto Kerusakan</h2>
            <div className="grid grid-cols-3 gap-3">
              {report.report_photos.map((photo) => (
                <img key={photo.id} src={photo.photo_url} alt=""
                  className="w-full aspect-square object-cover rounded-xl cursor-pointer hover:opacity-90 hover:scale-105 transition-all"
                  onClick={() => setSelectedPhoto(photo.photo_url)} />
              ))}
            </div>
          </div>
        )}

        <div className="card">
          <h2 className="font-bold text-gray-900 mb-4"> Update dari Admin</h2>
          {!report.comments || report.comments.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-2">📭</div>
              <p className="text-gray-400 text-sm">Belum ada update dari admin</p>
            </div>
          ) : (
            <div className="space-y-4">
              {(report.comments as any[]).map((comment) => (
                <div key={comment.id} className={`p-4 rounded-xl ${comment.profiles?.role === 'admin' ? 'bg-primary-50 border border-primary-100' : 'bg-gray-50'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${comment.profiles?.role === 'admin' ? 'bg-primary-600 text-white' : 'bg-gray-300 text-gray-600'}`}>
                      {comment.profiles?.full_name?.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-semibold text-sm text-gray-800">{comment.profiles?.full_name}</span>
                    {comment.profiles?.role === 'admin' && (
                      <span className="text-xs bg-primary-100 text-primary-700 font-bold px-2 py-0.5 rounded-full">Admin</span>
                    )}
                    <span className="text-xs text-gray-400 ml-auto">
                      {new Date(comment.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-gray-700 text-sm">{comment.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}