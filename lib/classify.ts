import { ConnectivityClassification } from './supabase'

export function classifyConnectivity(
  fibre: 'WIDESPREAD' | 'LIMITED' | 'NONE',
  mobile: 'STRONG_LTE_5G' | 'MODERATE_LTE' | 'WEAK',
  wifiResellers: boolean,
  dataExpensive: boolean
): ConnectivityClassification {
  // Scoring: higher = more saturated
  let score = 0

  // Fibre weight (heaviest factor)
  if (fibre === 'WIDESPREAD') score += 4
  else if (fibre === 'LIMITED') score += 2
  else score += 0

  // Mobile weight
  if (mobile === 'STRONG_LTE_5G') score += 3
  else if (mobile === 'MODERATE_LTE') score += 1
  else score += 0

  // Wi-Fi resellers = informal coverage exists
  if (wifiResellers) score += 1

  // Data expensive = community is underserved despite signal
  if (dataExpensive) score -= 1

  if (score >= 6) return 'SATURATED'
  if (score >= 3) return 'SEMI_SERVED'
  return 'UNDERSERVED'
}

export const MUNICIPALITIES = [
  'eThekwini Metropolitan Municipality',
  'City of Johannesburg',
  'City of Tshwane',
  'Ekurhuleni',
  'Buffalo City',
  'Mangaung',
  'Nelson Mandela Bay',
  'City of Cape Town',
  'Msunduzi (Pietermaritzburg)',
  'uMhlathuze (Richards Bay)',
  'KwaDukuza',
  'Emalahleni (Witbank)',
  'Steve Tshwete (Middelburg)',
  'Thembisile Hani',
  'Dr JS Moroka',
  'Bushbuckridge',
  'Mbombela (Nelspruit)',
  'Newcastle',
  'Emadlangeni (Utrecht)',
  'Inkosi Langalibalele',
  'Other',
]
