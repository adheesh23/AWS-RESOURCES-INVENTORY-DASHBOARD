import { useEffect, useState } from 'react';
import { generateClient } from 'aws-amplify/api';

const client = generateClient();

const LIST_EC2 = `
  query ListEC2Instances {
    listEC2INVENTORYDETAILSTESTS(limit: 500) {
      items {
        InstanceId
        AccountID
        DC_Account_Name
        Name
        InstanceType
        EC2_State
        EC2_StateReason
        StateReason_Code
        StateTransitionReason
        PlatformDetails
        PrivateIpAddress
        PublicIpAddress
        Placement_AZ
        VpcId
        VPC_CIDR
        SubnetId
        KeyName
        ImageId
        RootDeviceName
        SourceDestCheck
        IamInstanceProfile_Arn
        SecurityGroup_name
        SecurityGroup_Id
        LaunchTime
        EC2_VM
        Usage
        Active_Private_Key
        Hosting_Model
        Operational_Mode
        CNTRL_STOP
        CNTRL_START
        FINDB_BACKUP_PROD
        Prometheus_mysql
        Prometheus_jmx
        SFTP_Clients
        EB_Environment_Name
        EB_Environment_Id
        CF_Logical_Id
        CF_Stack_Name
        CF_Stack_Id
        LastUpdated
      }
      nextToken
    }
  }
`;

const ROWS_PER_PAGE = 20;

function val(v) {
  if (v === null || v === undefined || v === '') return '—';
  return String(v);
}

function BoolCell({ value }) {
  if (value === null || value === undefined) return <span style={{ color: 'var(--text-dim)' }}>—</span>;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600,
      background: value ? 'rgba(5,150,105,0.1)' : 'rgba(220,38,38,0.08)',
      color: value ? '#059669' : '#dc2626',
      border: `1px solid ${value ? 'rgba(5,150,105,0.25)' : 'rgba(220,38,38,0.2)'}`,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: value ? '#059669' : '#dc2626', display: 'inline-block' }} />
      {String(value)}
    </span>
  );
}

