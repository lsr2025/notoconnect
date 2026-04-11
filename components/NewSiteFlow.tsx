'use client'

import { useState } from 'react'
import { SiteRecord } from '@/lib/supabase'
import { addSite, downloadReport } from '@/lib/store'
import { classifyConnectivity, MUNICIPALITIES } from '@/lib/classify'
import { ArrowLeft, ArrowRight, ExternalLink, AlertTriangle, CheckCircle, MapPin, Wifi, Signal, Users, ChevronDown, Download } from 'lucide-react'

type Step = 'site-info' | 'fibre' | 'mobile' | 'field-insight' | 'classification' | 'households' | 'confirm' | 'done'

interface FlowData {
  area_name: string
  municipality: string
  fibre_status: 'WIDESPREAD' | 'LIMITED' | 'NONE' | null
  mobile_status: 'STRONG_LTE_5G' | 'MODERATE_LTE' | 'WEAK' | null
  wifi_resellers: boolean | null
  data_expensive: boolean | null
  household_range: '0-1000' | '1000-3000' | '3000+' | null
  saturated_justification: string
  proceed_despite_saturated: boolean
}

const STEP_ORDER: Step[] = ['site-info', 'fibre', 'mobile', 'field-insight', 'classification', 'households', 'confirm']
const TOTAL_STEPS = STEP_ORDER.length

interface Props {
  onBack: () => void
  onComplete: () => void
}

