import { useEffect, useState } from 'react';
import { generateClient } from 'aws-amplify/api';

const client = generateClient();

// ── GraphQL queries (only fields we need for the join) ────────────────────────

const LIST_LR = `
  query ListListenerRules {
    listListenerRules(limit: 2000) {
      items {
        RuleArn
        AccountName
        LoadBalancerName
        Listener_Protocol
        Listener_Port
        Action_Type
        Host_Header_Value
        IsDefault
      }
    }
  }
`;

const LIST_EB = `
  query ListEBEnvironments {
    listEBEnvironments(limit: 2000) {
      items {
        EnvironmentName
        ApplicationName
        AccountName
        AccountID
        HostHeader
        Health
        HealthStatus
        Status
        RunningVersion
        Domain
        JDBC_Connection_String
        BASTION
      }
    }
  }
`;

const LIST_EC2 = `
  query ListEC2Instances {
    listEC2INVENTORYDETAILSTESTS(limit: 2000) {
      items {
        InstanceId
        Name
        EB_Environment_Name
        DC_Account_Name
        PrivateIpAddress
        PublicIpAddress
        EC2_State
        InstanceType
        Placement_AZ
        Active_Private_Key
        Operational_Mode
      }
    }
  }
`;

const ROWS_PER_PAGE = 20;

function val(v) {
  if (v === null || v === undefined || v === '') return '—';
  return String(v);
}

function StateBadge({ state }) {
  const s = (state || '').toLowerCase();
  const config = {
    running:  { bg: 'rgba(5,150,105,0.1)',  color: '#059669', border: 'rgba(5,150,105,0.3)',  dot: '#059669' },
    stopped:  { bg: 'rgba(220,38,38,0.08)', color: '#dc2626', border: 'rgba(220,38,38,0.25)', dot: '#dc2626' },
    terminated: { bg: 'rgba(217,119,6,0.1)', color: '#d97706', border: 'rgba(217,119,6,0.3)', dot: '#d97706' },
  };
  const c = config[s] || { bg: 'rgba(100,116,139,0.1)', color: '#64748b', border: 'rgba(100,116,139,0.3)', dot: '#64748b' };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
      background: c.bg, color: c.color, border: `1px solid ${c.border}`,
      letterSpacing: '0.03em', textTransform: 'uppercase'
    }}>
      <span style={{
        width: 5, height: 5, borderRadius: '50%', background: c.dot,
        boxShadow: s === 'running' ? `0 0 5px ${c.dot}` : 'none',
        animation: s === 'running' ? 'pulse 2s infinite' : 'none'
      }} />
      {state || '—'}
    </span>
  );
}

function HealthBadge({ health }) {
  const h = (health || '').toLowerCase();
  const cfg = {
    green: { bg: 'rgba(5,150,105,0.1)',       color: '#059669', border: 'rgba(5,150,105,0.3)',       dot: '#059669' },
    red:   { bg: 'rgba(220,38,38,0.08)',       color: '#dc2626', border: 'rgba(220,38,38,0.25)',      dot: '#dc2626' },
    grey:  { bg: 'rgba(107,114,128,0.08)',     color: '#6b7280', border: 'rgba(107,114,128,0.25)',    dot: '#6b7280' },
  };
  const c = cfg[h] || { bg: 'rgba(100,116,139,0.1)', color: '#64748b', border: 'rgba(100,116,139,0.3)', dot: '#64748b' };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
      background: c.bg, color: c.color, border: `1px solid ${c.border}`,
      letterSpacing: '0.03em', textTransform: 'uppercase'
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: c.dot, boxShadow: h === 'green' ? `0 0 5px ${c.dot}` : 'none', animation: h === 'green' ? 'pulse 2s infinite' : 'none' }} />
      {health || '—'}
    </span>
  );
}

