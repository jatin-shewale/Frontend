import type {
  ActionResponse,
  AlertItem,
  AuditEvent,
  ChatResponse,
  ChromaDataResponse,
  EmailActionResponse,
  CircularRecord,
  DocumentAnalysisResponse,
  InternalDocumentDetail,
  InternalDocumentSummary,
  ReportDetail,
  ReportSummary,
  StatsResponse,
  SystemInfoResponse,
  TaskHistoryItem,
  TaskStatus,
  UploadedDocumentPayload,
} from '../types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail =
      (data && typeof data === 'object' && 'detail' in data && String(data.detail)) ||
      (data && typeof data === 'object' && 'message' in data && String(data.message)) ||
      `Request failed with status ${response.status}`;
    throw new Error(detail);
  }

  return data as T;
}

async function requestText(path: string): Promise<string> {
  const response = await fetch(path);
  const text = await response.text();
  if (!response.ok) {
    throw new Error(text || `Request failed with status ${response.status}`);
  }
  return text;
}

async function requestOrFallback<T>(path: string, fallback: T): Promise<T> {
  try {
    return await request<T>(path);
  } catch {
    return fallback;
  }
}

export const api = {
  getStats: () => request<StatsResponse>('/api/stats'),
  getSystemInfo: () => request<SystemInfoResponse>('/api/system-info'),
  getTaskStatus: () => request<TaskStatus>('/api/task-status'),
  getTaskHistory: () => requestOrFallback<TaskHistoryItem[]>('/api/task-history', []),
  getCirculars: () => request<CircularRecord[]>('/api/circulars'),
  getAlerts: () => request<AlertItem[]>('/api/alerts'),
  getAuditLog: () => request<AuditEvent[]>('/api/audit-log'),
  getChromaFiles: () =>
    requestOrFallback<ChromaDataResponse>('/api/chroma-files', {
      persist_dir: '',
      collections: { internal_docs: 0, regulations: 0 },
      files: [],
      previews: { internal_docs: [], regulations: [] },
    }),
  getReports: () => request<ReportSummary[]>('/api/reports'),
  getInternalDocuments: () => request<InternalDocumentSummary[]>('/api/internal-documents'),
  getInternalDocumentContent: (path: string) =>
    request<InternalDocumentDetail>(`/api/internal-documents/content?path=${encodeURIComponent(path)}`),
  getReport: (filename: string) => request<ReportDetail>(`/api/reports/${encodeURIComponent(filename)}`),
  getReportMarkdown: (filename: string) => requestText(`/api/reports/${encodeURIComponent(filename)}/markdown`),
  runAction: (path: '/load-docs' | '/scan' | '/scan/dry-run' | '/reset-db') =>
    request<ActionResponse>(path, { method: 'POST' }),
  analyzeDocument: (payload: UploadedDocumentPayload) =>
    request<DocumentAnalysisResponse>('/api/analyze-document', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  chat: (question: string) =>
    request<ChatResponse>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),
  sendAlertEmail: (subject?: string, recipients?: string[]) =>
    request<EmailActionResponse>('/api/send-alert-email', {
      method: 'POST',
      body: JSON.stringify({ subject, recipients }),
    }),
};

export function formatDateTime(value?: string | null): string {
  if (!value) {
    return 'Not available';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(value);
}

export function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  return `${(value / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function formatTimestamp(value: number): string {
  return formatDateTime(new Date(value * 1000).toISOString());
}
