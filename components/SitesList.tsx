'use client'

import { useState, useEffect } from 'react'
import { SiteRecord } from '@/lib/supabase'
import { getSites, downloadReport } from '@/lib/store'
import { ArrowLeft, Plus, MapPin, Search, Download } from 'lucide-react'

interface Props {
  onBack: () => void
  onNewSite: () => void
}

export default function SitesList({ onBack, onNewSite }: Props) {
  const [sites, setSites] = useState<SiteRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'ALL' | 'UNDERSERVED' | 'SEMI_SERVED' | 'SATURATED'>('ALL')
  const [search, setSearch] = useState('')

  useEffect(() => {
    setSites(getSites())
    setLoading(false)
  }, [])

  const filtered = sites.filter(s => {
    const matchesFilter = filter === 'ALL' || s.connectivity_classification === filter
    const matchesSearch = s.area_name.toLowerCase().includes(search.toLowerCase()) ||
      s.municipality.toLowerCase().includes(search.toLowerCase())
    return matchesFilter && matchesSearch
  })

  const classColors: Record<string, string> = {
    UNDERSERVED: 'var(--accent)',
    SEMI_SERVED: 'var(--warn)',
    SATURATED: 'var(--danger)',
  }

  const filters: { value: typeof filter; label: string }[] = [
    { value: 'ALL', label: 'All' },
    { value: 'UNDERSERVED', label: 'Underserved' },
    { value: 'SEMI_SERVED', label: 'Semi-served' },
    { value: 'SATURATED', label: 'Saturated' },
  ]

  return (
    <div style={{ maxWidth: '480px', margin: '0 auto', minHeight: '100dvh' }}>
      {/* Header */}
      <div style={{ padding: '20px 24px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <button
            onClick={onBack}
            style={{ background: 'none', border: '1px solid var(--border)', borderRadius: '8px', padding: '8px', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}
          >
            <ArrowLeft size={16} />
          </button>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Pipeline Sites</h1>
          <button
            onClick={onNewSite}
            style={{
              marginLeft: 'auto', background: 'var(--accent)', color: '#000',
              border: 'none', borderRadius: '8px', padding: '8px 14px',
              cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700,
              display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-display)'
            }}
          >
            <Plus size={14} /> New
          </button>
        </div>

        {/* Search */}
        <div style={{ position: 'relative', marginBottom: '14px' }}>
          <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input
            className="input-field"
            placeholder="Search areas or municipalities..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: '40px' }}
          />
        </div>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          {filters.map(f => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              style={{
                flexShrink: 0,
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.7rem',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                background: filter === f.value ? 'var(--accent)' : 'var(--bg-card)',
                color: filter === f.value ? '#000' : 'var(--text-secondary)',
                transition: 'all 0.2s'
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sites list */}
      <div style={{ padding: '0 24px 40px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {loading && (
          <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginBottom: '12px' }}>
              {[0,1,2].map(i => <div key={i} className="signal-dot" style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)' }} />)}
            </div>
            Loading sites...
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '48px 0' }}>
            <MapPin size={32} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              {sites.length === 0 ? 'No sites yet.' : 'No sites match your filters.'}
            </p>
          </div>
        )}

        {filtered.map(site => {
          const color = classColors[site.connectivity_classification] || 'var(--text-secondary)'
          return (
            <div key={site.id} className="card" style={{ padding: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '10px' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '2px' }}>{site.area_name}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>{site.municipality}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{
                    fontSize: '0.62rem', fontFamily: 'var(--font-mono)', letterSpacing: '0.07em',
                    color, background: `${color}18`, padding: '4px 10px', borderRadius: '4px',
                    border: `1px solid ${color}40`, whiteSpace: 'nowrap'
                  }}>
                    {site.connectivity_classification.replace('_', '-')}
                  </div>
                  <button
                    onClick={() => downloadReport(site)}
                    title="Download report"
                    style={{
                      background: 'none', border: '1px solid var(--border)', borderRadius: '6px',
                      padding: '4px 7px', cursor: 'pointer', color: 'var(--text-muted)',
                      display: 'flex', alignItems: 'center'
                    }}
                  >
                    <Download size={13} />
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: '8px' }}>
                <MiniStat label="Fibre" value={site.fibre_status?.replace('_', ' ') || '—'} />
                <MiniStat label="Mobile" value={site.mobile_status === 'STRONG_LTE_5G' ? '5G/LTE' : site.mobile_status?.replace(/_/g, ' ') || '—'} />
                <MiniStat label="Households" value={site.household_range || '—'} />
              </div>

              {site.household_range === '0-1000' && (
                <div style={{
                  marginTop: '10px', padding: '8px 10px', borderRadius: '6px',
                  background: 'var(--warn-glow)', border: '1px solid var(--warn)',
                  fontSize: '0.7rem', color: 'var(--warn)', fontFamily: 'var(--font-mono)'
                }}>
                  ⚠ LOW PRIORITY — below household threshold
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: 'var(--bg)', borderRadius: '6px', padding: '8px', border: '1px solid var(--border)' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '3px' }}>{label}</div>
      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-primary)', textTransform: 'capitalize' }}>{value}</div>
    </div>
  )
}
