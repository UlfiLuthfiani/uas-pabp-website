'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { supabase, Report, Profile } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import StatusBadge from '@/components/StatusBadge'

export default function AdminLaporanPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('semua')
  const [filterCategory, setFilterCategory] = useState('semua')
  const [categories, setCategories] = useState<any[]>([])

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      if (prof?.role !== 'admin') { router.push('/dashboard'); return }
      setProfile(prof)

      // FIXED: ambil reports tanpa join profiles
      const { data } = await supabase.from('reports')
        .select('*, categories(*), report_photos(*)')
        .order('created_at', { ascending: false })

      // FIXED: ambil profiles terpisah lalu gabungkan
      if (data && data.length > 0) {
        const userIds = [...new Set(data.map((r: any) => r.user_id))] as string[]
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('*')
          .in('id', userIds)
        const profileMap = Object.fromEntries((profilesData || []).map((p: any) => [p.id, p]))
        const reportsWithProfiles = data.map((r: any) => ({
          ...r,
          profiles: profileMap[r.user_id] || null
        }))
        setReports(reportsWithProfiles)
      } else {
        setReports([])
      }

      const { data: cats } = await supabase.from('categories').select('*').order('name')
      setCategories(cats || [])
      setLoading(false)
    }
    init()
  }, [router])

  const filtered = reports.filter(r => {
    if (filterStatus !== 'semua' && r.status !== filterStatus) return false
    if (filterCategory !== 'semua' && r.category_id !== filterCategory) return false
    return true
  })

  const stats = {
    total: reports.length,
    pending: reports.filter(r => r.status === 'pending').length,
    proses: reports.filter(r => r.status === 'proses').length,
    selesai: reports.filter(r => r.status === 'selesai').length,
  }

  const pieData = [
    { name: 'Menunggu', value: stats.pending, color: '#f59e0b' },
    { name: 'Diproses', value: stats.proses, color: '#3b82f6' },
    { name: 'Selesai', value: stats.selesai, color: '#22c55e' },
  ].filter(d => d.value > 0)

  const barData = categories.map(cat => ({
    name: cat.icon + ' ' + cat.name.split(' ')[0],
    jumlah: reports.filter(r => r.category_id === cat.id).length,
  })).filter(d => d.jumlah > 0)

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar role="admin" userName={profile?.full_name} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-extrabold text-gray-900">Dashboard Admin</h1>
          <p className="text-gray-500 text-sm mt-0.5">Monitor dan kelola semua laporan kerusakan fasilitas</p>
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
              <div className={`w-10 h-10 ${stat.color} rounded-xl flex items-center justify-center text-lg shadow-sm mb-3`}>{stat.icon}</div>
              <p className="text-3xl font-extrabold text-gray-900">{stat.value}</p>
              <p className="text-gray-500 text-sm mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Charts */}
        {reports.length > 0 && (
          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            <div className="card">
              <h2 className="font-bold text-gray-900 mb-4">📊 Status Laporan</h2>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value">
                    {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(value) => [value, 'Laporan']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h2 className="font-bold text-gray-900 mb-4">📈 Laporan per Kategori</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={barData} margin={{ left: -20 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => [value, 'Laporan']} />
                  <Bar dataKey="jumlah" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-5">
          <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1">
            {['semua', 'pending', 'proses', 'selesai'].map(f => (
              <button key={f} onClick={() => setFilterStatus(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterStatus === f ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-50'
                }`}>
                {f === 'semua' ? 'Semua Status' : f === 'pending' ? '⏳ Menunggu' : f === 'proses' ? '🔧 Diproses' : '✅ Selesai'}
              </button>
            ))}
          </div>
          <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
            className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-400">
            <option value="semua">Semua Kategori</option>
            {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>)}
          </select>
        </div>

        {/* Table */}
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Laporan', 'Pelapor', 'Kategori', 'Lokasi', 'Status', 'Tanggal', ''].map(h => (
                    <th key={h} className="px-5 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="px-5 py-16 text-center text-gray-400">Tidak ada laporan ditemukan</td></tr>
                ) : filtered.map(report => (
                  <tr key={report.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900 text-sm max-w-[200px] truncate">{report.title}</p>
                      <p className="text-gray-400 text-xs mt-0.5 max-w-[200px] truncate">{report.description}</p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 text-xs font-bold">
                          {(report.profiles as any)?.full_name?.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm text-gray-700 font-medium">{(report.profiles as any)?.full_name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm">{report.categories?.icon} {report.categories?.name}</span>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-500 max-w-[120px] truncate">{report.location_name || '-'}</td>
                    <td className="px-5 py-4"><StatusBadge status={report.status} /></td>
                    <td className="px-5 py-4 text-xs text-gray-400">
                      {new Date(report.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-5 py-4">
                      <Link href={`/admin/laporan/${report.id}`}
                        className="text-primary-600 hover:text-primary-800 text-xs font-bold hover:underline whitespace-nowrap">
                        Lihat Detail →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
