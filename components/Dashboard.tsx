'use client'

import { useState, useEffect } from 'react'
import { supabase, SiteRecord } from '@/lib/supabase'
import { MapPin, Plus, Radio, ChevronRight, Wifi, Zap } from 'lucide-react'

interface Props {
  onNewSite: () => void
  onViewSites: () => void
}

export default function Dashboard({ onNewSite, onViewSites }: Props) {
  const [sites, setSites] = useState<SiteRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchSites() {
      const { data } = await supabase.from('sites').select('*').order('created_at', { ascending: false }).limit(20)
      if (data) setSites(data)
      setLoading(false)
    }
    fetchSites()
  }, [])

  const underserved = sites.filter(s => s.connectivity_classification === 'UNDERSERVED').length
  const semiServed = sites.filter(s => s.connectivity_classification === 'SEMI_SERVED').length
  const saturated = sites.filter(s => s.connectivity_classification === 'SATURATED').length

  return (
    <div style={{ maxWidth: '480px', margin: '0 auto', padding: '0 0 40px' }}>
      {/* Header */}
      <div style={{
        padding: '56px 24px 32px',
        borderBottom: '1px solid var(--border)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Background grid */}
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.04,
          backgroundImage: 'linear-gradient(var(--accent) 1px, transparent 1px), linear-gradient(90deg, var(--accent) 1px, transparent 1px)',
          backgroundSize: '32px 32px'
        }} />

        <div style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
            <div style={{
              width: 36, height: 36, borderRadius: '8px',
              background: 'var(--accent-glow)', border: '1px solid var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Radio size={18} color="var(--accent)" />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Kwahlelwa Group</div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.1 }}>NotoConnect</div>
            </div>
          </div>

          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, lineHeight: 1.15, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Site<br />
            <span style={{ color: 'var(--accent)' }}>Qualification</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.5 }}>
            Pre-qualify township sites for connectivity deployment. Every site must pass the pre-check before entering your pipeline.
          </p>
        </div>
      </div>

      {/* Stats row */}
      {!loading && sites.length > 0 && (
        <div style={{ padding: '20px 24px 0', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
          <StatTile label="Underserved" value={underserved} color="var(--accent)" />
          <StatTile label="Semi-served" value={semiServed} color="var(--warn)" />
          <StatTile label="Saturated" value={saturated} color="var(--danger)" />
        </div>
      )}

      {/* Main CTA */}
      <div style={{ padding: '24px 24px 0' }}>
        <button
          onClick={onNewSite}
          className="btn-primary pulse"
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            fontSize: '0.9rem', letterSpacing: '0.06em'
          }}
        >
          <Plus size={18} />
          Start New Site
        </button>
      </div>

      {/* Recent sites */}
      {sites.length > 0 && (
        <div style={{ padding: '24px 24px 0' }}>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px'
          }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Recent Sites
            </span>
            <button
              onClick={onViewSites}
              style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontFamily: 'var(--font-display)' }}
            >
              View all <ChevronRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {sites.slice(0, 3).map((site) => (
              <SiteMiniCard key={site.id} site={site} />
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && sites.length === 0 && (
        <div style={{ padding: '48px 24px', textAlign: 'center' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '16px', background: 'var(--bg-card)',
            border: '1px solid var(--border)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', margin: '0 auto 16px'
          }}>
            <MapPin size={28} color="var(--text-muted)" />
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            No sites yet. Start by adding your first deployment area.
          </p>
        </div>
      )}

      {/* Footer tag */}
      <div style={{ padding: '32px 24px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <Zap size={12} color="var(--text-muted)" />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.08em' }}>
          SMART AFRICA READY · PIPELINE QUALIFIED
        </span>
      </div>
    </div>
  )
}

function StatTile({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="card" style={{ padding: '12px', textAlign: 'center' }}>
      <div style={{ fontSize: '1.5rem', fontWeight: 800, color, fontFamily: 'var(--font-mono)' }}>{value}</div>
      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.06em', textTransform: 'uppercase', marginTop: '2px' }}>{label}</div>
    </div>
  )
}

function SiteMiniCard({ site }: { site: SiteRecord }) {
  const colorMap = {
    UNDERSERVED: 'var(--accent)',
    SEMI_SERVED: 'var(--warn)',
    SATURATED: 'var(--danger)',
  }
  const color = colorMap[site.connectivity_classification]

  return (
    <div className="card" style={{
      padding: '12px 14px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, boxShadow: `0 0 6px ${color}` }} />
        <div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{site.area_name}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '1px' }}>{site.municipality}</div>
        </div>
      </div>
      <div style={{
        fontSize: '0.65rem', fontFamily: 'var(--font-mono)', letterSpacing: '0.06em',
        color, background: `${color}18`, padding: '3px 8px', borderRadius: '4px',
        border: `1px solid ${color}40`
      }}>
        {site.connectivity_classification.replace('_', '-')}
      </div>
    </div>
  )
}
