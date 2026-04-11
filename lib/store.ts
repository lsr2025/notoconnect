import { SiteRecord } from './supabase'

const KEY = 'notoconnect_sites'

export function getSites(): SiteRecord[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

export function addSite(site: Omit<SiteRecord, 'id' | 'created_at'>): SiteRecord {
  const sites = getSites()
  const record: SiteRecord = {
    ...site,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  }
  sites.unshift(record)
  localStorage.setItem(KEY, JSON.stringify(sites))
  return record
}

export function downloadReport(site: SiteRecord) {
  const classLabel: Record<string, string> = {
    UNDERSERVED: 'UNDERSERVED — High-Priority Deployment Area',
    SEMI_SERVED: 'SEMI-SERVED — Partial Coverage Detected',
    SATURATED: 'SATURATED — High Existing Connectivity',
  }
  const classColor: Record<string, string> = {
    UNDERSERVED: '#00ff88',
    SEMI_SERVED: '#f59e0b',
    SATURATED: '#ef4444',
  }
  const color = classColor[site.connectivity_classification] || '#ccc'
  const label = classLabel[site.connectivity_classification] || site.connectivity_classification

  const rows = [
    ['Area Name', site.area_name],
    ['Municipality', site.municipality],
    ['Fibre Status', (site.fibre_status || '—').replace(/_/g, ' ')],
    ['Mobile Network', (site.mobile_status || '—').replace(/_/g, ' ')],
    ['Wi-Fi Resellers Present', site.wifi_resellers ? 'Yes' : 'No'],
    ['Data Considered Expensive', site.data_expensive ? 'Yes' : 'No'],
    ['Estimated Households', site.household_range || '—'],
    ['Pipeline Status', site.status],
    ['Generated On', new Date(site.created_at || '').toLocaleString()],
  ]

  if (site.saturated_justification) {
    rows.push(['Strategic Justification', site.saturated_justification])
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Site Report — ${site.area_name}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0a0a0a; color: #e5e7eb; padding: 48px 24px; }
    .wrapper { max-width: 640px; margin: 0 auto; }
    .header { border-bottom: 1px solid #1f2937; padding-bottom: 28px; margin-bottom: 32px; }
    .brand { display: flex; align-items: center; gap: 10px; margin-bottom: 20px; }
    .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: ${color}; box-shadow: 0 0 10px ${color}; }
    .brand-name { font-size: 0.7rem; letter-spacing: 0.12em; text-transform: uppercase; color: #6b7280; font-weight: 600; }
    h1 { font-size: 1.75rem; font-weight: 800; line-height: 1.2; margin-bottom: 8px; }
    .municipality { font-size: 0.8rem; color: #6b7280; font-family: monospace; }
    .verdict { border: 2px solid ${color}; border-radius: 12px; padding: 20px 24px; margin-bottom: 32px; background: ${color}10; }
    .verdict-label { font-size: 0.65rem; letter-spacing: 0.12em; text-transform: uppercase; color: ${color}; font-family: monospace; margin-bottom: 6px; }
    .verdict-text { font-size: 1rem; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; }
    tr { border-bottom: 1px solid #1f2937; }
    td { padding: 14px 0; font-size: 0.875rem; vertical-align: top; }
    td:first-child { font-family: monospace; font-size: 0.68rem; letter-spacing: 0.06em; text-transform: uppercase; color: #6b7280; width: 44%; padding-right: 16px; }
    td:last-child { font-weight: 600; color: #f9fafb; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #1f2937; font-size: 0.7rem; color: #4b5563; font-family: monospace; letter-spacing: 0.06em; display: flex; justify-content: space-between; }
    @media print { body { background: #fff; color: #111; } .verdict { background: #f9fafb !important; } td:first-child { color: #6b7280; } td:last-child { color: #111; } .footer { color: #9ca3af; } }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <div class="brand">
        <div class="brand-dot"></div>
        <span class="brand-name">NotoConnect · Kwahlelwa Group · Site Qualification Report</span>
      </div>
      <h1>${site.area_name}</h1>
      <div class="municipality">${site.municipality}</div>
    </div>

    <div class="verdict">
      <div class="verdict-label">Connectivity Classification</div>
      <div class="verdict-text" style="color:${color}">${label}</div>
    </div>

    <table>
      ${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('\n      ')}
    </table>

    <div class="footer">
      <span>SMART AFRICA READY · PIPELINE QUALIFIED</span>
      <span>notoconnect.vercel.app</span>
    </div>
  </div>
</body>
</html>`

  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `NotoConnect_${site.area_name.replace(/\s+/g, '_')}_Report.html`
  a.click()
  URL.revokeObjectURL(url)
}
