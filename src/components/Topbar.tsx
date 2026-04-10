import { LogOut, Menu, RefreshCw } from 'lucide-react';
import { formatDateTime } from '../lib/api';
import type { SystemInfoResponse, TaskStatus } from '../types';

interface TopbarProps {
  title: string;
  operatorName: string;
  taskStatus: TaskStatus;
  systemInfo: SystemInfoResponse | null;
  onRefresh: () => void;
  onToggleSidebar: () => void;
  onLogout: () => void;
}

function getTaskTone(status: TaskStatus['status']): 'neutral' | 'success' | 'warning' | 'danger' {
  if (status === 'completed') {
    return 'success';
  }
  if (status === 'running') {
    return 'warning';
  }
  if (status === 'failed') {
    return 'danger';
  }
  return 'neutral';
}

export default function Topbar({
  title,
  operatorName,
  taskStatus,
  systemInfo,
  onRefresh,
  onToggleSidebar,
  onLogout,
}: TopbarProps) {
  const ollamaOnline = systemInfo?.ollama_status === 'online' && systemInfo.ollama_model_available;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="icon-button mobile-only" onClick={onToggleSidebar} aria-label="Open navigation">
          <Menu size={18} />
        </button>
        <div>
          <div className="page-kicker">Enterprise compliance operating system</div>
          <h1>{title}</h1>
        </div>
      </div>

      <div className="topbar-right">
        <div className={`status-pill tone-${getTaskTone(taskStatus.status)}`}>
          <span className="status-label">Task</span>
          <span>{taskStatus.task_name || taskStatus.status}</span>
        </div>
        <div className={`status-pill ${ollamaOnline ? 'tone-success' : 'tone-neutral'}`}>
          <span className="status-label">Ollama</span>
          <span>{systemInfo ? systemInfo.ollama_status : 'Checking'}</span>
        </div>
        <div className="status-pill tone-neutral desktop-only">
          <span className="status-label">Last update</span>
          <span>{formatDateTime(taskStatus.finished_at || taskStatus.started_at)}</span>
        </div>
        <div className="status-pill tone-neutral desktop-only">
          <span className="status-label">Operator</span>
          <span>{operatorName}</span>
        </div>
        <button type="button" className="icon-button" onClick={onRefresh} aria-label="Refresh data">
          <RefreshCw size={16} />
        </button>
        <button type="button" className="icon-button" onClick={onLogout} aria-label="Sign out">
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