function StateBadge({ state }) {
  const s = (state || '').toLowerCase();
  const config = {
    running:    { bg: 'rgba(5,150,105,0.1)',  color: '#059669', border: 'rgba(5,150,105,0.3)',  dot: '#059669' },
    stopped:    { bg: 'rgba(220,38,38,0.08)', color: '#dc2626', border: 'rgba(220,38,38,0.25)', dot: '#dc2626' },
    terminated: { bg: 'rgba(217,119,6,0.1)',  color: '#d97706', border: 'rgba(217,119,6,0.3)',  dot: '#d97706' },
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
      {state}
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

const COLUMNS = [
  { key: 'InstanceId',             label: 'Instance ID',        mono: true,  accent: true,  group: true  },
  { key: 'DC_Account_Name',        label: 'Account Name',       mono: false                              },
  { key: 'Hosting_Model',          label: 'HOSTING MODEL',      mono: false                              },
  { key: 'Name',                   label: 'Name',               mono: false, bold: true, minWidth: 120, wrap: true },
  { key: 'Usage',                  label: 'Usage',              mono: false                              },
  { key: 'Operational_Mode',       label: 'OP MODE',            mono: false                              },
  { key: 'InstanceType',           label: 'EC2 Type',           mono: true,  badge: 'type', group: true  },
  { key: 'EC2_State',              label: 'STATE',              mono: false, badge: 'state'              },
  { key: 'CNTRL_STOP',             label: 'CNTRL STOP',         bool: true,  group: true                 },
  { key: 'CNTRL_START',            label: 'CNTRL START',        bool: true                               },
  { key: 'Active_Private_Key',     label: 'Active Private Key', mono: false                              },
  { key: 'EC2_VM',                 label: 'EC2 Purpose',        mono: false                              },
  { key: 'Placement_AZ',           label: 'Availabilty Zone',   mono: true,  group: true                 },
  { key: 'PrivateIpAddress',       label: 'Private IP',         mono: true                               },
  { key: 'PublicIpAddress',        label: 'Public IP',          mono: true                               },
  { key: 'KeyName',                label: 'Key Name',           mono: false                              },
  { key: 'SecurityGroup_name',     label: 'Security Group',     mono: false, group: true, truncate: 140  },
  { key: 'LaunchTime',             label: 'Launch Time',        mono: true,  group: true                 },
  { key: 'VpcId',                  label: 'VPC ID',             mono: true                               },
  { key: 'SubnetId',               label: 'Subnet ID',          mono: true                               },
  { key: 'Prometheus_mysql',       label: 'PROM MYSQL',         bool: true                               },
  { key: 'Prometheus_jmx',         label: 'PROM JMX',           bool: true                               },
  { key: 'FINDB_BACKUP_PROD',      label: 'FINDB BACKUP',       mono: false                              },
  { key: 'EB_Environment_Name',    label: 'EB ENVIRONMENT',     mono: false, group: true, truncate: 180  },
  { key: 'CF_Stack_Name',          label: 'CF STACK',           mono: false, group: true, truncate: 180  },
  { key: 'PlatformDetails',        label: 'Platform',           mono: false, group: true                 },
  { key: 'LastUpdated',            label: 'LAST UPDATED',       mono: true,  group: true                 },
];

export default function EC2Page() {
  const [allInstances,      setAllInstances]      = useState([]);
  const [filtered,          setFiltered]          = useState([]);
  const [loading,           setLoading]           = useState(true);
  const [error,             setError]             = useState(null);
  const [currentPage,       setCurrentPage]       = useState(1);

  const [search,            setSearch]            = useState('');
  const [stateFilter,       setStateFilter]       = useState('');
  const [typeFilter,        setTypeFilter]        = useState('');
  const [azFilter,          setAzFilter]          = useState('');
  const [hostingFilter,     setHostingFilter]     = useState('');
  const [opModeFilter,      setOpModeFilter]      = useState('');
  const [promMysqlFilter,   setPromMysqlFilter]   = useState('');
  const [promJmxFilter,     setPromJmxFilter]     = useState('');
  const [ctrlStopFilter,    setCtrlStopFilter]    = useState('');
  const [ctrlStartFilter,   setCtrlStartFilter]   = useState('');
  const [findbFilter,       setFindbFilter]       = useState('');
  const [accountFilter,     setAccountFilter]     = useState('');
  const [hasPublicIP,       setHasPublicIP]       = useState(false);
  const [hasEB,             setHasEB]             = useState(false);
  const [usageFilter,       setUsageFilter]       = useState('');
  const [ec2PurposeFilter,  setPurposeFilter]     = useState('');
  const [findbMysql8Filter, setFindbMysql8Filter] = useState(false);
  const [nonSmallFilter,    setNonSmallFilter]    = useState(false);

  useEffect(() => {
    async function fetchAll() {
      try {
        const response = await client.graphql({
          query: LIST_EC2,
          variables: { limit: 2000 }
        });
        const items = response.data.listEC2INVENTORYDETAILSTESTS.items || [];
        setAllInstances(items);
        setFiltered(items);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to connect to EC2 inventory. Check your AppSync configuration.');
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, []);

  useEffect(() => {
    let result = allInstances;
    if (search) {
      const term = search.toLowerCase();
      result = result.filter(inst => Object.values(inst).some(v => String(v).toLowerCase().includes(term)));
    }
    if (stateFilter)      result = result.filter(i => i.EC2_State === stateFilter);
    if (typeFilter)       result = result.filter(i => i.InstanceType === typeFilter);
    if (ec2PurposeFilter) result = result.filter(i => i.EC2_VM === ec2PurposeFilter);
    if (azFilter)         result = result.filter(i => i.Placement_AZ === azFilter);
    if (hostingFilter)    result = result.filter(i => i.Hosting_Model === hostingFilter);
    if (opModeFilter)     result = result.filter(i => i.Operational_Mode === opModeFilter);
    if (usageFilter)      result = result.filter(i => i.Usage === usageFilter);
    if (findbFilter)      result = result.filter(i => i.FINDB_BACKUP_PROD === findbFilter);
    if (accountFilter)    result = result.filter(i => i.DC_Account_Name === accountFilter);
    if (promMysqlFilter)  result = result.filter(i => i.Prometheus_mysql === (promMysqlFilter === 'true'));
    if (promJmxFilter)    result = result.filter(i => i.Prometheus_jmx === (promJmxFilter === 'true'));
    if (ctrlStopFilter)   result = result.filter(i => i.CNTRL_STOP === (ctrlStopFilter === 'true'));
    if (ctrlStartFilter)  result = result.filter(i => i.CNTRL_START === (ctrlStartFilter === 'true'));
    if (hasPublicIP)      result = result.filter(i => i.PublicIpAddress && i.PublicIpAddress !== '');
    if (hasEB)            result = result.filter(i => i.EB_Environment_Name && i.EB_Environment_Name !== '');
    if (findbMysql8Filter)result = result.filter(i => i.EC2_VM === 'FINDB-MySQL8');
    if (nonSmallFilter)   result = result.filter(i => {
      const t = (i.InstanceType || '').toLowerCase();
      return !t.endsWith('.nano') && !t.endsWith('.micro') && !t.endsWith('.small');
    });
    setFiltered(result);
    setCurrentPage(1);
  }, [
    search, stateFilter, typeFilter, ec2PurposeFilter, azFilter, hostingFilter, opModeFilter,
    usageFilter, promMysqlFilter, promJmxFilter, ctrlStopFilter, ctrlStartFilter,
    findbFilter, accountFilter, hasPublicIP, hasEB, findbMysql8Filter, nonSmallFilter, allInstances
  ]);

  const unique = (key) => [...new Set(allInstances.map(i => i[key]).filter(Boolean))].sort().map(v => ({ value: v, label: v }));
  const totalPages    = Math.ceil(filtered.length / ROWS_PER_PAGE);
  const paginatedRows = filtered.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);

  const activeFilterCount =
    [search, stateFilter, typeFilter, ec2PurposeFilter, azFilter, hostingFilter, opModeFilter, usageFilter,
     promMysqlFilter, promJmxFilter, ctrlStopFilter, ctrlStartFilter, findbFilter, accountFilter].filter(Boolean).length
    + (hasPublicIP ? 1 : 0) + (hasEB ? 1 : 0) + (findbMysql8Filter ? 1 : 0) + (nonSmallFilter ? 1 : 0);

  function resetAllFilters() {
    setSearch(''); setStateFilter(''); setTypeFilter(''); setPurposeFilter(''); setAzFilter('');
    setHostingFilter(''); setUsageFilter(''); setOpModeFilter(''); setPromMysqlFilter('');
    setPromJmxFilter(''); setCtrlStopFilter(''); setCtrlStartFilter('');
    setFindbFilter(''); setAccountFilter('');
    setHasPublicIP(false); setHasEB(false); setFindbMysql8Filter(false); setNonSmallFilter(false);
  }

  const counts = {
    total:      allInstances.length,
    running:    allInstances.filter(i => i.EC2_State === 'running').length,
    stopped:    allInstances.filter(i => i.EC2_State === 'stopped').length,
    terminated: allInstances.filter(i => i.EC2_State === 'terminated').length,
  };

  const css = `
    :root {
      --bg:         #f4f5fb;
      --surface:    #ffffff;
      --surface2:   #f0f1f8;
      --surface3:   #e8eaf4;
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

    .ec2-dashboard { animation: fadeIn 0.35s ease forwards; }
    .table-row { transition: background 0.1s; }
    .table-row:hover { background: #eceeff !important; }

    .page-btn {
      padding: 6px 11px; font-size: 12px; border-radius: 7px; cursor: pointer;
      border: 1.5px solid var(--border); background: var(--surface);
      color: var(--text-muted); font-family: Arial, Helvetica, sans-serif; font-weight: 500;
      transition: all 0.15s;
    }
    .page-btn:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); background: var(--accent-dim); }
    .page-btn:disabled { opacity: 0.35; cursor: not-allowed; }
    .page-btn.active { background: var(--accent); color: #fff; border-color: var(--accent); font-weight: 700; box-shadow: 0 2px 8px rgba(109,92,221,0.3); }

    .toggle-chip {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 6px 13px; border-radius: 7px; cursor: pointer;
      border: 1.5px solid var(--border); background: var(--surface);
      font-size: 12px; color: var(--text-muted); font-family: Arial, Helvetica, sans-serif;
      font-weight: 500; transition: all 0.15s; user-select: none;
    }
    .toggle-chip:hover { border-color: var(--accent); color: var(--accent); }
    .toggle-chip.active { border-color: var(--accent); color: var(--accent); background: var(--accent-dim); font-weight: 600; }

    .search-wrap { position: relative; }
    .search-wrap svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); pointer-events: none; }
    .search-input {
      width: 300px; padding: 8px 12px 8px 34px; font-size: 12px; border-radius: 7px;
      border: 1.5px solid var(--border); background: #fff;
      color: var(--text); outline: none; font-family: Arial, Helvetica, sans-serif;
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .search-input::placeholder { color: var(--text-dim); }
    .search-input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(109,92,221,0.12); }
    select:focus { border-color: var(--accent) !important; box-shadow: 0 0 0 3px rgba(109,92,221,0.12) !important; outline: none; }
    select option { background: #fff; color: #1a1a2e; }
  `;

  if (loading) return (
    <>
      <style>{css}</style>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 16, background: 'var(--bg)' }}>
        <div style={{ width: 32, height: 32, borderRadius: '50%', border: '2.5px solid #dde1f0', borderTop: '2.5px solid var(--accent)', animation: 'spin 0.8s linear infinite' }} />
        <span style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 500 }}>Fetching EC2 inventory...</span>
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
      <div className="ec2-dashboard" style={{ padding: '28px 32px', minHeight: '100%', background: 'var(--bg)' }}>

        {/* Summary Cards */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
          <SummaryCard label="Total Instances" value={counts.total}      gradient="linear-gradient(135deg, #6d5cdd 0%, #9b8bf4 100%)" sub={`${filtered.length} matching filters`} />
          <SummaryCard label="Running"         value={counts.running}    gradient="linear-gradient(135deg, #0891b2 0%, #22d3ee 100%)" sub={`${Math.round(counts.running    / counts.total * 100) || 0}% of fleet`} />
          <SummaryCard label="Stopped"         value={counts.stopped}    gradient="linear-gradient(135deg, #dc2626 0%, #fb7185 100%)" sub={`${Math.round(counts.stopped    / counts.total * 100) || 0}% of fleet`} />
          <SummaryCard label="Terminated"      value={counts.terminated} gradient="linear-gradient(135deg, #d97706 0%, #fbbf24 100%)" sub={`${Math.round(counts.terminated / counts.total * 100) || 0}% of fleet`} />
        </div>

        {/* Filters + Quick Filters */}
        <div style={{ background: 'linear-gradient(135deg, #ede9ff 0%, #e0f2fe 100%)', border: '1.5px solid rgba(109,92,221,0.2)', borderRadius: 14, padding: '20px 24px', marginBottom: 20, boxShadow: '0 4px 16px rgba(109,92,221,0.08)', display: 'flex', gap: 0 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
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

            {/* Search row */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14, alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Search</label>
                <div className="search-wrap">
                  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#7b82a8" strokeWidth="2.5">
                    <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
                  </svg>
                  <input className="search-input" placeholder="Search all fields..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
              </div>
            </div>

            {/* Filter row 1 */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14, alignItems: 'flex-end' }}>
              <FilterSelect label="Account name"     value={accountFilter}   onChange={setAccountFilter}   allLabel="All accounts" options={unique('DC_Account_Name')} />
              <FilterSelect label="Hosting Model"    value={hostingFilter}   onChange={setHostingFilter}   allLabel="All models"   options={unique('Hosting_Model')} />
              <FilterSelect label="Operational Mode" value={opModeFilter}    onChange={setOpModeFilter}    allLabel="All modes"    options={unique('Operational_Mode')} />
              <FilterSelect label="Usage"            value={usageFilter}     onChange={setUsageFilter}     allLabel="All Usages"   options={unique('Usage')} />
            </div>

            {/* Filter row 2 */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14, alignItems: 'flex-end' }}>
              <FilterSelect label="State"       value={stateFilter}      onChange={setStateFilter}     allLabel="All states"   options={[{ value: 'running', label: 'Running' }, { value: 'stopped', label: 'Stopped' }, { value: 'terminated', label: 'Terminated' }]} />
              <FilterSelect label="EC2 Type"    value={typeFilter}       onChange={setTypeFilter}      allLabel="All types"    options={unique('InstanceType')} />
              <FilterSelect label="EC2 Purpose" value={ec2PurposeFilter} onChange={setPurposeFilter}   allLabel="All purposes" options={unique('EC2_VM')} />
              <FilterSelect label="CNTRL Stop"  value={ctrlStopFilter}   onChange={setCtrlStopFilter}  allLabel="All"          options={[{ value: 'true', label: 'true' }, { value: 'false', label: 'false' }]} />
              <FilterSelect label="CNTRL Start" value={ctrlStartFilter}  onChange={setCtrlStartFilter} allLabel="All"          options={[{ value: 'true', label: 'true' }, { value: 'false', label: 'false' }]} />
            </div>

            {/* Filter row 3 */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <FilterSelect label="Availabilty Zone" value={azFilter}        onChange={setAzFilter}        allLabel="All AZs" options={unique('Placement_AZ')} />
              <FilterSelect label="Prom MySQL"       value={promMysqlFilter} onChange={setPromMysqlFilter} allLabel="All"     options={[{ value: 'true', label: 'Enabled' }, { value: 'false', label: 'Disabled' }]} />
              <FilterSelect label="Prom JMX"         value={promJmxFilter}   onChange={setPromJmxFilter}   allLabel="All"     options={[{ value: 'true', label: 'Enabled' }, { value: 'false', label: 'Disabled' }]} />
              <FilterSelect label="FINDB Backup"     value={findbFilter}     onChange={setFindbFilter}     allLabel="All"     options={[{ value: 'Enabled', label: 'Enabled' }, { value: 'Disabled', label: 'Disabled' }]} />
            </div>

            {/* Result count bar */}
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid rgba(109,92,221,0.15)', fontSize: 12, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>
                Showing&nbsp;
                <span style={{ color: 'var(--text)', fontWeight: 700 }}>
                  {filtered.length === 0 ? 0 : (currentPage - 1) * ROWS_PER_PAGE + 1}–{Math.min(currentPage * ROWS_PER_PAGE, filtered.length)}
                </span>
                &nbsp;of&nbsp;
                <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{filtered.length}</span>
                &nbsp;instances
                {activeFilterCount > 0 && <span> &nbsp;(from {allInstances.length} total)</span>}
              </span>
              <span style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 11 }}>
                {COLUMNS.length} columns &nbsp;·&nbsp; {ROWS_PER_PAGE} rows / page
              </span>
            </div>
          </div>

          {/* Vertical divider */}
          <div style={{ width: '1.5px', background: 'rgba(109,92,221,0.2)', margin: '0 24px', flexShrink: 0 }} />

          {/* Quick Filters */}
          <div style={{ width: 200, flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Quick Filters
              </span>
              {(hasPublicIP || hasEB || findbMysql8Filter || nonSmallFilter) && (
                <button
                  onClick={() => { setHasPublicIP(false); setHasEB(false); setFindbMysql8Filter(false); setNonSmallFilter(false); }}
                  style={{ padding: '3px 10px', fontSize: 11, borderRadius: 7, cursor: 'pointer', border: '1.5px solid rgba(220,38,38,0.25)', background: 'rgba(220,38,38,0.06)', color: '#dc2626', fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 700 }}
                >
                  Clear
                </button>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'FINDB MySQL 8',        val: findbMysql8Filter, fn: setFindbMysql8Filter },
                { label: 'Elastic Beanstalk',    val: hasEB,             fn: setHasEB             },
                { label: 'Has Public IP',        val: hasPublicIP,       fn: setHasPublicIP       },
                { label: 'Non Micro/Nano/Small', val: nonSmallFilter,    fn: setNonSmallFilter    },
              ].map(f => (
                <div key={f.label} className={`toggle-chip ${f.val ? 'active' : ''}`} onClick={() => f.fn(!f.val)} style={{ fontSize: 12 }}>
                  <span style={{ width: 16, height: 16, borderRadius: 4, border: `1.5px solid ${f.val ? 'var(--accent)' : 'rgba(109,92,221,0.3)'}`, background: f.val ? 'var(--accent)' : 'transparent', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#fff', flexShrink: 0, transition: 'all 0.15s' }}>
                    {f.val ? '✓' : ''}
                  </span>
                  {f.label}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        <div style={{ background: '#fff', border: '1.5px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: '0 2px 8px rgba(109,92,221,0.06)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: 'var(--surface2)', borderBottom: '2px solid var(--border)' }}>
                  {COLUMNS.map((col) => (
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
                      <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>No instances match the current filters</div>
                      <button onClick={resetAllFilters} style={{ padding: '7px 16px', fontSize: 12, borderRadius: 7, cursor: 'pointer', border: '1.5px solid var(--border)', background: 'var(--surface2)', color: 'var(--text-muted)', fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 500 }}>
                        Clear filters
                      </button>
                    </td>
                  </tr>
                ) : paginatedRows.map((inst, idx) => (
                  <tr key={inst.InstanceId} className="table-row" style={{ borderBottom: '1px solid var(--border)', background: idx % 2 === 0 ? '#fff' : 'var(--surface2)' }}>
                    {COLUMNS.map((col) => {
                      const v = inst[col.key];
                      const cellStyle = {
                        padding: '10px 14px',
                        borderRight: '1px solid var(--border)',
                        borderLeft: col.group ? '2px solid rgba(109,92,221,0.15)' : undefined,
                      };

                      if (col.bool) {
                        return <td key={col.key} style={{ ...cellStyle, textAlign: 'center' }}><BoolCell value={v} /></td>;
                      }
                      if (col.badge === 'state') {
                        return <td key={col.key} style={cellStyle}><StateBadge state={v} /></td>;
                      }
                      if (col.badge === 'type') {
                        return (
                          <td key={col.key} style={{ ...cellStyle, whiteSpace: 'nowrap' }}>
                            <span style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 11, color: 'var(--accent)', background: 'var(--accent-dim)', padding: '2px 8px', borderRadius: 5, fontWeight: 500 }}>
                              {val(v)}
                            </span>
                          </td>
                        );
                      }

                      const isHoverColumn = col.key === 'Name' || col.key === 'SecurityGroup_name';

                      return (
                        <td key={col.key} style={{
                          ...cellStyle,
                          whiteSpace: col.wrap ? 'normal' : 'nowrap',
                          fontFamily: col.mono ? 'Arial, Helvetica, sans-serif' : 'Arial, Helvetica, sans-serif',
                          fontSize: col.mono ? 11 : 12,
                          color: col.accent ? 'var(--accent)' : col.bold ? 'var(--text)' : 'var(--text-muted)',
                          fontWeight: col.bold ? 600 : col.accent ? 500 : 400,
                        }}>
                          {isHoverColumn ? (
                            <span title={val(v)} style={{ display: 'inline-block', maxWidth: col.key === 'Name' ? 240 : 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', verticalAlign: 'bottom', cursor: 'default' }}>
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
            <button className="page-btn" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>«</button>
            <button className="page-btn" onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1}>‹ Prev</button>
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
                  : <button key={p} className={`page-btn ${currentPage === p ? 'active' : ''}`} onClick={() => setCurrentPage(p)}>{p}</button>
              )}
            <button className="page-btn" onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages || totalPages === 0}>Next ›</button>
            <button className="page-btn" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}>»</button>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', fontFamily: 'Arial, Helvetica, sans-serif' }}>
            FinAlyzer · EC2 Inventory · ap-south-1
          </div>
        </div>

      </div>
    </>
  );
}
