import {
  ActivitySquare,
  BellRing,
  FileSearch,
  FileText,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import type { AppPage } from '../types';

interface SidebarProps {
  activePage: AppPage;
  onSelectPage: (page: AppPage) => void;
  isOpen: boolean;
}

const items: Array<{ key: AppPage; label: string; description: string; icon: typeof LayoutDashboard }> = [
  {
    key: 'overview',
    label: 'Overview',
    description: 'Live system summary',
    icon: LayoutDashboard,
  },
  {
    key: 'operations',
    label: 'Operations',
    description: 'Run scans and monitor logs',
    icon: ActivitySquare,
  },
  {
    key: 'reports',
    label: 'Reports',
    description: 'Inspect generated impact reports',
    icon: FileText,
  },
  {
    key: 'documents',
    label: 'Document Center',
    description: 'Company vault and document analysis',
    icon: FileSearch,
  },
  {
    key: 'chatbot',
    label: 'AI Chatbot',
    description: 'Ask compliance questions locally',
    icon: MessageSquare,
  },
  {
    key: 'alerts',
    label: 'Alerts and Audit',
    description: 'System alerts, email, and audit log',
    icon: BellRing,
  },
];

export default function Sidebar({ activePage, onSelectPage, isOpen }: SidebarProps) {
  return (
    <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand">
        <div className="brand-mark">
          <ShieldCheck size={18} />
        </div>
        <div>
          <div className="brand-title">Compliance Hub</div>
          <div className="brand-subtitle">Enterprise risk and regulatory operations</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {items.map(({ key, label, description, icon: Icon }) => {
          const active = key === activePage;
          return (
            <button
              key={key}
              type="button"
              className={`nav-link ${active ? 'active' : ''}`}
              onClick={() => onSelectPage(key)}
            >
              <span className="nav-icon-wrap">
                <Icon size={18} />
              </span>
              <span>
                <span className="nav-label">{label}</span>
                <span className="nav-description">{description}</span>
              </span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
