export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          name: string
          provider: 'email' | 'google' | 'kakao'
          status: 'active' | 'inactive' | 'unverified'
          marketing_agreed: boolean
          role: 'user' | 'admin'
          created_at: string
          last_login_at: string | null
        }
        Insert: {
          id: string
          name?: string
          provider: 'email' | 'google' | 'kakao'
          status?: 'active' | 'inactive' | 'unverified'
          marketing_agreed?: boolean
          role?: 'user' | 'admin'
          created_at?: string
          last_login_at?: string | null
        }
        Update: {
          name?: string
          provider?: 'email' | 'google' | 'kakao'
          status?: 'active' | 'inactive' | 'unverified'
          marketing_agreed?: boolean
          role?: 'user' | 'admin'
          last_login_at?: string | null
        }
        Relationships: []
      }
      saju_profiles: {
        Row: {
          id: string
          user_id: string
          name: string
          birth_date: string
          birth_hour: number | null
          gender: 'male' | 'female'
          saju_data: Json
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          birth_date: string
          birth_hour?: number | null
          gender: 'male' | 'female'
          saju_data: Json
          created_at?: string
        }
        Update: {
          name?: string
          birth_date?: string
          birth_hour?: number | null
          gender?: 'male' | 'female'
          saju_data?: Json
        }
        Relationships: []
      }
      readings: {
        Row: {
          id: string
          user_id: string
          saju_profile_id: string
          reading_type: string
          status: 'pending' | 'generating' | 'done' | 'error' | 'flagged'
          result_text: string | null
          share_token: string | null
          paid_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          saju_profile_id: string
          reading_type: string
          status?: 'pending' | 'generating' | 'done' | 'error' | 'flagged'
          result_text?: string | null
          share_token?: string | null
          paid_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          status?: 'pending' | 'generating' | 'done' | 'error' | 'flagged'
          result_text?: string | null
          share_token?: string | null
          paid_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