function FilterSelect({ label, value, onChange, options, allLabel }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        {label}
      </label>
      <select value={value} onChange={e => onChange(e.target.value)} style={{
        padding: '7px 28px 7px 10px', fontSize: 12, borderRadius: 7,
        border: '1.5px solid var(--border)', background: '#fff',
        color: value ? 'var(--text)' : 'var(--text-muted)',
        outline: 'none', cursor: 'pointer', minWidth: 140,
        appearance: 'none',
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%236d5cdd'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
        fontFamily: 'Arial, Helvetica, sans-serif',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}>
        <option value="">{allLabel}</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function SummaryCard({ label, value, gradient, sub }) {
  return (
    <div
      style={{
        background: gradient, borderRadius: 14, padding: '22px 24px',
        flex: '1', minWidth: 160, position: 'relative', overflow: 'hidden',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
        transition: 'transform 0.15s, box-shadow 0.15s', border: 'none',
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 30px rgba(0,0,0,0.15)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.1)'; }}
    >
      <div style={{ position: 'absolute', top: -20, right: -20, width: 100, height: 100, borderRadius: '50%', background: 'rgba(255,255,255,0.1)' }} />
      <div style={{ position: 'absolute', bottom: -30, right: 20, width: 70, height: 70, borderRadius: '50%', background: 'rgba(255,255,255,0.07)' }} />
      <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.85)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>{label}</div>
      <div style={{ fontSize: 40, fontWeight: 800, color: '#ffffff', lineHeight: 1, marginBottom: 6, letterSpacing: '-1px' }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)', fontWeight: 500 }}>{sub}</div>}
    </div>
  );
}

// ── Column definitions ────────────────────────────────────────────────────────
const COLUMNS = [
  { key: 'AccountName',       label: 'Account',           mono: false, bold: true,  group: true  },
  { key: 'Operational_Mode',       label: 'OP MODE',            mono: false                              },
  { key: 'Host_Header_Value', label: 'FinAlyzer URL',       mono: true,  truncate: 260, tooltip: true, group: true },
  { key: 'PrivateIpAddress',  label: 'App Server IP',        mono: true,  accent: true               },
  { key: 'JDBC_Connection_String',  label: 'DB Server IP', mono: true, group: true,  extractIp: true              },
  { key: 'BASTION_EC2_IP', label: 'Bastion Server IP', mono: true, accent: true, group: true },
  { key: 'RunningVersion',    label: 'Running Version',   mono: false                             },
  { key: 'Active_Private_Key', label: 'Active Private Key', mono: false                            },
  { key: 'EC2_Name',          label: 'App Server Name',          mono: false, bold: true,  group: true, minWidth: 160  },
  { key: 'InstanceType',      label: 'App Instance Type',     mono: true                              },
  { key: 'EC2_State',         label: 'App Server State',         badge: 'state'                         },
  { key: 'DB_EC2_Name',   label: 'DB Server Name',  mono: false, bold: true   },
  { key: 'DB_EC2_Type',   label: 'DB Instance Type', mono: true                },
  { key: 'DB_EC2_State',  label: 'DB Server State',  badge: 'state'            },
  { key: 'LoadBalancerName',  label: 'ALB Name',     mono: false                             },
  { key: 'Listener_Protocol', label: 'ALB Protocol',          mono: false                             },
  { key: 'Listener_Port',     label: 'ALB Port',              mono: true                              },
  { key: 'ApplicationName',   label: 'EB Application',       mono: false                             },
  { key: 'EnvironmentName',   label: 'EB Environment',    mono: false, bold: true,  group: true, minWidth: 200  },
  { key: 'EB_Health',         label: 'EB Health',         badge: 'health'                        },
  { key: 'EB_HealthStatus',   label: 'EB Health Status',  mono: false                             },
  { key: 'EB_Status',         label: 'EB Status',         mono: false                             },
//   { key: 'Domain',            label: 'Domain',            mono: true,  truncate: 240, tooltip: true },
//   { key: 'InstanceId',        label: 'Instance ID',       mono: true                              },
//   { key: 'PublicIpAddress',   label: 'Public IP',         mono: true                              },
  { key: 'Placement_AZ',      label: 'EB AZ',                mono: true                              },
];

export default function InfraMapPage() {
  const [joinedRows,   setJoinedRows]   = useState([]);
  const [filtered,     setFiltered]     = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [loadingStage, setLoadingStage] = useState('Fetching Listener Rules...');
  const [error,        setError]        = useState(null);
  const [currentPage,  setCurrentPage]  = useState(1);

  const [search,       setSearch]       = useState('');
  const [accountFilter,setAccountFilter]= useState('');
  const [lbFilter,     setLbFilter]     = useState('');
  const [stateFilter,  setStateFilter]  = useState('');
  const [healthFilter, setHealthFilter] = useState('');
  const [appFilter,    setAppFilter]    = useState('');
  const [opModeFilter,      setOpModeFilter]      = useState('');

  // ── Fetch all three tables and join ────────────────────────────────────────
  useEffect(() => {
    async function fetchAndJoin() {
      try {
        // 1. Fetch Listener Rules
        setLoadingStage('Fetching Listener Rules...');
        const lrResp  = await client.graphql({ query: LIST_LR,  variables: { limit: 2000 } });
        const lrItems = lrResp.data.listListenerRules.items || [];

        // 2. Fetch EB Environments
        setLoadingStage('Fetching EB Environments...');
        const ebResp  = await client.graphql({ query: LIST_EB,  variables: { limit: 2000 } });
        const ebItems = ebResp.data.listEBEnvironments.items || [];

        // 3. Fetch EC2 Instances
        setLoadingStage('Fetching EC2 Instances...');
        const ec2Resp  = await client.graphql({ query: LIST_EC2, variables: { limit: 2000 } });
        const ec2Items = ec2Resp.data.listEC2INVENTORYDETAILSTESTS.items || [];

        // ── Build lookup maps ───────────────────────────────────────────────
        // EB keyed by HostHeader (for LR → EB join)
        const ebByHostHeader = {};
        for (const env of ebItems) {
          const hh = (env.HostHeader || '').trim().toLowerCase();
          if (hh) {
            if (!ebByHostHeader[hh]) ebByHostHeader[hh] = [];
            ebByHostHeader[hh].push(env);
          }
        }

        // EC2 keyed by EB_Environment_Name (for EB → EC2 join)
        const ec2ByEnvName = {};
        for (const inst of ec2Items) {
          const envName = (inst.EB_Environment_Name || '').trim();
          if (envName) {
            if (!ec2ByEnvName[envName]) ec2ByEnvName[envName] = [];
            ec2ByEnvName[envName].push(inst);
          }
        }

        // EC2 keyed by PrivateIpAddress (for DB server lookup via JDBC IP)
        const ec2ByPrivateIp = {};
        for (const inst of ec2Items) {
          const ip = (inst.PrivateIpAddress || '').trim();
          if (ip) ec2ByPrivateIp[ip] = inst;
        }

        // EC2 keyed by Name (for Bastion lookup via EB BASTION field)
        const ec2ByName = {};
        for (const inst of ec2Items) {
          const name = (inst.Name || '').trim();
          if (name) ec2ByName[name] = inst;
        }

        // ── Perform the join ────────────────────────────────────────────────
        // LR → EB via Host_Header_Value ↔ HostHeader
        // EB → EC2 via EnvironmentName ↔ EB_Environment_Name
        // Skip default rules (no host header condition) and rules without a host header
        const rows = [];
        for (const lr of lrItems) {
          const hhRaw = (lr.Host_Header_Value || '').trim();
          if (!hhRaw) continue;

          // A single rule can have multiple host headers (comma-separated)
          const headers = hhRaw.split(',').map(h => h.trim().toLowerCase());

          for (const hh of headers) {
            const matchedEnvs = ebByHostHeader[hh] || [];

            if (matchedEnvs.length === 0) {
              // LR has a host header but no EB match — still show the row with EB/EC2 as blank
              const dbInst1 = {}; // no JDBC string available
              rows.push({
                // LR fields
                AccountName:       lr.AccountName || '',
                Host_Header_Value: hh,
                LoadBalancerName:  lr.LoadBalancerName || '',
                Listener_Protocol: lr.Listener_Protocol || '',
                Listener_Port:     lr.Listener_Port || '',
                Action_Type:       lr.Action_Type || '',
                // EB fields (blank)
                EnvironmentName:   '',
                ApplicationName:   '',
                EB_Health:         '',
                EB_HealthStatus:   '',
                EB_Status:         '',
                RunningVersion:    '',
                Domain:            '',
                JDBC_Connection_String: '',
                // EC2 fields (blank)
                EC2_Name:          '',
                InstanceId:        '',
                PrivateIpAddress:  '',
                PublicIpAddress:   '',
                EC2_State:         '',
                InstanceType:      '',
                Placement_AZ:      '',
                Active_Private_Key: '',
                Operational_Mode:   '',
                DB_EC2_Name:   '',
                DB_EC2_Type:   '',
                DB_EC2_State:  '',
                BASTION_EC2_IP: '',
              });
              continue;
            }

            for (const env of matchedEnvs) {
              const ec2List = ec2ByEnvName[env.EnvironmentName] || [];

              if (ec2List.length === 0) {
                // EB matched but no EC2 — one row with EC2 blank
                const dbIp2 = env.JDBC_Connection_String ? (env.JDBC_Connection_String.split('//')[1]?.split(':')[0] || '') : '';
                const dbInst2 = ec2ByPrivateIp[dbIp2] || {};
                const bastionInst2 = env.BASTION ? (ec2ByName[env.BASTION.trim()] || {}) : {};
                rows.push({
                  AccountName:       lr.AccountName || env.AccountName || '',
                  Host_Header_Value: hh,
                  LoadBalancerName:  lr.LoadBalancerName || '',
                  Listener_Protocol: lr.Listener_Protocol || '',
                  Listener_Port:     lr.Listener_Port || '',
                  Action_Type:       lr.Action_Type || '',
                  EnvironmentName:   env.EnvironmentName || '',
                  ApplicationName:   env.ApplicationName || '',
                  EB_Health:         env.Health || '',
                  EB_HealthStatus:   env.HealthStatus || '',
                  EB_Status:         env.Status || '',
                  RunningVersion:    env.RunningVersion || '',
                  Domain:            env.Domain || '',
                  JDBC_Connection_String: env.JDBC_Connection_String || '',
                  EC2_Name:          '',
                  InstanceId:        '',
                  PrivateIpAddress:  '',
                  PublicIpAddress:   '',
                  EC2_State:         '',
                  InstanceType:      '',
                  Placement_AZ:      '',
                  Active_Private_Key: '',
                  Operational_Mode:   '',
                  DB_EC2_Name:   dbInst2.Name || '',
                  DB_EC2_Type:   dbInst2.InstanceType || '',
                  DB_EC2_State:  dbInst2.EC2_State || '',
                  BASTION_EC2_IP: bastionInst2.PublicIpAddress || bastionInst2.PrivateIpAddress || env.BASTION || '',
                });
                continue;
              }

              // Full match — one row per EC2 instance
              for (const inst of ec2List) {
                const dbIp3 = env.JDBC_Connection_String ? (env.JDBC_Connection_String.split('//')[1]?.split(':')[0] || '') : '';
                const dbInst3 = ec2ByPrivateIp[dbIp3] || {};
                const bastionInst3 = env.BASTION ? (ec2ByName[env.BASTION.trim()] || {}) : {};
                rows.push({
                  AccountName:       lr.AccountName || env.AccountName || '',
                  Host_Header_Value: hh,
                  LoadBalancerName:  lr.LoadBalancerName || '',
                  Listener_Protocol: lr.Listener_Protocol || '',
                  Listener_Port:     lr.Listener_Port || '',
                  Action_Type:       lr.Action_Type || '',
                  EnvironmentName:   env.EnvironmentName || '',
                  ApplicationName:   env.ApplicationName || '',
                  EB_Health:         env.Health || '',
                  EB_HealthStatus:   env.HealthStatus || '',
                  EB_Status:         env.Status || '',
                  RunningVersion:    env.RunningVersion || '',
                  Domain:            env.Domain || '',
                  JDBC_Connection_String: env.JDBC_Connection_String || '',
                  EC2_Name:          inst.Name || '',
                  InstanceId:        inst.InstanceId || '',
                  PrivateIpAddress:  inst.PrivateIpAddress || '',
                  PublicIpAddress:   inst.PublicIpAddress || '',
                  EC2_State:         inst.EC2_State || '',
                  InstanceType:      inst.InstanceType || '',
                  Placement_AZ:      inst.Placement_AZ || '',
                  Active_Private_Key: inst.Active_Private_Key || '',
                  Operational_Mode:  inst.Operational_Mode || '',
                  DB_EC2_Name:   dbInst3.Name || '',
                  DB_EC2_Type:   dbInst3.InstanceType || '',
                  DB_EC2_State:  dbInst3.EC2_State || '',
                  BASTION_EC2_IP: bastionInst3.PublicIpAddress || bastionInst3.PrivateIpAddress || env.BASTION || '',
                });
              }
            }
          }
        }

        setJoinedRows(rows);
        setFiltered(rows);
      } catch (err) {
        console.error('InfraMap join error:', err);
        setError('Failed to load one or more data sources. Check your AppSync configuration.');
      } finally {
        setLoading(false);
      }
    }
    fetchAndJoin();
  }, []);

  // ── Filters ───────────────────────────────────────────────────────────────
  useEffect(() => {
    let result = joinedRows;
    if (search)        { const term = search.toLowerCase(); result = result.filter(r => Object.values(r).some(v => String(v).toLowerCase().includes(term))); }
    if (accountFilter) result = result.filter(r => r.AccountName === accountFilter);
    if (lbFilter)      result = result.filter(r => r.LoadBalancerName === lbFilter);
    if (stateFilter)   result = result.filter(r => r.EC2_State === stateFilter);
    if (healthFilter)  result = result.filter(r => r.EB_HealthStatus === healthFilter);
    if (appFilter)     result = result.filter(r => r.ApplicationName === appFilter);
    if (opModeFilter)  result = result.filter(r => r.Operational_Mode === opModeFilter);
    setFiltered(result);
    setCurrentPage(1);
  }, [search, accountFilter, lbFilter, stateFilter, healthFilter, appFilter, joinedRows, opModeFilter]);

  const unique = key => [...new Set(joinedRows.map(r => r[key]).filter(Boolean))].sort().map(v => ({ value: v, label: v }));
  const totalPages    = Math.ceil(filtered.length / ROWS_PER_PAGE);
  const paginatedRows = filtered.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);
  const activeFilterCount = [search, accountFilter, lbFilter, stateFilter, healthFilter, appFilter].filter(Boolean).length;

  function resetAllFilters() {
    setSearch(''); setAccountFilter(''); setLbFilter(''); setStateFilter(''); setHealthFilter(''); setAppFilter(''); setOpModeFilter('');
  }

  const counts = {
    total:   joinedRows.length,
    running: joinedRows.filter(r => r.EC2_State === 'running').length,
    healthy: joinedRows.filter(r => r.EB_HealthStatus === 'Ok').length,
    noEC2:   joinedRows.filter(r => !r.InstanceId).length,
  };

  const css = `
    :root {
      --bg:         #f4f5fb;
      --surface:    #ffffff;
      --surface2:   #f0f1f8;
      --border:     rgba(109,92,221,0.15);
      --text:       #000000;
      --text-muted: #000000;
      --text-dim:   #000000;
      --accent:     #6d5cdd;
      --accent-dim: rgba(109,92,221,0.1);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: var(--bg); color: var(--text); font-family: Arial, Helvetica, sans-serif; min-height: 100vh; }

    ::-webkit-scrollbar { width: 5px; height: 5px; }
    ::-webkit-scrollbar-track { background: var(--surface2); }
    ::-webkit-scrollbar-thumb { background: #c5c8e8; border-radius: 4px; }
    ::-webkit-scrollbar-thumb:hover { background: var(--accent); }

    @keyframes pulse {
      0%, 100% { opacity: 1; box-shadow: 0 0 5px #059669; }
      50%       { opacity: 0.5; box-shadow: 0 0 2px #059669; }
    }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes spin { to { transform: rotate(360deg); } }

    .im-dashboard { animation: fadeIn 0.35s ease forwards; }
    .im-table-row { transition: background 0.1s; }
    .im-table-row:hover { background: #eceeff !important; }

    .page-btn-im {
      padding: 6px 11px; font-size: 12px; border-radius: 7px; cursor: pointer;
      border: 1.5px solid var(--border); background: var(--surface);
      color: var(--text-muted); font-family: Arial, Helvetica, sans-serif; font-weight: 500;
      transition: all 0.15s;
    }
    .page-btn-im:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); background: var(--accent-dim); }
    .page-btn-im:disabled { opacity: 0.35; cursor: not-allowed; }
    .page-btn-im.active { background: var(--accent); color: #fff; border-color: var(--accent); font-weight: 700; box-shadow: 0 2px 8px rgba(109,92,221,0.3); }

    .im-search-wrap { position: relative; }
    .im-search-wrap svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); pointer-events: none; }
    .im-search-input {
      width: 300px; padding: 8px 12px 8px 34px; font-size: 12px; border-radius: 7px;
      border: 1.5px solid var(--border); background: #fff;
      color: var(--text); outline: none; font-family: Arial, Helvetica, sans-serif;
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .im-search-input::placeholder { color: var(--text-dim); }
    .im-search-input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(109,92,221,0.12); }
    select:focus { border-color: var(--accent) !important; box-shadow: 0 0 0 3px rgba(109,92,221,0.12) !important; outline: none; }
    select option { background: #fff; color: #1a1a2e; }
  `;

  if (loading) return (
    <>
      <style>{css}</style>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 16, background: 'var(--bg)' }}>
        <div style={{ width: 32, height: 32, borderRadius: '50%', border: '2.5px solid #dde1f0', borderTop: '2.5px solid var(--accent)', animation: 'spin 0.8s linear infinite' }} />
        <span style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 500 }}>{loadingStage}</span>
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          {['Listener Rules', 'EB Environments', 'EC2 Instances'].map((s, i) => (
            <span key={s} style={{ fontSize: 10, padding: '2px 8px', borderRadius: 10, background: loadingStage.includes(s) ? 'var(--accent)' : 'var(--surface2)', color: loadingStage.includes(s) ? '#fff' : 'var(--text-muted)', fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 600 }}>
              {s}
            </span>
          ))}
        </div>
      </div>
    </>
  );

  if (error) return (
    <>
      <style>{css}</style>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: 'var(--bg)' }}>
        <div style={{ background: '#fff', border: '1.5px solid rgba(220,38,38,0.2)', borderRadius: 14, padding: '32px 40px', maxWidth: 480, textAlign: 'center', boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}>
          <div style={{ fontSize: 28, marginBottom: 12 }}>⚠️</div>
          <div style={{ color: '#dc2626', fontWeight: 700, marginBottom: 8 }}>Connection Error</div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{error}</div>
        </div>
      </div>
    </>
  );

  return (
    <>
      <style>{css}</style>
      <div className="im-dashboard" style={{ padding: '28px 32px', minHeight: '100%', background: 'var(--bg)' }}>

        {/* Header note */}
        <div style={{ marginBottom: 20, padding: '12px 16px', background: 'rgba(109,92,221,0.06)', border: '1px solid rgba(109,92,221,0.2)', borderRadius: 10, fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 16 }}>🔗</span>
          <span>
            Joined across <span style={{ fontWeight: 700, color: 'var(--accent)' }}>Listener Rules</span> → <span style={{ fontWeight: 700, color: 'var(--accent)' }}>Elastic Beanstalk</span> → <span style={{ fontWeight: 700, color: 'var(--accent)' }}>EC2</span> via Host Header · Environment Name. Each row represents one EC2 instance behind a listener rule.
          </span>
        </div>

        {/* Summary Cards */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
          <SummaryCard label="Total Mappings"   value={counts.total}   gradient="linear-gradient(135deg, #6d5cdd 0%, #9b8bf4 100%)" sub={`${filtered.length} matching filters`} />
          <SummaryCard label="EC2 Running"       value={counts.running} gradient="linear-gradient(135deg, #059669 0%, #34d399 100%)" sub={`${Math.round(counts.running / counts.total * 100) || 0}% of mappings`} />
          <SummaryCard label="EB Healthy (Ok)"   value={counts.healthy} gradient="linear-gradient(135deg, #0891b2 0%, #22d3ee 100%)" sub={`${Math.round(counts.healthy / counts.total * 100) || 0}% of mappings`} />
          <SummaryCard label="No EC2 Match"      value={counts.noEC2}   gradient="linear-gradient(135deg, #d97706 0%, #fbbf24 100%)" sub="LR/EB with no EC2 found" />
        </div>

        {/* Filters */}
        <div style={{ background: 'linear-gradient(135deg, #ede9ff 0%, #e0f2fe 100%)', border: '1.5px solid rgba(109,92,221,0.2)', borderRadius: 14, padding: '20px 24px', marginBottom: 20, boxShadow: '0 4px 16px rgba(109,92,221,0.08)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Filters
              {activeFilterCount > 0 && (
                <span style={{ marginLeft: 8, background: 'var(--accent)', color: '#fff', borderRadius: 10, padding: '1px 8px', fontSize: 10, fontWeight: 700 }}>
                  {activeFilterCount} active
                </span>
              )}
            </span>
            {activeFilterCount > 0 && (
              <button onClick={resetAllFilters} style={{ padding: '5px 13px', fontSize: 11, borderRadius: 7, cursor: 'pointer', border: '1.5px solid rgba(220,38,38,0.25)', background: 'rgba(220,38,38,0.06)', color: '#dc2626', fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 700 }}>
                Clear all
              </button>
            )}
          </div>

          {/* Search */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14, alignItems: 'flex-end' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Search</label>
              <div className="im-search-wrap">
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#7b82a8" strokeWidth="2.5">
                  <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
                </svg>
                <input className="im-search-input" placeholder="Search host header, environment, IP..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
            </div>
          </div>

          {/* Filter row */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <FilterSelect label="Account"       value={accountFilter} onChange={setAccountFilter} allLabel="All accounts"   options={unique('AccountName')} />
            <FilterSelect label="Load Balancer" value={lbFilter}      onChange={setLbFilter}      allLabel="All LBs"        options={unique('LoadBalancerName')} />
            <FilterSelect label="Application"   value={appFilter}     onChange={setAppFilter}     allLabel="All apps"       options={unique('ApplicationName')} />
            <FilterSelect label="EC2 State"     value={stateFilter}   onChange={setStateFilter}   allLabel="All states"     options={[{ value: 'running', label: 'Running' }, { value: 'stopped', label: 'Stopped' }, { value: 'terminated', label: 'Terminated' }]} />
            <FilterSelect label="EB Health"     value={healthFilter}  onChange={setHealthFilter}  allLabel="All"            options={[{ value: 'Ok', label: 'Ok' }, { value: 'Warning', label: 'Warning' }, { value: 'Degraded', label: 'Degraded' }, { value: 'Severe', label: 'Severe' }]} />
            <FilterSelect label="Operational Mode" value={opModeFilter}    onChange={setOpModeFilter}    allLabel="All modes"    options={unique('Operational_Mode')} />
          </div>

          {/* Result count */}
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid rgba(109,92,221,0.15)', fontSize: 12, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>
              Showing&nbsp;
              <span style={{ color: 'var(--text)', fontWeight: 700 }}>
                {filtered.length === 0 ? 0 : (currentPage - 1) * ROWS_PER_PAGE + 1}–{Math.min(currentPage * ROWS_PER_PAGE, filtered.length)}
              </span>
              &nbsp;of&nbsp;
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{filtered.length}</span>
              &nbsp;mappings
              {activeFilterCount > 0 && <span> &nbsp;(from {joinedRows.length} total)</span>}
            </span>
            <span style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 11 }}>
              {COLUMNS.length} columns &nbsp;·&nbsp; {ROWS_PER_PAGE} rows / page
            </span>
          </div>
        </div>

        {/* Table */}
        <div style={{ background: '#fff', border: '1.5px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: '0 2px 8px rgba(109,92,221,0.06)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: 'var(--surface2)', borderBottom: '2px solid var(--border)' }}>
                  {COLUMNS.map(col => (
                    <th key={col.key} style={{
                      padding: '10px 14px', textAlign: 'left',
                      fontSize: 10, fontWeight: 700, letterSpacing: '0.07em',
                      textTransform: 'uppercase', color: 'var(--text-muted)',
                      whiteSpace: 'nowrap',
                      borderRight: '1px solid var(--border)',
                      borderLeft: col.group ? '2px solid rgba(109,92,221,0.2)' : undefined,
                      minWidth: col.minWidth || undefined,
                    }}>
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginatedRows.length === 0 ? (
                  <tr>
                    <td colSpan={COLUMNS.length} style={{ padding: '60px 40px', textAlign: 'center' }}>
                      <div style={{ fontSize: 28, marginBottom: 12 }}>🔍</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>No mappings match the current filters</div>
                      <button onClick={resetAllFilters} style={{ padding: '7px 16px', fontSize: 12, borderRadius: 7, cursor: 'pointer', border: '1.5px solid var(--border)', background: 'var(--surface2)', color: 'var(--text-muted)', fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 500 }}>
                        Clear filters
                      </button>
                    </td>
                  </tr>
                ) : paginatedRows.map((row, idx) => (
                  <tr key={`${row.Host_Header_Value}-${row.InstanceId}-${idx}`} className="im-table-row" style={{ borderBottom: '1px solid var(--border)', background: idx % 2 === 0 ? '#fff' : 'var(--surface2)' }}>
                    {COLUMNS.map(col => {
                      const v = row[col.key];
                      const cellStyle = {
                        padding: '10px 14px',
                        borderRight: '1px solid var(--border)',
                        borderLeft: col.group ? '2px solid rgba(109,92,221,0.15)' : undefined,
                        whiteSpace: 'nowrap',
                      };

                      if (col.badge === 'state') return <td key={col.key} style={cellStyle}><StateBadge state={v} /></td>;
                      if (col.badge === 'health') return <td key={col.key} style={cellStyle}><HealthBadge health={v} /></td>;
                      if (col.extractIp && v) {
                        const ip = v.split('//')[1]?.split(':')[0] || v;
                        return <td key={col.key} style={{ ...cellStyle, fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 11, color: 'var(--accent)', fontWeight: 500 }}>{ip}</td>;
                      }

                      return (
                        <td key={col.key} style={{
                          ...cellStyle,
                          ...(col.truncate ? { maxWidth: col.truncate, overflow: 'hidden', textOverflow: 'ellipsis' } : {}),
                          fontFamily: 'Arial, Helvetica, sans-serif',
                          fontSize: col.mono ? 11 : 12,
                          color: col.accent ? 'var(--accent)' : col.bold ? 'var(--text)' : 'var(--text-muted)',
                          fontWeight: col.bold ? 600 : col.accent ? 500 : 400,
                        }}>
                          {col.tooltip && v ? (
                            <span title={val(v)} style={{ display: 'inline-block', maxWidth: col.truncate || 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', verticalAlign: 'bottom', cursor: 'default' }}>
                              {val(v)}
                            </span>
                          ) : (
                            <span style={{ display: 'inline-block', ...(col.truncate ? { maxWidth: col.truncate, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', verticalAlign: 'bottom' } : {}) }}>
                              {val(v)}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, flexWrap: 'wrap', gap: 10 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
            Page <span style={{ color: 'var(--text)', fontWeight: 700 }}>{currentPage}</span> of <span style={{ color: 'var(--text)', fontWeight: 700 }}>{totalPages || 1}</span>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button className="page-btn-im" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>«</button>
            <button className="page-btn-im" onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1}>‹ Prev</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || (p >= currentPage - 2 && p <= currentPage + 2))
              .reduce((acc, p, idx, arr) => {
                if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...');
                acc.push(p);
                return acc;
              }, [])
              .map((p, idx) =>
                p === '...'
                  ? <span key={`e${idx}`} style={{ color: 'var(--text-dim)', fontSize: 12, padding: '0 4px' }}>...</span>
                  : <button key={p} className={`page-btn-im ${currentPage === p ? 'active' : ''}`} onClick={() => setCurrentPage(p)}>{p}</button>
              )}
            <button className="page-btn-im" onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages || totalPages === 0}>Next ›</button>
            <button className="page-btn-im" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}>»</button>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', fontFamily: 'Arial, Helvetica, sans-serif' }}>
            FinAlyzer · Infra Map · LR → EB → EC2
          </div>
        </div>

      </div>
    </>
  );
}