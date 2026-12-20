import { useEffect, useState } from "react";
import {
  Activity, AlertTriangle, CheckCircle2,
  CircleDot, Clock3, RefreshCw, ShieldAlert
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie,
  PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from "recharts";
import { dashboardApi, getErrorMessage } from "../api/incidents.js";
import { formatDate, getSeverityTone, getStatusTone, relativeTime } from "../utils/incidents.js";
import { formatMttr, normalizeDashboard } from "../utils/dashboard.js";

const SEVERITY_COLORS = ["#f1777f", "#efaa73", "#d9c576", "#8d9eb2"];
const STATUS_COLORS = ["#e8757d", "#e4b85e", "#a886e5", "#6dbbc6", "#5abd88"];

function MetricCard({ label, value, note, icon: Icon, tone }) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={16} /></span></div>
      <strong className="metric-value">{value}</strong>
      <span className="metric-note">{note}</span>
    </article>
  );
}

function ChartTooltip({ active, payload, label, valueLabel = "Incidents" }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>
      <span><i style={{ background: payload[0].color || payload[0].payload.fill }} />{payload[0].value} {valueLabel.toLowerCase()}</span>
    </div>
  );
}

export default function Dashboard({ refreshKey, onOpenIncident, onToast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    dashboardApi.get(controller.signal)
      .then((response) => setData(normalizeDashboard(response)))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refreshKey, retryKey]);

  if (loading && !data) {
    return <div className="dashboard-loading"><span className="spinner" /> Loading live analytics…</div>;
  }
  if (error && !data) {
    return (
      <section className="error-panel dashboard-error">
        <div className="error-symbol"><AlertTriangle size={20} /></div>
        <h2>Dashboard analytics unavailable</h2>
        <p>{error}</p>
        <button className="button button-secondary" onClick={() => setRetryKey((key) => key + 1)}><RefreshCw size={15} /> Retry</button>
      </section>
    );
  }

  const analytics = data || normalizeDashboard();
  const totalSeverity = analytics.severityDistribution.reduce((sum, item) => sum + item.count, 0);
  const totalStatus = analytics.statusDistribution.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="dashboard-page">
      <section className="page-heading">
        <div>
          <div className="eyebrow heading-eyebrow"><span className="heading-dot" /> OPERATIONS OVERVIEW</div>
          <h1>Dashboard</h1>
          <p className="page-description">A live view of incident health and response performance.</p>
        </div>
        <span className="dashboard-live"><span className="pulse-dot" /> Live data {loading ? "· refreshing" : ""}</span>
      </section>
      {error && <div className="inline-warning"><AlertTriangle size={15} /> Couldn’t refresh analytics: {error}</div>}
      <section className="metric-grid" aria-label="Incident metrics">
        <MetricCard label="Total incidents" value={analytics.total} note="All recorded incidents" icon={Activity} tone="violet" />
        <MetricCard label="Open incidents" value={analytics.open} note="Currently active" icon={CircleDot} tone="amber" />
        <MetricCard label="Resolved" value={analytics.resolved} note="Currently resolved" icon={CheckCircle2} tone="green" />
        <MetricCard label="Critical · SEV-1" value={analytics.critical} note="Across all statuses" icon={ShieldAlert} tone="red" />
        <MetricCard label="Mean time to resolve" value={formatMttr(analytics.mttrMinutes)} note="Average of resolved incidents" icon={Clock3} tone="blue" />
      </section>

      <section className="dashboard-charts">
        <article className="surface-card chart-card trend-card">
          <header className="chart-header"><div><h2>Incident trend</h2><p>New incidents · last 7 days</p></div><span className="chart-legend"><i className="legend-violet" /> Created</span></header>
          {analytics.total === 0 ? <div className="chart-empty">Incident trends will appear as records are created.</div> : (
            <div className="trend-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.weeklyTrends} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                  <defs><linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8c7cff" stopOpacity={0.25} /><stop offset="95%" stopColor="#8c7cff" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke="#292a31" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(value) => new Date(`${value}T00:00:00Z`).toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" })} axisLine={false} tickLine={false} tick={{ fill: "#797b85", fontSize: 9 }} dy={8} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#797b85", fontSize: 9 }} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="count" stroke="#9284ff" strokeWidth={2} fill="url(#trendFill)" activeDot={{ r: 4, fill: "#a99eff", stroke: "#181722", strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>
        <article className="surface-card chart-card distribution-card">
          <header className="chart-header"><div><h2>Severity breakdown</h2><p>Incidents by severity</p></div><span className="chart-total">{totalSeverity} total</span></header>
          {totalSeverity === 0 ? <div className="chart-empty">No severity data to display.</div> : (
            <div className="severity-chart-wrap">
              <div className="donut-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics.severityDistribution} dataKey="count" nameKey="severity" innerRadius="69%" outerRadius="92%" paddingAngle={3} stroke="none">
                      {analytics.severityDistribution.map((item, index) => <Cell key={item.severity} fill={SEVERITY_COLORS[index]} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip valueLabel="Incidents" />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center"><strong>{totalSeverity}</strong><span>incidents</span></div>
              </div>
              <div className="chart-key">
                {analytics.severityDistribution.map((item, index) => (
                  <div className="chart-key-row" key={item.severity}><span className="chart-key-name"><i style={{ background: SEVERITY_COLORS[index] }} />{item.severity}</span><strong>{item.count}</strong></div>
                ))}
              </div>
            </div>
          )}
        </article>
      </section>

      <section className="dashboard-lower">
        <article className="surface-card chart-card status-chart-card">
          <header className="chart-header"><div><h2>Status distribution</h2><p>Current incident lifecycle</p></div><span className="chart-total">{totalStatus} total</span></header>
          {totalStatus === 0 ? <div className="chart-empty">No status data to display.</div> : (
            <div className="status-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.statusDistribution} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="#292a31" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="status" axisLine={false} tickLine={false} tick={{ fill: "#898b95", fontSize: 9 }} interval={0} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#797b85", fontSize: 9 }} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={34}>
                    {analytics.statusDistribution.map((item, index) => <Cell key={item.status} fill={STATUS_COLORS[index]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>
        <article className="surface-card recent-card">
          <header className="chart-header recent-header"><div><h2>Recent incidents</h2><p>Latest activity in your workspace</p></div><button className="text-button" onClick={() => onOpenIncident(null)}>View all</button></header>
          {analytics.recentIncidents.length === 0 ? (
            <div className="recent-empty"><Activity size={20} /><span>No incidents have been recorded.</span></div>
          ) : (
            <div className="recent-list">
              {analytics.recentIncidents.map((incident) => (
                <button className="recent-item" key={incident._id} onClick={() => onOpenIncident(incident._id)}>
                  <span className={`incident-icon icon-${getSeverityTone(incident.severity)}`}>{incident.severity === "SEV-1" ? <ShieldAlert size={14} /> : <Activity size={14} />}</span>
                  <span className="recent-copy"><strong>{incident.title}</strong><small>{incident.affectedService} · {relativeTime(incident.createdAt)}</small></span>
                  <span className={`status-pill status-${getStatusTone(incident.status)}`}><span className="status-dot" />{incident.status}</span>
                </button>
              ))}
            </div>
          )}
        </article>
      </section>
      <p className="page-footnote"><span className="pulse-dot" /> Metrics are aggregated from saved incidents. Resolved-only MTTR is calculated from creation to the latest resolution.</p>
    </div>
  );
}
