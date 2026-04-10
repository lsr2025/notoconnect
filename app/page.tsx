'use client'

import { useState } from 'react'
import Dashboard from '@/components/Dashboard'
import NewSiteFlow from '@/components/NewSiteFlow'
import SitesList from '@/components/SitesList'

export type AppView = 'dashboard' | 'new-site' | 'sites'

export default function Home() {
  const [view, setView] = useState<AppView>('dashboard')

  return (
    <main style={{ minHeight: '100dvh', background: 'var(--bg)' }}>
      {view === 'dashboard' && <Dashboard onNewSite={() => setView('new-site')} onViewSites={() => setView('sites')} />}
      {view === 'new-site' && <NewSiteFlow onBack={() => setView('dashboard')} onComplete={() => setView('sites')} />}
      {view === 'sites' && <SitesList onBack={() => setView('dashboard')} onNewSite={() => setView('new-site')} />}
    </main>
  )
}
