import { DatabaseZap, FileScan, FileUp, Play, ShieldCheck } from 'lucide-react';
import { formatDateTime } from '../lib/api';
import type { SystemInfoResponse, TaskHistoryItem, TaskStatus } from '../types';

interface OperationsProps {
  taskStatus: TaskStatus;
  taskHistory: TaskHistoryItem[];
  systemInfo: SystemInfoResponse | null;
  isBusy: boolean;
  actionMessage: string | null;
  actionError: string | null;
  onAction: (path: '/load-docs' | '/scan' | '/scan/dry-run' | '/reset-db') => void;
}

const actions = [
  {
    path: '/load-docs' as const,
    title: 'Load internal documents',
    description: 'Chunk and ingest everything in internal_documents into ChromaDB.',
    icon: FileUp,
  },
  {
    path: '/scan/dry-run' as const,
    title: 'Run dry scan',
    description: 'Scrape regulators and extract text without calling the LLM pipeline.',
    icon: FileScan,
  },
  {
    path: '/scan' as const,
    title: 'Run full pipeline',
    description: 'Scrape, diff, map impacts, draft amendments, and generate reports.',
    icon: Play,
  },
  {
    path: '/reset-db' as const,
    title: 'Reset tracker database',
    description: 'Clear tracked circular history so all future findings are treated as new.',
    icon: DatabaseZap,
  },
];

export default function Operations({
  taskStatus,
  taskHistory,
  systemInfo,
  isBusy,
  actionMessage,
  actionError,
  onAction,
}: OperationsProps) {
  return (
    <section className="page-stack">
      <div className="hero-card panel enterprise-hero">
        <div>
          <div className="eyebrow">Operations control</div>
          <h2>Run ingestion, scans, and resets from one monitored execution workspace.</h2>
          <p className="section-copy">
            Launch backend jobs, validate system readiness, watch live logs, and review previous execution details
            without leaving the operations surface.
          </p>
        </div>
        <div className="hero-meta">
          <span className={`status-pill ${isBusy ? 'tone-warning' : 'tone-success'}`}>
            {isBusy ? 'Task running' : 'System idle'}
          </span>
          <span className="status-pill tone-neutral">{taskHistory.length} recorded runs</span>
        </div>
      </div>

      <div className="operations-layout">
        <section className="panel section-card">
          <div className="section-header">
            <div>
              <div className="eyebrow">Task controls</div>
              <h3>Run backend actions</h3>
            </div>
          </div>
          <div className="action-grid">
            {actions.map(({ path, title, description, icon: Icon }) => (
              <button
                key={path}
                type="button"
                className="action-card"
                onClick={() => onAction(path)}
                disabled={isBusy}
              >
                <span className="action-icon">
                  <Icon size={18} />
                </span>
                <span className="action-content">
                  <strong>{title}</strong>
                  <span>{description}</span>
                </span>
              </button>
          ))}
          </div>
          {actionMessage ? <div className="banner success">{actionMessage}</div> : null}
          {actionError ? <div className="banner danger">{actionError}</div> : null}
        </section>

        <section className="panel section-card operations-side-panel">
          <div className="section-header">
            <div>
              <div className="eyebrow">System health</div>
              <h3>Execution prerequisites</h3>
            </div>
          </div>
          <div className="health-stack">
            <article className="health-item">
              <div>
                <strong>Ollama</strong>
                <span>Required for the full pipeline</span>
              </div>
              <span className={`tag ${systemInfo?.ollama_status === 'online' ? 'success' : 'neutral'}`}>
                {systemInfo?.ollama_status ?? 'Checking'}
              </span>
            </article>
            <article className="health-item">
              <div>
                <strong>Internal document chunks</strong>
                <span>Load these before running impact mapping</span>
              </div>
              <span className="tag neutral">{systemInfo?.internal_docs_loaded ?? 0}</span>
            </article>
            <article className="health-item">
              <div>
                <strong>Regulation vector chunks</strong>
                <span>Grow as scans complete</span>
              </div>
              <span className="tag neutral">{systemInfo?.regulation_chunks ?? 0}</span>
            </article>
            <article className="health-item">
              <div>
                <strong>Tracker database</strong>
                <span>Stores seen and processed circulars</span>
              </div>
              <span className={`tag ${systemInfo?.db_exists ? 'success' : 'neutral'}`}>
                {systemInfo?.db_exists ? 'Present' : 'Missing'}
              </span>
            </article>
          </div>
        </section>
      </div>

      <section className="panel section-card">
        <div className="section-header">
          <div>
            <div className="eyebrow">Live task monitor</div>
            <h3>Background execution log</h3>
          </div>
          <div className="task-summary">
            <span className={`status-pill tone-${taskStatus.status === 'failed' ? 'danger' : taskStatus.status === 'completed' ? 'success' : taskStatus.status === 'running' ? 'warning' : 'neutral'}`}>
              {taskStatus.status}
            </span>
            <span>{taskStatus.task_name || 'No active task'}</span>
          </div>
        </div>

        <div className="task-meta">
          <div>
            <ShieldCheck size={16} />
            <span>Started: {formatDateTime(taskStatus.started_at)}</span>
          </div>
          <div>
            <ShieldCheck size={16} />
            <span>Finished: {formatDateTime(taskStatus.finished_at)}</span>
          </div>
        </div>

        <div className="terminal">
          {taskStatus.log.length ? (
            <pre>{taskStatus.log.join('\n')}</pre>
          ) : (
            <div className="empty-state compact">
              No background logs yet. Start an operation above and this panel will stream task output.
            </div>
          )}
        </div>

        {taskStatus.result ? <div className="task-result">Result: {taskStatus.result}</div> : null}
      </section>

      <section className="panel section-card">
        <div className="section-header">
          <div>
            <div className="eyebrow">Run history</div>
            <h3>Detailed reports for backend actions</h3>
          </div>
        </div>
        {taskHistory.length ? (
          <div className="history-grid">
            {taskHistory.map((item) => (
              <article key={item.task_id} className="history-card">
                <div className="section-header">
                  <div>
                    <div className="eyebrow">Task #{item.task_id}</div>
                    <h4>{item.task_name}</h4>
                  </div>
                  <span className={`status-pill tone-${item.status === 'failed' ? 'danger' : item.status === 'completed' ? 'success' : item.status === 'running' ? 'warning' : 'neutral'}`}>
                    {item.status}
                  </span>
                </div>
                <div className="task-meta">
                  <div>
                    <ShieldCheck size={16} />
                    <span>Started: {formatDateTime(item.started_at)}</span>
                  </div>
                  <div>
                    <ShieldCheck size={16} />
                    <span>Finished: {formatDateTime(item.finished_at)}</span>
                  </div>
                </div>
                <div className="history-result">Result: {item.result || 'No result message recorded.'}</div>
                <div className="terminal compact-terminal">
                  {item.log.length ? <pre>{item.log.join('\n')}</pre> : <div className="empty-state compact">No log captured.</div>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">Completed backend actions will appear here with full logs and results.</div>
        )}
      </section>
    </section>
  );
}