export default function NewSiteFlow({ onBack, onComplete }: Props) {
  const [step, setStep] = useState<Step>('site-info')
  const [saving, setSaving] = useState(false)
  const [savedSite, setSavedSite] = useState<SiteRecord | null>(null)
  const [municipalitySearch, setMunicipalitySearch] = useState('')
  const [showMuniDropdown, setShowMuniDropdown] = useState(false)
  const [data, setData] = useState<FlowData>({
    area_name: '',
    municipality: '',
    fibre_status: null,
    mobile_status: null,
    wifi_resellers: null,
    data_expensive: null,
    household_range: null,
    saturated_justification: '',
    proceed_despite_saturated: false,
  })

  const currentIndex = STEP_ORDER.indexOf(step)
  const progress = ((currentIndex + 1) / TOTAL_STEPS) * 100

  const classification = data.fibre_status && data.mobile_status && data.wifi_resellers !== null && data.data_expensive !== null
    ? classifyConnectivity(data.fibre_status, data.mobile_status, data.wifi_resellers, data.data_expensive)
    : null

  function next() {
    const idx = STEP_ORDER.indexOf(step)
    if (idx < STEP_ORDER.length - 1) {
      setStep(STEP_ORDER[idx + 1])
    }
  }

  function prev() {
    const idx = STEP_ORDER.indexOf(step)
    if (idx > 0) setStep(STEP_ORDER[idx - 1])
    else onBack()
  }

  function handleSubmit() {
    setSaving(true)
    const saved = addSite({
      area_name: data.area_name,
      municipality: data.municipality,
      fibre_status: data.fibre_status!,
      mobile_status: data.mobile_status!,
      wifi_resellers: data.wifi_resellers!,
      data_expensive: data.data_expensive!,
      connectivity_classification: classification!,
      household_range: data.household_range!,
      saturated_justification: data.saturated_justification || undefined,
      proceed_despite_saturated: data.proceed_despite_saturated || undefined,
      status: 'ACTIVE',
    })
    setSavedSite(saved)
    setSaving(false)
    setStep('done')
  }

  const filteredMunicipalities = MUNICIPALITIES.filter(m =>
    m.toLowerCase().includes(municipalitySearch.toLowerCase())
  )

  if (step === 'done' && savedSite) {
    return <DoneScreen onComplete={onComplete} site={savedSite} />
  }

  return (
    <div style={{ maxWidth: '480px', margin: '0 auto', minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      {/* Top nav */}
      <div style={{ padding: '20px 24px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button
          onClick={prev}
          style={{ background: 'none', border: '1px solid var(--border)', borderRadius: '8px', padding: '8px', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}
        >
          <ArrowLeft size={16} />
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '6px' }}>
            Step {currentIndex + 1} of {TOTAL_STEPS}
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {/* Step content */}
      <div style={{ flex: 1, padding: '32px 24px 24px' }} className="fade-in" key={step}>
        {step === 'site-info' && (
          <SiteInfoStep
            data={data}
            onChange={(d) => setData({ ...data, ...d })}
            municipalitySearch={municipalitySearch}
            setMunicipalitySearch={setMunicipalitySearch}
            showMuniDropdown={showMuniDropdown}
            setShowMuniDropdown={setShowMuniDropdown}
            filteredMunicipalities={filteredMunicipalities}
            onSelectMunicipality={(m) => { setData({ ...data, municipality: m }); setMunicipalitySearch(m); setShowMuniDropdown(false) }}
          />
        )}
        {step === 'fibre' && <FibreStep data={data} onChange={(d) => setData({ ...data, ...d })} />}
        {step === 'mobile' && <MobileStep data={data} onChange={(d) => setData({ ...data, ...d })} />}
        {step === 'field-insight' && <FieldInsightStep data={data} onChange={(d) => setData({ ...data, ...d })} />}
        {step === 'classification' && (
          <ClassificationStep
            classification={classification!}
            data={data}
            onChange={(d) => setData({ ...data, ...d })}
          />
        )}
        {step === 'households' && <HouseholdsStep data={data} onChange={(d) => setData({ ...data, ...d })} />}
        {step === 'confirm' && <ConfirmStep data={data} classification={classification!} />}
      </div>

      {/* Bottom CTA */}
      <div style={{ padding: '0 24px 40px' }}>
        {step !== 'confirm' ? (
          <button
            onClick={next}
            className="btn-primary"
            disabled={!canProceed(step, data, classification)}
            style={{
              opacity: canProceed(step, data, classification) ? 1 : 0.4,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
            }}
          >
            Continue <ArrowRight size={16} />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            className="btn-primary"
            disabled={saving}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            {saving ? 'Saving...' : '✓ Confirm & Add to Pipeline'}
          </button>
        )}
      </div>
    </div>
  )
}

function canProceed(step: Step, data: FlowData, classification: string | null): boolean {
  if (step === 'site-info') return !!data.area_name.trim() && !!data.municipality.trim()
  if (step === 'fibre') return !!data.fibre_status
  if (step === 'mobile') return !!data.mobile_status
  if (step === 'field-insight') return data.wifi_resellers !== null && data.data_expensive !== null
  if (step === 'classification') {
    if (classification === 'SATURATED') return data.proceed_despite_saturated && !!data.saturated_justification.trim()
    return true
  }
  if (step === 'households') return !!data.household_range
  return true
}

// ── STEP COMPONENTS ──────────────────────────────────────────────────────────

function StepHeader({ icon, tag, title, subtitle }: { icon: React.ReactNode; tag: string; title: string; subtitle: string }) {
  return (
    <div style={{ marginBottom: '28px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
        <div style={{
          width: 40, height: 40, borderRadius: '10px', background: 'var(--bg-card)',
          border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          {icon}
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--accent)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{tag}</span>
      </div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px', lineHeight: 1.2 }}>{title}</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.5 }}>{subtitle}</p>
    </div>
  )
}

function SiteInfoStep({ data, onChange, municipalitySearch, setMunicipalitySearch, showMuniDropdown, setShowMuniDropdown, filteredMunicipalities, onSelectMunicipality }: {
  data: FlowData
  onChange: (d: Partial<FlowData>) => void
  municipalitySearch: string
  setMunicipalitySearch: (s: string) => void
  showMuniDropdown: boolean
  setShowMuniDropdown: (b: boolean) => void
  filteredMunicipalities: string[]
  onSelectMunicipality: (m: string) => void
}) {
  return (
    <div>
      <StepHeader
        icon={<MapPin size={20} color="var(--accent)" />}
        tag="Step 01 — Site Info"
        title="Name this area"
        subtitle="Enter the community or township name and the municipality it falls under."
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
            Area Name
          </label>
          <input
            className="input-field"
            placeholder="e.g. Ekuvukeni, Mpumalanga A, KwaMashu"
            value={data.area_name}
            onChange={e => onChange({ area_name: e.target.value })}
            autoFocus
          />
        </div>

        <div style={{ position: 'relative' }}>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
            Municipality
          </label>
          <div style={{ position: 'relative' }}>
            <input
              className="input-field"
              placeholder="Search municipalities..."
              value={municipalitySearch}
              onChange={e => { setMunicipalitySearch(e.target.value); setShowMuniDropdown(true) }}
              onFocus={() => setShowMuniDropdown(true)}
            />
            <ChevronDown size={16} color="var(--text-muted)" style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          </div>
          {showMuniDropdown && (
            <div style={{
              position: 'absolute', zIndex: 10, top: 'calc(100% + 4px)', left: 0, right: 0,
              background: 'var(--bg-elevated)', border: '1px solid var(--border-bright)',
              borderRadius: '8px', maxHeight: '200px', overflowY: 'auto'
            }}>
              {filteredMunicipalities.map(m => (
                <button
                  key={m}
                  onClick={() => onSelectMunicipality(m)}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px',
                    background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer',
                    fontSize: '0.875rem', fontFamily: 'var(--font-display)',
                    borderBottom: '1px solid var(--border)'
                  }}
                >
                  {m}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function FibreStep({ data, onChange }: { data: FlowData; onChange: (d: Partial<FlowData>) => void }) {
  const options: { value: FlowData['fibre_status']; label: string; desc: string }[] = [
    { value: 'WIDESPREAD', label: 'Widespread', desc: 'Fibre is available to most homes in the area' },
    { value: 'LIMITED', label: 'Limited / Pockets', desc: 'Fibre exists but only in some parts of the area' },
    { value: 'NONE', label: 'No Fibre', desc: 'No fibre infrastructure detected in this area' },
  ]

  return (
    <div>
      <StepHeader
        icon={<Wifi size={20} color="var(--accent)" />}
        tag="Step 02 — Connectivity Pre-Check"
        title="Fibre availability"
        subtitle="Check the area on Fibre Compare before selecting. Open it in a new tab, then return here."
      />

      {/* External check button */}
      <a
        href="https://www.fibrecompare.co.za"
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '14px 16px', background: 'var(--bg-card)',
          border: '1px solid var(--accent)', borderRadius: '10px',
          textDecoration: 'none', marginBottom: '24px'
        }}
      >
        <div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--accent)' }}>Open Fibre Compare</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>fibrecompare.co.za ↗</div>
        </div>
        <ExternalLink size={16} color="var(--accent)" />
      </a>

      <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '12px' }}>
        What did you find?
      </label>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {options.map(opt => (
          <div
            key={opt.value}
            className={`option-tile ${data.fibre_status === opt.value ? 'selected' : ''}`}
            onClick={() => onChange({ fibre_status: opt.value })}
          >
            <div className="tile-dot" />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{opt.label}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>{opt.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function MobileStep({ data, onChange }: { data: FlowData; onChange: (d: Partial<FlowData>) => void }) {
  const options: { value: FlowData['mobile_status']; label: string; desc: string }[] = [
    { value: 'STRONG_LTE_5G', label: 'Strong LTE / 5G', desc: 'Reliable high-speed mobile data throughout the area' },
    { value: 'MODERATE_LTE', label: 'Moderate LTE', desc: 'LTE available but patchy or inconsistent' },
    { value: 'WEAK', label: 'Weak / Unreliable', desc: 'Poor or no reliable mobile data connectivity' },
  ]

  return (
    <div>
      <StepHeader
        icon={<Signal size={20} color="var(--accent)" />}
        tag="Step 02 — Connectivity Pre-Check"
        title="Mobile network reality"
        subtitle="Select the actual signal experience in this area — not what coverage maps show."
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {options.map(opt => (
          <div
            key={opt.value}
            className={`option-tile ${data.mobile_status === opt.value ? 'selected' : ''}`}
            onClick={() => onChange({ mobile_status: opt.value })}
          >
            <div className="tile-dot" />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{opt.label}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>{opt.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function FieldInsightStep({ data, onChange }: { data: FlowData; onChange: (d: Partial<FlowData>) => void }) {
  return (
    <div>
      <StepHeader
        icon={<Signal size={20} color="var(--accent)" />}
        tag="Step 02 — Field Insight"
        title="Community context"
        subtitle="These questions capture what data can't. Answer from field knowledge or community input."
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '12px' }}>
            Are there local Wi-Fi resellers in this area?
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {[true, false].map(val => (
              <div
                key={String(val)}
                className={`option-tile ${data.wifi_resellers === val ? 'selected' : ''}`}
                onClick={() => onChange({ wifi_resellers: val })}
                style={{ justifyContent: 'center' }}
              >
                <div className="tile-dot" />
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{val ? 'Yes' : 'No'}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '12px' }}>
            Is data considered expensive by the community?
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {[true, false].map(val => (
              <div
                key={String(val)}
                className={`option-tile ${data.data_expensive === val ? 'selected' : ''}`}
                onClick={() => onChange({ data_expensive: val })}
                style={{ justifyContent: 'center' }}
              >
                <div className="tile-dot" />
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{val ? 'Yes' : 'No'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function ClassificationStep({ classification, data, onChange }: {
  classification: string
  data: FlowData
  onChange: (d: Partial<FlowData>) => void
}) {
  const config = {
    UNDERSERVED: {
      color: 'var(--accent)',
      glow: 'var(--accent-glow)',
      icon: <CheckCircle size={24} color="var(--accent)" />,
      heading: 'High-Priority Deployment Area',
      message: 'This area has significant connectivity gaps. It qualifies for deployment.',
    },
    SEMI_SERVED: {
      color: 'var(--warn)',
      glow: 'var(--warn-glow)',
      icon: <AlertTriangle size={24} color="var(--warn)" />,
      heading: 'Partial Coverage Detected',
      message: 'Some infrastructure exists. A targeted or complementary model may be needed.',
    },
    SATURATED: {
      color: 'var(--danger)',
      glow: 'var(--danger-glow)',
      icon: <AlertTriangle size={24} color="var(--danger)" />,
      heading: 'High Existing Connectivity',
      message: 'This area has strong existing coverage. Proceed only with clear strategic justification.',
    },
  }[classification] || {
    color: 'var(--text-secondary)', glow: '', icon: null,
    heading: 'Classification pending', message: ''
  }

  return (
    <div>
      <StepHeader
        icon={<Signal size={20} color="var(--accent)" />}
        tag="Step 03 — Classification"
        title="System verdict"
        subtitle="Based on your inputs, here is the automatic connectivity classification."
      />

      {/* Classification card */}
      <div style={{
        padding: '24px', borderRadius: '12px', border: `2px solid ${config.color}`,
        background: config.glow, marginBottom: '24px', textAlign: 'center'
      }}>
        <div style={{ marginBottom: '12px' }}>{config.icon}</div>
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.12em',
          color: config.color, textTransform: 'uppercase', marginBottom: '8px'
        }}>
          {classification.replace('_', ' ')}
        </div>
        <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>{config.heading}</div>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{config.message}</p>
      </div>

      {/* Saturated gate */}
      {classification === 'SATURATED' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
              Strategic Justification (required)
            </label>
            <textarea
              className="input-field"
              placeholder="e.g. Public Wi-Fi model for community hub, pricing advantage over incumbent..."
              value={data.saturated_justification}
              onChange={e => onChange({ saturated_justification: e.target.value })}
              rows={4}
              style={{ resize: 'none' }}
            />
          </div>
          <div
            className={`toggle-row ${data.proceed_despite_saturated ? 'active' : ''}`}
            onClick={() => onChange({ proceed_despite_saturated: !data.proceed_despite_saturated })}
          >
            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: data.proceed_despite_saturated ? 'var(--accent)' : 'var(--text-secondary)' }}>
              I confirm strategic reason to proceed
            </span>
            <div className={`toggle-switch ${data.proceed_despite_saturated ? 'on' : ''}`} />
          </div>
        </div>
      )}
    </div>
  )
}

function HouseholdsStep({ data, onChange }: { data: FlowData; onChange: (d: Partial<FlowData>) => void }) {
  const options: { value: FlowData['household_range']; label: string; flag: string }[] = [
    { value: '0-1000', label: '0 – 1,000 households', flag: '⚠ Low priority — may be flagged' },
    { value: '1000-3000', label: '1,000 – 3,000 households', flag: '✓ Qualifies for pipeline' },
    { value: '3000+', label: '3,000+ households', flag: '✓ High-priority — strong business case' },
  ]

  return (
    <div>
      <StepHeader
        icon={<Users size={20} color="var(--accent)" />}
        tag="Step 04 — Household Validation"
        title="Estimated households"
        subtitle="A minimum of 1,000 households is required to enter the active pipeline."
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {options.map(opt => {
          const isLow = opt.value === '0-1000'
          return (
            <div
              key={opt.value}
              className={`option-tile ${data.household_range === opt.value ? 'selected' : ''}`}
              onClick={() => onChange({ household_range: opt.value })}
            >
              <div className="tile-dot" />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{opt.label}</div>
                <div style={{
                  fontSize: '0.7rem', marginTop: '3px', fontFamily: 'var(--font-mono)',
                  color: isLow ? 'var(--warn)' : 'var(--accent-dim)'
                }}>
                  {opt.flag}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {data.household_range === '0-1000' && (
        <div style={{
          marginTop: '16px', padding: '14px', borderRadius: '10px',
          background: 'var(--warn-glow)', border: '1px solid var(--warn)'
        }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--warn)', lineHeight: 1.5 }}>
            ⚠ Areas below 1,000 households will be saved but marked as <strong>Low Priority</strong> and excluded from active deployment proposals.
          </p>
        </div>
      )}
    </div>
  )
}

function ConfirmStep({ data, classification }: { data: FlowData; classification: string }) {
  const items = [
    { label: 'Area', value: data.area_name },
    { label: 'Municipality', value: data.municipality },
    { label: 'Fibre', value: data.fibre_status?.replace('_', ' ') || '—' },
    { label: 'Mobile', value: data.mobile_status?.replace(/_/g, ' ') || '—' },
    { label: 'Wi-Fi Resellers', value: data.wifi_resellers ? 'Yes' : 'No' },
    { label: 'Data Expensive', value: data.data_expensive ? 'Yes' : 'No' },
    { label: 'Households', value: data.household_range || '—' },
    { label: 'Classification', value: classification.replace('_', ' ') },
  ]

  const classColor: Record<string, string> = {
    UNDERSERVED: 'var(--accent)',
    SEMI_SERVED: 'var(--warn)',
    SATURATED: 'var(--danger)',
  }

  return (
    <div>
      <StepHeader
        icon={<CheckCircle size={20} color="var(--accent)" />}
        tag="Step 06 — Confirm"
        title="Review & confirm"
        subtitle="Check the summary before adding this site to your pipeline."
      />

      <div className="card" style={{ overflow: 'hidden' }}>
        {items.map((item, i) => (
          <div
            key={item.label}
            style={{
              display: 'flex', justifyContent: 'space-between', padding: '12px 16px',
              borderBottom: i < items.length - 1 ? '1px solid var(--border)' : 'none',
              alignItems: 'center'
            }}
          >
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {item.label}
            </span>
            <span style={{
              fontSize: '0.875rem', fontWeight: 600,
              color: item.label === 'Classification' ? classColor[classification] || 'var(--text-primary)' : 'var(--text-primary)'
            }}>
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function DoneScreen({ onComplete, site }: { onComplete: () => void; site: SiteRecord }) {
  const classification = site.connectivity_classification
  const isGood = classification !== 'SATURATED'
  const color = isGood ? 'var(--accent)' : 'var(--warn)'

  return (
    <div style={{
      maxWidth: '480px', margin: '0 auto', padding: '0 24px',
      minHeight: '100dvh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', textAlign: 'center'
    }} className="fade-in">
      <div style={{
        width: 80, height: 80, borderRadius: '20px',
        background: isGood ? 'var(--accent-glow)' : 'var(--warn-glow)',
        border: `2px solid ${color}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: '24px', boxShadow: `0 0 40px ${color}30`
      }}>
        <CheckCircle size={36} color={color} />
      </div>

      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '12px' }}>
        Site Qualified
      </div>
      <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '12px' }}>
        {site.area_name} is in<br />
        <span style={{ color }}>your pipeline.</span>
      </h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.6, marginBottom: '32px', maxWidth: '280px' }}>
        {isGood
          ? 'This site passed the pre-check. Download the report or view all qualified sites.'
          : 'Saved with a strategic justification. Download the report and flag it for review.'}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', maxWidth: '280px' }}>
        <button
          onClick={() => downloadReport(site)}
          className="btn-primary"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
        >
          <Download size={16} />
          Download Site Report
        </button>

        <button
          onClick={onComplete}
          style={{
            width: '100%', padding: '14px', borderRadius: '10px', border: '1px solid var(--border)',
            background: 'var(--bg-card)', color: 'var(--text-secondary)', cursor: 'pointer',
            fontSize: '0.9rem', fontWeight: 600, fontFamily: 'var(--font-display)'
          }}
        >
          View All Sites
        </button>
      </div>
    </div>
  )
}
