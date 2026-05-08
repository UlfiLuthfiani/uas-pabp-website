import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Profile = {
  id: string
  full_name: string
  role: 'mahasiswa' | 'admin'
  created_at: string
}

export type Category = {
  id: string
  name: string
  icon: string
}

export type Report = {
  id: string
  user_id: string
  category_id: string
  title: string
  description: string
  location_name: string
  latitude: number | null
  longitude: number | null
  status: 'pending' | 'proses' | 'selesai'
  created_at: string
  updated_at: string
  categories?: Category
  profiles?: Profile
  report_photos?: ReportPhoto[]
  comments?: Comment[]
}

export type ReportPhoto = {
  id: string
  report_id: string
  photo_url: string
  created_at: string
}

export type Comment = {
  id: string
  report_id: string
  user_id: string
  content: string
  created_at: string
  profiles?: Profile
}
