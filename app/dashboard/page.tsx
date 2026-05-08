'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase, Report, Profile } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import StatusBadge from '@/components/StatusBadge'

export default function DashboardPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('semua')

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      if (prof?.role === 'admin') { router.push('/admin/laporan'); return }
      setProfile(prof)
      const { data } = await supabase.from('reports')
        .select('*, categories(*), report_photos(*)')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
      setReports(data || [])
      setLoading(false)
    }
    init()
  }, [router])

  const filtered = filter === 'semua' ? reports : reports.filter(r => r.status === filter)
  const stats = {
    total: reports.length,
    pending: reports.filter(r => r.status === 'pending').length,
    proses: reports.filter(r => r.status === 'proses').length,
    selesai: reports.filter(r => r.status === 'selesai').length,
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-gray-500 text-sm">Memuat data...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar role="mahasiswa" userName={profile?.full_name} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">
              Halo, {profile?.full_name?.split(' ')[0]}! 
            </h1>
            <p className="text-gray-500 mt-0.5 text-sm">Pantau status laporan fasilitas kamu</p>
          </div>
          <Link href="/laporan/baru" className="btn-primary inline-flex items-center gap-2 self-start sm:self-auto">
            <span></span> Buat Laporan Baru
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Laporan', value: stats.total, color: 'bg-primary-600', icon: '📋' },
            { label: 'Menunggu', value: stats.pending, color: 'bg-amber-500', icon: '⏳' },
            { label: 'Diproses', value: stats.proses, color: 'bg-blue-500', icon: '🔧' },
            { label: 'Selesai', value: stats.selesai, color: 'bg-green-500', icon: '✅' },
          ].map(stat => (
            <div key={stat.label} className="card">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 ${stat.color} rounded-xl flex items-center justify-center text-lg shadow-sm`}>
                  {stat.icon}
                </div>
              </div>
              <p className="text-3xl font-extrabold text-gray-900">{stat.value}</p>
              <p className="text-gray-500 text-sm mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2 mb-5 overflow-x-auto pb-1">
          {['semua', 'pending', 'proses', 'selesai'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap ${
                filter === f ? 'bg-primary-600 text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:border-primary-300'
              }`}>
              {f === 'semua' ? 'Semua' : f === 'pending' ? '⏳ Menunggu' : f === 'proses' ? '🔧 Diproses' : '✅ Selesai'}
            </button>
          ))}
        </div>

        {/* Reports List */}
        {filtered.length === 0 ? (
          <div className="card text-center py-16">
            <div className="text-5xl mb-4">📭</div>
            <h3 className="font-bold text-gray-700 text-lg mb-1">Belum ada laporan</h3>
            <p className="text-gray-400 text-sm mb-6">Kamu belum membuat laporan kerusakan fasilitas</p>
            <Link href="/laporan/baru" className="btn-primary inline-flex items-center gap-2">
              Buat Laporan
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(report => (
              <Link key={report.id} href={`/laporan/${report.id}`}>
                <div className="card hover:shadow-md hover:border-primary-100 transition-all duration-200 cursor-pointer group">
                  <div className="flex gap-4">
                    {report.report_photos && report.report_photos.length > 0 ? (
                      <img src={report.report_photos[0].photo_url} alt=""
                        className="w-20 h-20 object-cover rounded-xl flex-shrink-0 group-hover:scale-105 transition-transform" />
                    ) : (
                      <div className="w-20 h-20 bg-primary-50 rounded-xl flex items-center justify-center text-3xl flex-shrink-0">
                        {report.categories?.icon || '🔧'}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-bold text-gray-900 group-hover:text-primary-700 transition-colors truncate">{report.title}</h3>
                        <StatusBadge status={report.status} />
                      </div>
                      <p className="text-gray-500 text-sm mb-2 line-clamp-2">{report.description}</p>
                      <div className="flex items-center gap-3 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          🏷️ {report.categories?.name}
                        </span>
                        <span className="flex items-center gap-1">
                          📍 {report.location_name || 'Lokasi tidak diset'}
                        </span>
                        <span>{new Date(report.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
