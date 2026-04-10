import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type ConnectivityClassification = 'UNDERSERVED' | 'SEMI_SERVED' | 'SATURATED'
export type HouseholdRange = '0-1000' | '1000-3000' | '3000+'

export interface SiteRecord {
  id?: string
  area_name: string
  municipality: string
  fibre_status: 'WIDESPREAD' | 'LIMITED' | 'NONE'
  mobile_status: 'STRONG_LTE_5G' | 'MODERATE_LTE' | 'WEAK'
  wifi_resellers: boolean
  data_expensive: boolean
  connectivity_classification: ConnectivityClassification
  household_range: HouseholdRange
  saturated_justification?: string
  proceed_despite_saturated?: boolean
  status: 'DRAFT' | 'ACTIVE' | 'REJECTED'
  created_at?: string
  created_by?: string
}
