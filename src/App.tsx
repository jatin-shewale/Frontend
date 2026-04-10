import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import AlertsAudit from './components/AlertsAudit';
import AuthPage from './components/AuthPage';
import ChatbotPage from './components/ChatbotPage';
import Dashboard from './components/Dashboard';
import DocumentAnalyzer from './components/DocumentAnalyzer';
import Operations from './components/Operations';
import Reports from './components/Reports';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import { api } from './lib/api';
import './styles/index.css';
import type {
  AppPage,
  CircularRecord,
  AlertItem,
  AuditEvent,
  ChromaDataResponse,
  ReportSummary,
  StatsResponse,
  SystemInfoResponse,
  TaskHistoryItem,
  TaskStatus,
} from './types';

const pageTitles: Record<AppPage, string> = {
  overview: 'Overview',
  operations: 'Operations',
  reports: 'Reports',
  documents: 'Document Center',
  chatbot: 'AI Chatbot',
  alerts: 'Alerts and Audit',
};

const emptyTaskStatus: TaskStatus = {
  task_id: 0,
  status: 'idle',
  task_name: '',
  started_at: null,
  finished_at: null,
  log: [],
  result: '',
};

const pageTransition = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: 'easeOut' } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.16, ease: 'easeIn' } },
};

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }
    return window.localStorage.getItem('compliance-hub-auth') === 'true';
  });
  const [operatorName, setOperatorName] = useState<string>(() => {
    if (typeof window === 'undefined') {
      return 'Compliance Lead';
    }
    return window.localStorage.getItem('compliance-hub-operator') || 'Compliance Lead';
  });
  const [activePage, setActivePage] = useState<AppPage>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [systemInfo, setSystemInfo] = useState<SystemInfoResponse | null>(null);
  const [circulars, setCirculars] = useState<CircularRecord[]>([]);
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEvent[]>([]);
  const [chromaData, setChromaData] = useState<ChromaDataResponse | null>(null);
  const [taskHistory, setTaskHistory] = useState<TaskHistoryItem[]>([]);
  const [taskStatus, setTaskStatus] = useState<TaskStatus>(emptyTaskStatus);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const previousTaskStatus = useRef<TaskStatus['status']>('idle');

  const isBusy = taskStatus.status === 'running';

  const refreshSummaryData = async (showLoader = false) => {
    if (showLoader) {
      setLoadingOverview(true);
    }

    try {
      const [statsData, circularData, reportData] = await Promise.all([
        api.getStats(),
        api.getCirculars(),
        api.getReports(),
      ]);

      setStats(statsData);
      setCirculars(circularData);
      setReports(reportData);
      setPageError(null);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Could not load dashboard data.');
    } finally {
      if (showLoader) {
        setLoadingOverview(false);
      }
    }
  };

  const refreshWorkspaceData = async () => {
    try {
      const [alertData, auditData, chromaFiles] = await Promise.all([
        api.getAlerts(),
        api.getAuditLog(),
        api.getChromaFiles(),
      ]);
      setAlerts(alertData);
      setAuditLog(auditData);
      setChromaData(chromaFiles);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Could not load alerts or audit data.');
    }
  };

  const refreshTaskHistory = async () => {
    try {
      setTaskHistory(await api.getTaskHistory());
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Could not load task history.');
    }
  };

  const refreshSystemInfo = async () => {
    try {
      setSystemInfo(await api.getSystemInfo());
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Could not load system info.');
    }
  };

  const refreshTaskStatus = async () => {
    try {
      setTaskStatus(await api.getTaskStatus());
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Could not load task status.');
    }
  };

  const refreshAll = async (showLoader = false) => {
    await Promise.all([
      refreshSummaryData(showLoader),
      refreshSystemInfo(),
      refreshTaskStatus(),
      refreshWorkspaceData(),
      refreshTaskHistory(),
    ]);
  };

  useEffect(() => {
    void refreshAll(true);

    const taskTimer = window.setInterval(() => {
      void refreshTaskStatus();
      void refreshTaskHistory();
    }, 3000);

    const systemTimer = window.setInterval(() => {
      void refreshSystemInfo();
    }, 10000);

    const summaryTimer = window.setInterval(() => {
      void refreshSummaryData(false);
    }, 20000);

    const workspaceTimer = window.setInterval(() => {
      void refreshWorkspaceData();
    }, 15000);

    return () => {
      window.clearInterval(taskTimer);
      window.clearInterval(systemTimer);
      window.clearInterval(summaryTimer);
      window.clearInterval(workspaceTimer);
    };
  }, []);

  useEffect(() => {
    if (previousTaskStatus.current === 'running' && taskStatus.status !== 'running') {
      void refreshSummaryData(false);
      void refreshSystemInfo();
    }

    previousTaskStatus.current = taskStatus.status;
  }, [taskStatus.status]);

  const handleAction = async (path: '/load-docs' | '/scan' | '/scan/dry-run' | '/reset-db') => {
    setActionMessage(null);
    setActionError(null);

    try {
      const result = await api.runAction(path);
      setActionMessage(result.message);
      await refreshTaskStatus();
      await refreshSystemInfo();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Action could not be started.');
    }
  };

  const pageContent = useMemo(() => {
    switch (activePage) {
      case 'overview':
        return (
          <Dashboard
            stats={stats}
            systemInfo={systemInfo}
            circulars={circulars}
            reports={reports}
            alerts={alerts}
            chromaData={chromaData}
            loading={loadingOverview}
            error={pageError}
          />
        );
      case 'operations':
        return (
          <Operations
            taskStatus={taskStatus}
            taskHistory={taskHistory}
            systemInfo={systemInfo}
            isBusy={isBusy}
            actionMessage={actionMessage}
            actionError={actionError}
            onAction={handleAction}
          />
        );
      case 'reports':
        return <Reports reports={reports} />;
      case 'documents':
        return <DocumentAnalyzer systemInfo={systemInfo} />;
      case 'chatbot':
        return <ChatbotPage />;
      case 'alerts':
        return (
          <AlertsAudit
            alerts={alerts}
            auditLog={auditLog}
            systemInfo={systemInfo}
            chromaData={chromaData}
          />
        );
      default:
        return null;
    }
  }, [
    actionError,
    actionMessage,
    activePage,
    circulars,
    isBusy,
    loadingOverview,
    pageError,
    reports,
    stats,
    systemInfo,
    taskStatus,
    alerts,
    auditLog,
    chromaData,
    taskHistory,
  ]);

  if (!isAuthenticated) {
    return (
      <AuthPage
        onAuthenticate={({ name, email }) => {
          setOperatorName(name);
          setIsAuthenticated(true);
          window.localStorage.setItem('compliance-hub-auth', 'true');
          window.localStorage.setItem('compliance-hub-operator', name);
          window.localStorage.setItem('compliance-hub-email', email);
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <div className={`mobile-sidebar-backdrop ${sidebarOpen ? 'visible' : ''}`} onClick={() => setSidebarOpen(false)} />
      <Sidebar
        activePage={activePage}
        onSelectPage={(page) => {
          setActivePage(page);
          setSidebarOpen(false);
        }}
        isOpen={sidebarOpen}
      />

      <div className="app-main">
        <Topbar
          title={pageTitles[activePage]}
          operatorName={operatorName}
          taskStatus={taskStatus}
          systemInfo={systemInfo}
          onRefresh={() => {
            void refreshAll(true);
          }}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
          onLogout={() => {
            setIsAuthenticated(false);
            window.localStorage.removeItem('compliance-hub-auth');
          }}
        />

        <main className="page-body">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              variants={pageTransition}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {pageContent}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
