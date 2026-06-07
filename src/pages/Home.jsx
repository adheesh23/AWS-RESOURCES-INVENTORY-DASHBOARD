export default function Home() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      height: '100%', padding: '60px 40px', textAlign: 'center'
    }}>

      <div style={{
        width: 72, height: 72, borderRadius: 18,
        background: 'linear-gradient(135deg, #6d5cdd 0%, #9b8bf4 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 30, marginBottom: 28,
        boxShadow: '0 8px 32px rgba(109,92,221,0.3)'
      }}>
        ⬡
      </div>

      <h1 style={{ fontSize: 32, fontWeight: 800, color: '#1a1a2e', letterSpacing: '-0.5px', marginBottom: 12 }}>
        AWS Resources Inventory
      </h1>

      <p style={{ fontSize: 15, color: '#6b7a99', maxWidth: 580, lineHeight: 1.7, marginBottom: 40, fontWeight: 400 }}>
        Centralized visibility into your AWS infrastructure across all accounts.
        Select a resource type from the left menu to explore inventory details.
      </p>

      {/* Row 1 */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 16 }}>
        {[
          { icon: '⬡', title: 'EC2 Inventory',    color: '#0891b2', page: 'ec2',  desc: 'View all EC2 instances across accounts with filters for state, type, AZ and more.' },
          { icon: '◈', title: 'Elastic Beanstalk', color: '#6d5cdd', page: 'eb',   desc: 'View all EB environments with health status, platform, and version details.' },
          { icon: '⟁', title: 'Load Balancers',    color: '#059669', page: 'alb',  desc: 'View all Application, Network and Gateway LBs with listener and target group details.' },
          { icon: '⇌', title: 'Listener Rules',    color: '#d97706', page: 'lr',   desc: 'View all ALB listener rules — forward, redirect, and fixed-response actions.' },
        ].map(card => <HomeCard key={card.page} {...card} />)}
      </div>

      {/* Row 2 */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 16 }}>
        {[
          { icon: '🛡', title: 'WAF Web ACLs',  color: '#dc2626', page: 'waf',  desc: 'View all WAFv2 Web ACLs with rule counts, default actions and logging status.' },
          { icon: '🪣', title: 'S3 Buckets',    color: '#7c3aed', page: 's3',   desc: 'View all S3 buckets with encryption, versioning, public access and logging details.' },
        ].map(card => <HomeCard key={card.page} {...card} />)}
      </div>

      {/* Infra Map — highlighted */}
      <div style={{ marginTop: 8, marginBottom: 8 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#9b8bf4', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10, textAlign: 'center' }}>
          Cross-Resource Views
        </div>
        <div
          onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'inframap' }))}
          style={{
            background: 'linear-gradient(135deg, rgba(109,92,221,0.08) 0%, rgba(8,145,178,0.06) 100%)',
            border: '1.5px solid rgba(109,92,221,0.3)',
            borderRadius: 14, padding: '20px 32px',
            cursor: 'pointer', textAlign: 'left',
            transition: 'transform 0.15s, box-shadow 0.15s',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            display: 'flex', alignItems: 'center', gap: 20,
            maxWidth: 480,
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(109,92,221,0.2)'; e.currentTarget.style.borderColor = 'rgba(109,92,221,0.5)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'; e.currentTarget.style.borderColor = 'rgba(109,92,221,0.3)'; }}
        >
          <div style={{ width: 48, height: 48, borderRadius: 12, background: 'linear-gradient(135deg, #6d5cdd, #0891b2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
            🔗
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: 15, fontWeight: 700, color: '#1a1a2e' }}>Infra Map</span>
              <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 4, background: 'rgba(109,92,221,0.15)', color: '#6d5cdd', fontWeight: 700, letterSpacing: '0.05em' }}>JOIN VIEW</span>
            </div>
            <div style={{ fontSize: 12, color: '#6b7a99', lineHeight: 1.6 }}>
              End-to-end view linking Listener Rules → EB Environments → EC2 Instances via host header. See host header, environment name, and private IP in one place.
            </div>
          </div>
        </div>
      </div>

      <p style={{ marginTop: 40, fontSize: 11, color: '#c0c8e0' }}>
        FinAlyzer Infrastructure · ap-south-1 · Data refreshes every hour
      </p>
    </div>
  );
}

function HomeCard({ icon, title, desc, color, page }) {
  return (
    <div
      onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: page }))}
      style={{
        background: '#ffffff', border: '1.5px solid rgba(109,92,221,0.15)',
        borderRadius: 14, padding: '24px 22px', width: 200,
        cursor: 'pointer', textAlign: 'left',
        transition: 'transform 0.15s, box-shadow 0.15s',
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(109,92,221,0.15)'; e.currentTarget.style.borderColor = 'rgba(109,92,221,0.35)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'; e.currentTarget.style.borderColor = 'rgba(109,92,221,0.15)'; }}
    >
      <div style={{ width: 40, height: 40, borderRadius: 10, background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, marginBottom: 14, color }}>
        {icon}
      </div>
      <div style={{ fontSize: 14, fontWeight: 700, color: '#1a1a2e', marginBottom: 8 }}>{title}</div>
      <div style={{ fontSize: 12, color: '#6b7a99', lineHeight: 1.6 }}>{desc}</div>
    </div>
  );
}