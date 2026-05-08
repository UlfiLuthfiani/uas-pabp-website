"use client";
export default function OfflinePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-white">
      <div className="text-center px-6">
        <div className="w-20 h-20 bg-primary-100 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-6">📡</div>
        <h1 className="text-2xl font-extrabold text-gray-900 mb-2">Tidak ada koneksi</h1>
        <p className="text-gray-500 mb-8 max-w-sm">
          Kamu sedang offline. Beberapa halaman masih bisa diakses dari cache.
        </p>
        <button onClick={() => window.location.reload()} className="btn-primary">
           Coba Lagi
        </button>
      </div>
    </div>
  )
}
