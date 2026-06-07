import { useState, useEffect } from 'react';
import { Amplify } from 'aws-amplify';
import awsConfig from './aws-config';
import Home              from './pages/Home';
import EC2Page           from './pages/EC2Page';
import EBPage            from './pages/EBPage';
import ALBPage           from './pages/ALBPage';
import ListenerRulesPage from './pages/ListenerRulesPage';
import WAFPage           from './pages/WAFPage';
import S3Page            from './pages/S3Page';
import InfraMapPage      from './pages/InfraMapPage';

Amplify.configure(awsConfig);

const NAV_ITEMS = [
  { id: 'home',    label: 'Home',             icon: '⌂' },
  { id: 'ec2',     label: 'EC2 Inventory',    icon: '⬡' },
  { id: 'eb',      label: 'Elastic Beanstalk',icon: '◈' },
  { id: 'alb',     label: 'Load Balancers',   icon: '⟁' },
  { id: 'lr',      label: 'Listener Rules',   icon: '⇌' },
  { id: 'waf',     label: 'WAF Web ACLs',     icon: '🛡' },
  { id: 's3',      label: 'S3 Buckets',       icon: '🪣' },
  { id: 'inframap',label: 'Infra Map',        icon: '🔗' },
];

const css = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #f4f5fb; font-family: Arial, Helvetica, sans-serif; font-size: 13px; color: #1a1a2e; min-height: 100vh; -webkit-font-smoothing: antialiased; }
  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: #f0f1f8; }
  ::-webkit-scrollbar-thumb { background: #c4bef5; border-radius: 3px; }
  @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
  @keyframes fadeIn { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: translateX(0); } }
  select option { background: #ffffff; color: #1a1a2e; }
`;

export default function App() {
  const [activePage, setActivePage] = useState('home');
  const now = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false });

  useEffect(() => {
    const handler = e => setActivePage(e.detail);
    window.addEventListener('navigate', handler);
    return () => window.removeEventListener('navigate', handler);
  }, []);

  const pageMap = {
    home:     <Home />,
    ec2:      <EC2Page />,
    eb:       <EBPage />,
    alb:      <ALBPage />,
    lr:       <ListenerRulesPage />,
    waf:      <WAFPage />,
    s3:       <S3Page />,
    inframap: <InfraMapPage />,
  };

  return (
    <>
      <style>{css}</style>
      <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>

        {/* ── Sidebar ── */}
        <aside style={{
          width: 230, flexShrink: 0,
          background: '#1a1a2e',
          display: 'flex', flexDirection: 'column',
          boxShadow: '2px 0 12px rgba(0,0,0,0.15)'
        }}>

          {/* Brand */}
          <div style={{ padding: '22px 20px 18px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, #6d5cdd, #9b8bf4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>⬡</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff', lineHeight: 1.2 }}>AWS Resources</div>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#6d5cdd', lineHeight: 1.2 }}>Inventory</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 10 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', animation: 'pulse 2s infinite' }} />
              <span style={{ fontSize: 10, color: '#6b7a99', letterSpacing: '0.05em' }}>LIVE · ap-south-1</span>
            </div>
          </div>

          {/* Nav items */}
          <nav style={{ padding: '12px 10px', flex: 1, overflowY: 'auto' }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#3d4d6b', letterSpacing: '0.12em', textTransform: 'uppercase', padding: '0 10px', marginBottom: 8 }}>
              Navigation
            </div>
            {NAV_ITEMS.map(item => {
              const isActive = activePage === item.id;
              return (
                <div key={item.id} onClick={() => setActivePage(item.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '9px 12px', borderRadius: 8, marginBottom: 2,
                    cursor: 'pointer', transition: 'all 0.15s',
                    background: isActive ? 'rgba(109,92,221,0.2)' : 'transparent',
                    borderLeft: isActive ? '3px solid #6d5cdd' : '3px solid transparent',
                  }}
                  onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
                  onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                >
                  <span style={{ fontSize: 15, color: isActive ? '#9b8bf4' : '#4a5568', flexShrink: 0 }}>{item.icon}</span>
                  <span style={{ fontSize: 13, fontWeight: isActive ? 700 : 400, color: isActive ? '#ffffff' : '#8892a4' }}>
                    {item.label}
                  </span>
                  {item.id === 'inframap' && (
                    <span style={{ marginLeft: 'auto', fontSize: 9, padding: '1px 5px', borderRadius: 4, background: 'rgba(109,92,221,0.3)', color: '#9b8bf4', fontWeight: 700, letterSpacing: '0.05em' }}>JOIN</span>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Sidebar footer */}
          <div style={{ padding: '14px 20px', borderTop: '1px solid rgba(255,255,255,0.07)', fontSize: 10, color: '#3d4d6b', lineHeight: 1.6 }}>
            <div>FinAlyzer Infrastructure</div>
            <div style={{ color: '#2d3d5b' }}>{now} IST</div>
          </div>
        </aside>

        {/* ── Main content ── */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f4f5fb' }}>

          {/* Top bar */}
          <header style={{
            height: 52, flexShrink: 0,
            background: 'rgba(255,255,255,0.9)',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid rgba(109,92,221,0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '0 28px',
          }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#1a1a2e' }}>
              {NAV_ITEMS.find(n => n.id === activePage)?.label || 'AWS Resources Inventory'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7a99', padding: '5px 12px', borderRadius: 8, background: '#f4f5fb', border: '1px solid rgba(109,92,221,0.12)' }}>
              <span style={{ color: '#6d5cdd', fontWeight: 700 }}>DynamoDB</span>
              <span>→</span>
              <span>AppSync</span>
              <span>→</span>
              <span>ALB</span>
            </div>
          </header>

          {/* Page content */}
          <main style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
            {pageMap[activePage] || <Home />}
          </main>
        </div>

      </div>
    </>
  );
}