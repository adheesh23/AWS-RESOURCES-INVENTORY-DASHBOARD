import { useEffect, useState } from 'react';
import { generateClient } from 'aws-amplify/api';

const client = generateClient();

const LIST_WAF = `
  query ListWAFWebACLs {
    listWAFWebACLs(limit: 2000) {
      items {
        WebACLArn
        AccountID
        AccountName
        WebACLId
        Name
        Scope
        DefaultAction
        Capacity
        ManagedByFirewallManager
        RuleCount
        SampledRequestsEnabled
        CloudWatchMetricsEnabled
        LoggingEnabled
        LogDestination
        AssociatedResourceCount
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

function ActionBadge({ action }) {
  const a = (action || '').toLowerCase();
  const cfg = {
    allow: { bg: 'rgba(5,150,105,0.1)',  color: '#059669', border: 'rgba(5,150,105,0.3)'  },
    block: { bg: 'rgba(220,38,38,0.08)', color: '#dc2626', border: 'rgba(220,38,38,0.25)' },
  };
  const c = cfg[a] || { bg: 'rgba(100,116,139,0.1)', color: '#64748b', border: 'rgba(100,116,139,0.3)' };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
      background: c.bg, color: c.color, border: `1px solid ${c.border}`,
      letterSpacing: '0.03em', textTransform: 'uppercase'
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: c.color, display: 'inline-block' }} />
      {action || '—'}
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

const WAF_COLUMNS = [
  { key: 'AccountID',                label: 'Account ID',            mono: true,  accent: true, group: true  },
  {key: 'AccountName',               label: 'Account Name',          mono: false, bold: true},
  { key: 'Name',                     label: 'Web ACL Name',          mono: false, bold: true, minWidth: 200  },
  { key: 'Scope',                    label: 'Scope',                 mono: false                             },
  { key: 'DefaultAction',            label: 'Default Action',        badge: 'action'                        },
  { key: 'RuleCount',                label: 'Rules',                 mono: true                              },
  { key: 'Capacity',                 label: 'Capacity (WCU)',        mono: true                              },
  { key: 'ManagedByFirewallManager', label: 'Firewall Manager',      bool: true,  group: true                },
  { key: 'LoggingEnabled',           label: 'Logging',               bool: true                              },
  { key: 'LogDestination',           label: 'Log Destination',       mono: true,  truncate: 260, tooltip: true },
  { key: 'SampledRequestsEnabled',   label: 'Sampled Requests',      bool: true,  group: true                },
  { key: 'CloudWatchMetricsEnabled', label: 'CloudWatch Metrics',    bool: true                              },
  { key: 'AssociatedResourceCount',  label: 'Associated Resources',  mono: true                              },
  { key: 'WebACLId',                 label: 'Web ACL ID',            mono: true,  group: true                },
  { key: 'WebACLArn',                label: 'Web ACL ARN',           mono: true,  truncate: 280, tooltip: true },
  { key: 'LastUpdated',              label: 'Last Updated',          mono: true,  group: true                },
];

export default function WAFPage() {
  const [allACLs,        setAllACLs]        = useState([]);
  const [filtered,       setFiltered]       = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [error,          setError]          = useState(null);
  const [currentPage,    setCurrentPage]    = useState(1);

  const [search,         setSearch]         = useState('');
  const [accountFilter,  setAccountFilter]  = useState('');
  const [scopeFilter,    setScopeFilter]    = useState('');
  const [actionFilter,   setActionFilter]   = useState('');
  const [loggingFilter,  setLoggingFilter]  = useState('');
  const [fwMgrFilter,    setFwMgrFilter]    = useState('');
  const [cwFilter,       setCwFilter]       = useState('');

  useEffect(() => {
    async function fetchAll() {
      try {
        const response = await client.graphql({
          query: LIST_WAF,
          variables: { limit: 2000 }
        });
        const items = response.data.listWAFWebACLs.items || [];
        setAllACLs(items);
        setFiltered(items);
      } catch (err) {
        console.error('Error fetching WAF data:', err);
        setError('Failed to connect to WAF inventory. Check your AppSync configuration.');
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, []);

  useEffect(() => {
    let result = allACLs;
    if (search)        { const term = search.toLowerCase(); result = result.filter(i => Object.values(i).some(v => String(v).toLowerCase().includes(term))); }
    if (accountFilter) result = result.filter(i => i.AccountName === accountFilter);
    if (scopeFilter)   result = result.filter(i => i.Scope === scopeFilter);
    if (actionFilter)  result = result.filter(i => i.DefaultAction === actionFilter);
    if (loggingFilter) result = result.filter(i => i.LoggingEnabled === (loggingFilter === 'true'));
    if (fwMgrFilter)   result = result.filter(i => i.ManagedByFirewallManager === (fwMgrFilter === 'true'));
    if (cwFilter)      result = result.filter(i => i.CloudWatchMetricsEnabled === (cwFilter === 'true'));
    setFiltered(result);
    setCurrentPage(1);
  }, [search, accountFilter, scopeFilter, actionFilter, loggingFilter, fwMgrFilter, cwFilter, allACLs]);

  const unique = key => [...new Set(allACLs.map(i => i[key]).filter(v => v !== null && v !== undefined && v !== '')).values()].sort().map(v => ({ value: String(v), label: String(v) }));
  const totalPages    = Math.ceil(filtered.length / ROWS_PER_PAGE);
  const paginatedRows = filtered.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);

  const activeFilterCount = [search, accountFilter, scopeFilter, actionFilter, loggingFilter, fwMgrFilter, cwFilter].filter(Boolean).length;

  function resetAllFilters() {
    setSearch(''); setAccountFilter(''); setScopeFilter(''); setActionFilter('');
    setLoggingFilter(''); setFwMgrFilter(''); setCwFilter('');
  }

  const counts = {
    total:      allACLs.length,
    allow:      allACLs.filter(i => i.DefaultAction === 'Allow').length,
    block:      allACLs.filter(i => i.DefaultAction === 'Block').length,
    logging:    allACLs.filter(i => i.LoggingEnabled === true).length,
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

    .waf-dashboard { animation: fadeIn 0.35s ease forwards; }
    .waf-table-row { transition: background 0.1s; }
    .waf-table-row:hover { background: #eceeff !important; }

    .page-btn-waf {
      padding: 6px 11px; font-size: 12px; border-radius: 7px; cursor: pointer;
      border: 1.5px solid var(--border); background: var(--surface);
      color: var(--text-muted); font-family: Arial, Helvetica, sans-serif; font-weight: 500;
      transition: all 0.15s;
    }
    .page-btn-waf:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); background: var(--accent-dim); }
    .page-btn-waf:disabled { opacity: 0.35; cursor: not-allowed; }
    .page-btn-waf.active { background: var(--accent); color: #fff; border-color: var(--accent); font-weight: 700; box-shadow: 0 2px 8px rgba(109,92,221,0.3); }

    .waf-search-wrap { position: relative; }
    .waf-search-wrap svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); pointer-events: none; }
    .waf-search-input {
      width: 300px; padding: 8px 12px 8px 34px; font-size: 12px; border-radius: 7px;
      border: 1.5px solid var(--border); background: #fff;
      color: var(--text); outline: none; font-family: Arial, Helvetica, sans-serif;
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .waf-search-input::placeholder { color: var(--text-dim); }
    .waf-search-input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(109,92,221,0.12); }
    select:focus { border-color: var(--accent) !important; box-shadow: 0 0 0 3px rgba(109,92,221,0.12) !important; outline: none; }
    select option { background: #fff; color: #1a1a2e; }
  `;

  if (loading) return (
    <>
      <style>{css}</style>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 16, background: 'var(--bg)' }}>
        <div style={{ width: 32, height: 32, borderRadius: '50%', border: '2.5px solid #dde1f0', borderTop: '2.5px solid var(--accent)', animation: 'spin 0.8s linear infinite' }} />
        <span style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 500 }}>Fetching WAF inventory...</span>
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
      <div className="waf-dashboard" style={{ padding: '28px 32px', minHeight: '100%', background: 'var(--bg)' }}>

        {/* Summary Cards */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
          <SummaryCard label="Total Web ACLs"  value={counts.total}   gradient="linear-gradient(135deg, #6d5cdd 0%, #9b8bf4 100%)" sub={`${filtered.length} matching filters`} />
          <SummaryCard label="Default Allow"   value={counts.allow}   gradient="linear-gradient(135deg, #059669 0%, #34d399 100%)" sub={`${Math.round(counts.allow   / counts.total * 100) || 0}% of ACLs`} />
          <SummaryCard label="Default Block"   value={counts.block}   gradient="linear-gradient(135deg, #dc2626 0%, #fb7185 100%)" sub={`${Math.round(counts.block   / counts.total * 100) || 0}% of ACLs`} />
          <SummaryCard label="Logging Enabled" value={counts.logging} gradient="linear-gradient(135deg, #0891b2 0%, #22d3ee 100%)" sub={`${Math.round(counts.logging / counts.total * 100) || 0}% of ACLs`} />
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

          {/* Search row */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14, alignItems: 'flex-end' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Search</label>
              <div className="waf-search-wrap">
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#7b82a8" strokeWidth="2.5">
                  <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
                </svg>
                <input className="waf-search-input" placeholder="Search all fields..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
            </div>
          </div>

          {/* Filter row 1 */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14, alignItems: 'flex-end' }}>
            <FilterSelect label="Account"        value={accountFilter} onChange={setAccountFilter} allLabel="All accounts" options={unique('AccountName')} />
            <FilterSelect label="Scope"          value={scopeFilter}   onChange={setScopeFilter}   allLabel="All scopes"   options={[{ value: 'REGIONAL', label: 'Regional' }, { value: 'CLOUDFRONT', label: 'CloudFront' }]} />
            <FilterSelect label="Default Action" value={actionFilter}  onChange={setActionFilter}  allLabel="All actions"  options={[{ value: 'Allow', label: 'Allow' }, { value: 'Block', label: 'Block' }]} />
          </div>

          {/* Filter row 2 */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <FilterSelect label="Logging"          value={loggingFilter} onChange={setLoggingFilter} allLabel="All" options={[{ value: 'true', label: 'Enabled' }, { value: 'false', label: 'Disabled' }]} />
            <FilterSelect label="Firewall Manager" value={fwMgrFilter}   onChange={setFwMgrFilter}   allLabel="All" options={[{ value: 'true', label: 'Managed' }, { value: 'false', label: 'Not Managed' }]} />
            <FilterSelect label="CloudWatch"       value={cwFilter}      onChange={setCwFilter}      allLabel="All" options={[{ value: 'true', label: 'Enabled' }, { value: 'false', label: 'Disabled' }]} />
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
              &nbsp;Web ACLs
              {activeFilterCount > 0 && <span> &nbsp;(from {allACLs.length} total)</span>}
            </span>
            <span style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 11 }}>
              {WAF_COLUMNS.length} columns &nbsp;·&nbsp; {ROWS_PER_PAGE} rows / page
            </span>
          </div>
        </div>

        {/* Table */}
        <div style={{ background: '#fff', border: '1.5px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: '0 2px 8px rgba(109,92,221,0.06)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: 'var(--surface2)', borderBottom: '2px solid var(--border)' }}>
                  {WAF_COLUMNS.map((col) => (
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
                    <td colSpan={WAF_COLUMNS.length} style={{ padding: '60px 40px', textAlign: 'center' }}>
                      <div style={{ fontSize: 28, marginBottom: 12 }}>🔍</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>No Web ACLs match the current filters</div>
                      <button onClick={resetAllFilters} style={{ padding: '7px 16px', fontSize: 12, borderRadius: 7, cursor: 'pointer', border: '1.5px solid var(--border)', background: 'var(--surface2)', color: 'var(--text-muted)', fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 500 }}>
                        Clear filters
                      </button>
                    </td>
                  </tr>
                ) : paginatedRows.map((acl, idx) => (
                  <tr key={acl.WebACLArn || idx} className="waf-table-row" style={{ borderBottom: '1px solid var(--border)', background: idx % 2 === 0 ? '#fff' : 'var(--surface2)' }}>
                    {WAF_COLUMNS.map((col) => {
                      const v = acl[col.key];
                      const cellStyle = {
                        padding: '10px 14px',
                        borderRight: '1px solid var(--border)',
                        borderLeft: col.group ? '2px solid rgba(109,92,221,0.15)' : undefined,
                        whiteSpace: 'nowrap',
                      };

                      if (col.bool) {
                        return <td key={col.key} style={{ ...cellStyle, textAlign: 'center' }}><BoolCell value={v} /></td>;
                      }

                      if (col.badge === 'action') {
                        return <td key={col.key} style={cellStyle}><ActionBadge action={v} /></td>;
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
            <button className="page-btn-waf" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>«</button>
            <button className="page-btn-waf" onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1}>‹ Prev</button>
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
                  : <button key={p} className={`page-btn-waf ${currentPage === p ? 'active' : ''}`} onClick={() => setCurrentPage(p)}>{p}</button>
              )}
            <button className="page-btn-waf" onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages || totalPages === 0}>Next ›</button>
            <button className="page-btn-waf" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}>»</button>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', fontFamily: 'Arial, Helvetica, sans-serif' }}>
            FinAlyzer · WAF Inventory · ap-south-1
          </div>
        </div>

      </div>
    </>
  );
}