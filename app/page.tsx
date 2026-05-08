'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function Home() {
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.replace('/login')
        return
      }
      supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single()
        .then(({ data }) => {
          if (data?.role === 'admin') router.replace('/admin/laporan')
          else router.replace('/dashboard')
        })
    })

    // Register service worker for PWA
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(console.error)
    }
  }, [router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-white">
      <div className="flex flex-col items-center gap-4">
        <div className="w-14 h-14 bg-primary-600 rounded-2xl flex items-center justify-center shadow-lg animate-pulse">
          <span className="text-white text-2xl">🏫</span>
        </div>
        <p className="text-primary-600 font-semibold text-lg">KampusLapor</p>
        <p className="text-gray-400 text-sm">Memuat...</p>
      </div>
    </div>
  )
}
