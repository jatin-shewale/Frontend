import { Activity, BellRing, BookOpen, Database, FileClock, FolderSearch, ShieldAlert } from 'lucide-react';
import { formatBytes, formatDateTime, formatNumber, formatTimestamp } from '../lib/api';
import type { AlertItem, CircularRecord, ReportSummary, StatsResponse, SystemInfoResponse } from '../types';

interface DashboardProps {
  stats: StatsResponse | null;
  systemInfo: SystemInfoResponse | null;
  circulars: CircularRecord[];
  reports: ReportSummary[];
  alerts: AlertItem[];
  chromaData: {
    persist_dir: string;
    collections: Record<string, number>;
    files: Array<{
      name: string;
      relative_path: string;
      size_bytes: number;
      modified_at: number;
      extension: string;
    }>;
  } | null;
  loading: boolean;
  error: string | null;
}

const fallbackMetrics = [
  { label: 'Circulars tracked', value: '0', note: 'No records yet', icon: Activity },
  { label: 'Processed', value: '0', note: 'Awaiting first run', icon: ShieldAlert },
  { label: 'Reports', value: '0', note: 'No reports generated', icon: FileClock },
  { label: 'Internal doc chunks', value: '0', note: 'Load docs to begin', icon: FolderSearch },
];

export default function Dashboard({
  stats,
  systemInfo,
  circulars,
  reports,
  alerts,
  chromaData,
  loading,
  error,
}: DashboardProps) {
  const metrics = stats && systemInfo
    ? [
        {
          label: 'Circulars tracked',
          value: formatNumber(stats.total_circulars),
          note: `${Object.keys(stats.by_source).length || 0} sources active`,
          icon: Activity,
        },
        {
          label: 'Processed',
          value: formatNumber(stats.processed),
          note: `${formatNumber(stats.critical_impacts)} critical impacts found`,
          icon: ShieldAlert,
        },
        {
          label: 'Reports',
          value: formatNumber(stats.total_reports),
          note: `${formatNumber(stats.moderate_impacts)} moderate impacts logged`,
          icon: FileClock,
        },
        {
          label: 'Internal doc chunks',
          value: formatNumber(systemInfo.internal_docs_loaded),
          note: `${formatNumber(systemInfo.regulation_chunks)} regulation chunks indexed`,
          icon: FolderSearch,
        },
      ]
    : fallbackMetrics;

  const sourceRows = Object.entries(stats?.by_source ?? {}).sort((a, b) => b[1] - a[1]);
  const topSourceCount = sourceRows[0]?.[1] ?? 1;
  const latestRegistryRows = (() => {
    const perSourceLimit = 3;
    const seenPerSource = new Map<string, number>();
    const selected: CircularRecord[] = [];

    for (const circular of circulars) {
      const source = circular.source || 'Unknown';
      const used = seenPerSource.get(source) ?? 0;
      if (used >= perSourceLimit) {
        continue;
      }
      seenPerSource.set(source, used + 1);
      selected.push(circular);
    }

    return selected.slice(0, 12);
  })();

  return (
    <section className="page-stack">
      <div className="hero-card panel">
        <div>
          <div className="eyebrow">Command center</div>
          <h2>Track regulator activity, operate the pipeline, and review impact reports in one place.</h2>
          <p className="section-copy">
            The frontend is now connected to the live FastAPI backend, so these summaries update from your
            actual tracker database, report directory, and system health endpoints.
          </p>
        </div>
        <div className="hero-meta">
          <span className={`status-pill ${systemInfo?.db_exists ? 'tone-success' : 'tone-neutral'}`}>
            Database {systemInfo?.db_exists ? 'ready' : 'missing'}
          </span>
          <span className={`status-pill ${systemInfo?.chroma_exists ? 'tone-success' : 'tone-neutral'}`}>
            Chroma {systemInfo?.chroma_exists ? 'ready' : 'missing'}
          </span>
        </div>
      </div>

      {error ? <div className="banner danger">{error}</div> : null}

      <div className="metric-grid">
        {metrics.map(({ label, value, note, icon: Icon }) => (
          <article key={label} className="metric-card panel">
            <div className="metric-icon">
              <Icon size={18} />
            </div>
            <div className="metric-value">{value}</div>
            <div className="metric-label">{label}</div>
            <div className="metric-note">{note}</div>
          </article>
        ))}
      </div>

      <div className="content-grid">
        <section className="panel section-card">
          <div className="section-header">
            <div>
              <div className="eyebrow">Source breakdown</div>
              <h3>Regulatory coverage</h3>
            </div>
          </div>
          {loading ? (
            <div className="empty-state compact">Loading source activity...</div>
          ) : sourceRows.length ? (
            <div className="progress-list">
              {sourceRows.map(([source, count]) => (
                <div key={source} className="progress-row">
                  <div className="progress-label">
                    <span>{source}</span>
                    <strong>{formatNumber(count)}</strong>
                  </div>
                  <div className="progress-track">
                    <span style={{ width: `${(count / topSourceCount) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state compact">Run the scraper to populate source-level tracking.</div>
          )}
        </section>

        <section className="panel section-card">
          <div className="section-header">
            <div>
              <div className="eyebrow">Recent reports</div>
              <h3>Latest generated files</h3>
            </div>
          </div>
          {reports.length ? (
            <div className="stack-list">
              {reports.slice(0, 5).map((report) => (
                <article key={report.filename} className="list-row">
                  <div className="list-row-main">
                    <strong>{report.title || report.filename}</strong>
                    <span>{report.source || 'Unknown source'}</span>
                  </div>
                  <span>{formatDateTime(report.generated_at)}</span>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state compact">No JSON reports yet. Full pipeline runs will appear here.</div>
          )}
        </section>
      </div>

      <div className="content-grid">
        <section className="panel section-card">
          <div className="section-header">
            <div>
              <div className="eyebrow">System alerts</div>
              <h3>What needs attention now</h3>
            </div>
            <div className="section-copy inline">
              <BellRing size={16} />
              <span>{alerts.length} active alert entries</span>
            </div>
          </div>
          <div className="stack-list">
            {alerts.slice(0, 4).map((alert, index) => (
              <article key={`${alert.title}-${index}`} className="list-row complex">
                <div className="list-row-main">
                  <strong>{alert.title}</strong>
                  <span>{alert.message}</span>
                </div>
                <div className="list-row-meta">
                  <span className={`tag ${alert.level === 'high' ? 'danger' : 'neutral'}`}>{alert.level}</span>
                  <span className="tag neutral">{alert.source}</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="panel section-card">
          <div className="section-header">
            <div>
              <div className="eyebrow">ChromaDB storage</div>
              <h3>Persisted vector store files</h3>
            </div>
            <div className="section-copy inline">
              <Database size={16} />
              <span>{chromaData?.files.length ?? 0} files detected</span>
            </div>
          </div>
          {chromaData?.files.length ? (
            <div className="stack-list">
              {chromaData.files.slice(0, 5).map((file) => (
                <article key={file.relative_path} className="list-row">
                  <div className="list-row-main">
                    <strong>{file.relative_path}</strong>
                    <span>{formatBytes(file.size_bytes)} • updated {formatTimestamp(file.modified_at)}</span>
                  </div>
                  <span className="tag neutral">{file.extension || 'bin'}</span>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state compact">No ChromaDB files detected yet.</div>
          )}
        </section>
      </div>

      <section className="panel section-card">
        <div className="section-header">
          <div>
            <div className="eyebrow">Tracked circulars</div>
            <h3>Latest registry entries by source</h3>
          </div>
          <div className="section-copy inline">
            <BookOpen size={16} />
            <span>{circulars.length ? `${circulars.length} records loaded across RBI, SEBI, and MCA` : 'No tracker rows yet'}</span>
          </div>
        </div>

        {loading ? (
          <div className="empty-state compact">Loading recent circulars...</div>
        ) : latestRegistryRows.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Source</th>
                  <th>Subject</th>
                  <th>Published</th>
                  <th>Scraped</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {latestRegistryRows.map((circular) => (
                  <tr key={circular.id}>
                    <td>{circular.source || 'Unknown'}</td>
                    <td>
                      <div className="cell-title">{circular.subject || circular.id}</div>
                      <div className="cell-subtle">{circular.id}</div>
                    </td>
                    <td>{circular.date_published || 'Not available'}</td>
                    <td>{formatDateTime(circular.date_scraped)}</td>
                    <td>
                      <span className={`tag ${circular.processed ? 'success' : 'neutral'}`}>
                        {circular.processed ? 'Processed' : 'Queued'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">No circulars have been tracked yet. Start with a dry run from Operations.</div>
        )}
      </section>
    </section>
  );
}
