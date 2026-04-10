export type AppPage = 'overview' | 'operations' | 'reports' | 'documents' | 'chatbot' | 'alerts';

export interface StatsResponse {
  total_circulars: number;
  processed: number;
  by_source: Record<string, number>;
  total_reports: number;
  critical_impacts: number;
  moderate_impacts: number;
}

export interface SystemInfoResponse {
  chroma_persist_dir: string;
  chroma_exists: boolean;
  db_path: string;
  db_exists: boolean;
  reports_dir: string;
  audit_log_path: string;
  internal_docs_loaded: number;
  regulation_chunks: number;
  email_configured: boolean;
  ollama_status: string;
  ollama_model_available: boolean;
  ollama_models?: string[];
}

export interface CircularRecord {
  id: string;
  source: string;
  subject: string;
  date_scraped: string;
  date_published: string;
  processed: number;
  report_path: string | null;
}

export interface ReportSummary {
  filename: string;
  title: string;
  generated_at: string;
  source: string;
}

export interface ReportDetail {
  title: string;
  generated_at: string;
  source: string;
  regulation: {
    id: string;
    title: string;
    date: string;
    url: string;
  };
  executive_summary: {
    total_changes: number;
    critical_impacts: number;
    moderate_impacts: number;
    documents_affected: string[];
  };
  changes: Array<Record<string, unknown>>;
  impact_matrix: Array<Record<string, unknown>>;
  draft_amendments: Array<Record<string, unknown>>;
  decision_recommendations: Array<Record<string, unknown>>;
  priority_actions: Array<Record<string, unknown>>;
}

export interface TaskStatus {
  task_id: number;
  status: 'idle' | 'running' | 'completed' | 'failed';
  task_name: string;
  started_at: string | null;
  finished_at: string | null;
  log: string[];
  result: string;
}

export interface TaskHistoryItem extends TaskStatus {}

export interface ActionResponse {
  ok: boolean;
  message: string;
}

export interface UploadedDocumentPayload {
  filename: string;
  content_type?: string;
  text_content?: string;
  base64_content?: string;
}

export interface TopicMatch {
  name: string;
  hits: number;
  keywords: string[];
}

export interface RelatedDocument {
  name: string;
  path: string;
  type: string;
  similarity_score: number | null;
  excerpt: string;
  matching_chunks: number;
}

export interface RelatedRegulation {
  reference: string;
  source: string;
  date: string;
  subject: string;
  similarity_score: number | null;
  excerpt: string;
}

export interface DocumentAnalysisResponse {
  filename: string;
  content_type: string;
  character_count: number;
  word_count: number;
  risk_level: 'low' | 'medium' | 'high';
  detected_topics: TopicMatch[];
  flagged_snippets: string[];
  related_internal_documents: RelatedDocument[];
  related_regulations: RelatedRegulation[];
  document_type_breakdown: Record<string, number>;
  summary: string;
}

export interface AlertItem {
  level: 'info' | 'warning' | 'high';
  title: string;
  message: string;
  source: string;
  report_filename?: string;
}

export interface AuditEvent {
  timestamp: string;
  event_type: string;
  action: string;
  level: string;
  details: Record<string, unknown>;
}

export interface ChatResponse {
  answer: string;
  sources: {
    documents: RelatedDocument[];
    reports: RelatedRegulation[];
    alerts: AlertItem[];
  };
  suggested_actions: string[];
  used_model: boolean;
}

export interface EmailActionResponse {
  ok?: boolean;
  message?: string;
  detail?: string;
}

export interface ChromaPreviewItem {
  id: string;
  document_preview: string;
  metadata: Record<string, unknown>;
}

export interface ChromaDataResponse {
  persist_dir: string;
  collections: Record<string, number>;
  files: Array<{
    name: string;
    relative_path: string;
    size_bytes: number;
    modified_at: number;
    extension: string;
  }>;
  previews: {
    internal_docs: ChromaPreviewItem[];
    regulations: ChromaPreviewItem[];
  };
}

export interface InternalDocumentSummary {
  name: string;
  relative_path: string;
  category: string;
  size_bytes: number;
  modified_at: number;
  extension: string;
  source_root?: string;
}

export interface InternalDocumentDetail {
  relative_path: string;
  name: string;
  content: string;
  size_bytes: number;
  source_root?: string;
}
