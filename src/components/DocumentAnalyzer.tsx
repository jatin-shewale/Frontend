import { Building2, FileSearch, FileText, FileUp, FolderKanban, Search, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api, formatBytes, formatNumber, formatTimestamp } from '../lib/api';
import type {
  DocumentAnalysisResponse,
  InternalDocumentDetail,
  InternalDocumentSummary,
  SystemInfoResponse,
  UploadedDocumentPayload,
} from '../types';

interface DocumentAnalyzerProps {
  systemInfo: SystemInfoResponse | null;
}

type DocumentTab = 'vault' | 'analyze';

function getRiskClass(riskLevel: string) {
  if (riskLevel === 'high') {
    return 'danger';
  }
  if (riskLevel === 'medium') {
    return 'warning';
  }
  return 'success';
}

async function fileToPayload(file: File): Promise<UploadedDocumentPayload> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let index = 0; index < bytes.length; index += 1) {
      binary += String.fromCharCode(bytes[index]);
    }

    return {
      filename: file.name,
      content_type: file.type || 'application/pdf',
      base64_content: btoa(binary),
    };
  }

  return {
    filename: file.name,
    content_type: file.type || 'text/plain',
    text_content: await file.text(),
  };
}

export default function DocumentAnalyzer({ systemInfo }: DocumentAnalyzerProps) {
  const [activeTab, setActiveTab] = useState<DocumentTab>('vault');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<DocumentAnalysisResponse | null>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [vaultDocs, setVaultDocs] = useState<InternalDocumentSummary[]>([]);
  const [selectedVaultPath, setSelectedVaultPath] = useState<string>('');
  const [selectedVaultDoc, setSelectedVaultDoc] = useState<InternalDocumentDetail | null>(null);
  const [vaultSearch, setVaultSearch] = useState('');
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [vaultLoading, setVaultLoading] = useState(true);

  const supportedFormats = useMemo(() => ['.txt', '.md', '.json', '.pdf'], []);

  useEffect(() => {
    let active = true;

    async function loadVault() {
      setVaultLoading(true);
      setVaultError(null);
      try {
        const docs = await api.getInternalDocuments();
        if (!active) return;
        setVaultDocs(docs);
        if (docs.length) {
          setSelectedVaultPath((currentPath) =>
            currentPath && docs.some((doc) => doc.relative_path === currentPath) ? currentPath : docs[0].relative_path,
          );
        } else {
          setSelectedVaultPath('');
        }
      } catch (error) {
        if (!active) return;
        setVaultError(error instanceof Error ? error.message : 'Could not load company documents.');
        setVaultDocs([]);
      } finally {
        if (active) {
          setVaultLoading(false);
        }
      }
    }

    void loadVault();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadDoc() {
      if (!selectedVaultPath) {
        setSelectedVaultDoc(null);
        return;
      }
      try {
        const doc = await api.getInternalDocumentContent(selectedVaultPath);
        if (active) {
          setSelectedVaultDoc(doc);
        }
      } catch (error) {
        if (active) {
          setVaultError(error instanceof Error ? error.message : 'Could not open company document.');
          setSelectedVaultDoc(null);
        }
      }
    }

    void loadDoc();
    return () => {
      active = false;
    };
  }, [selectedVaultPath]);

  const filteredVaultDocs = useMemo(() => {
    const query = vaultSearch.trim().toLowerCase();
    if (!query) {
      return vaultDocs;
    }

    return vaultDocs.filter((doc) =>
      [doc.name, doc.relative_path, doc.category].some((value) => value.toLowerCase().includes(query)),
    );
  }, [vaultDocs, vaultSearch]);

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setAnalysisError('Choose a document before starting the analysis.');
      return;
    }

    setLoadingAnalysis(true);
    setAnalysisError(null);

    try {
      const payload = await fileToPayload(selectedFile);
      const result = await api.analyzeDocument(payload);
      setAnalysis(result);
      setActiveTab('analyze');
    } catch (analysisLoadError) {
      setAnalysisError(
        analysisLoadError instanceof Error ? analysisLoadError.message : 'The document could not be analyzed.',
      );
      setAnalysis(null);
    } finally {
      setLoadingAnalysis(false);
    }
  };

  return (
    <section className="page-stack">
      <div className="hero-card panel enterprise-hero">
        <div>
          <div className="eyebrow">Document center</div>
          <h2>Manage the company document vault and run compliance analysis from one enterprise workspace.</h2>
          <p className="section-copy">
            Store internal policy, product, contract, and operating documents in the vault, open them inside the app,
            and compare uploads against your compliance knowledge base.
          </p>
        </div>
        <div className="hero-meta">
          <span className="status-pill tone-success">
            <Building2 size={14} />
            Company vault
          </span>
          <span className="status-pill tone-neutral">
            {systemInfo?.internal_docs_loaded ?? 0} indexed chunks
          </span>
        </div>
      </div>

      <div className="segmented-tabs">
        <button
          type="button"
          className={`segmented-tab ${activeTab === 'vault' ? 'active' : ''}`}
          onClick={() => setActiveTab('vault')}
        >
          <FolderKanban size={16} />
          <span>Document Vault</span>
        </button>
        <button
          type="button"
          className={`segmented-tab ${activeTab === 'analyze' ? 'active' : ''}`}
          onClick={() => setActiveTab('analyze')}
        >
          <Sparkles size={16} />
          <span>Analyze Upload</span>
        </button>
      </div>

      {activeTab === 'vault' ? (
        <section className="vault-layout">
          <aside className="panel vault-sidebar">
            <div className="section-header">
              <div>
                <div className="eyebrow">Company vault</div>
                <h3>Internal documents</h3>
              </div>
              <span className="status-pill tone-neutral">{vaultDocs.length} files</span>
            </div>
            <label className="vault-search">
              <Search size={16} />
              <input
                value={vaultSearch}
                onChange={(event) => setVaultSearch(event.target.value)}
                placeholder="Search policies, contracts, products..."
              />
            </label>
            {vaultError ? <div className="banner danger">{vaultError}</div> : null}
            <div className="vault-list">
              {vaultLoading ? (
                <div className="empty-state compact">Loading company documents...</div>
              ) : filteredVaultDocs.length ? (
                filteredVaultDocs.map((doc) => (
                  <button
                    key={doc.relative_path}
                    type="button"
                    className={`vault-item ${selectedVaultPath === doc.relative_path ? 'active' : ''}`}
                    onClick={() => setSelectedVaultPath(doc.relative_path)}
                  >
                    <div className="vault-item-main">
                      <strong>{doc.name}</strong>
                      <span>{doc.relative_path}</span>
                    </div>
                    <div className="vault-item-meta">
                      <span className="tag neutral">{doc.source_root || 'internal_documents'}</span>
                      <span className="tag neutral">{doc.category}</span>
                      <span className="tag neutral">{formatBytes(doc.size_bytes)}</span>
                    </div>
                  </button>
                ))
              ) : vaultDocs.length ? (
                <div className="empty-state compact">No company documents match this search.</div>
              ) : (
                <div className="empty-state compact">
                  No vault documents were returned. Check that the backend is running the latest code and that
                  `internal_documents/` contains files.
                </div>
              )}
            </div>
          </aside>

          <section className="panel vault-viewer">
            {selectedVaultDoc ? (
              <div className="page-stack">
                <div className="section-header">
                  <div>
                    <div className="eyebrow">Document viewer</div>
                    <h3>{selectedVaultDoc.name}</h3>
                  </div>
                  <div className="list-row-meta">
                    <span className="tag neutral">{selectedVaultDoc.source_root || 'internal_documents'}</span>
                    <span className="tag neutral">{selectedVaultDoc.relative_path}</span>
                    <span className="tag neutral">{formatBytes(selectedVaultDoc.size_bytes)}</span>
                  </div>
                </div>
                <div className="metric-grid report-metrics">
                  <article className="metric-card panel">
                    <div className="metric-value">{formatNumber(selectedVaultDoc.content.split(/\s+/).filter(Boolean).length)}</div>
                    <div className="metric-label">Words</div>
                  </article>
                  <article className="metric-card panel">
                    <div className="metric-value">{formatNumber(selectedVaultDoc.content.length)}</div>
                    <div className="metric-label">Characters</div>
                  </article>
                  <article className="metric-card panel">
                    <div className="metric-value">{formatTimestamp((vaultDocs.find((doc) => doc.relative_path === selectedVaultDoc.relative_path)?.modified_at) ?? Date.now() / 1000)}</div>
                    <div className="metric-label">Last modified</div>
                  </article>
                </div>
                <div className="document-preview">
                  <pre>{selectedVaultDoc.content}</pre>
                </div>
              </div>
            ) : (
              <div className="empty-state">Choose a company document from the vault to open it here.</div>
            )}
          </section>
        </section>
      ) : (
        <div className="page-stack">
          <div className="content-grid">
            <section className="panel section-card">
              <div className="section-header">
                <div>
                  <div className="eyebrow">Upload and analyze</div>
                  <h3>Assess a document against your indexed compliance knowledge</h3>
                </div>
              </div>
              <label className="upload-zone">
                <input
                  type="file"
                  accept={supportedFormats.join(',')}
                  onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
                />
                <FileUp size={22} />
                <strong>{selectedFile ? selectedFile.name : 'Choose a file'}</strong>
                <span>Supported formats: {supportedFormats.join(', ')}</span>
              </label>
              <div className="upload-actions">
                <button type="button" className="primary-button" onClick={handleAnalyze} disabled={loadingAnalysis}>
                  <Sparkles size={16} />
                  <span>{loadingAnalysis ? 'Analyzing...' : 'Analyze document'}</span>
                </button>
                <span className="subtle">
                  {systemInfo?.internal_docs_loaded
                    ? `${systemInfo.internal_docs_loaded} internal document chunks available for matching`
                    : 'Load internal documents first for the best similarity matches'}
                </span>
              </div>
              {analysisError ? <div className="banner danger">{analysisError}</div> : null}
            </section>

            <section className="panel section-card">
              <div className="section-header">
                <div>
                  <div className="eyebrow">Enterprise workflow</div>
                  <h3>How teams use this workspace</h3>
                </div>
              </div>
              <div className="stack-list">
                <article className="list-row">
                  <div className="list-row-main">
                    <strong>Maintain the vault</strong>
                    <span>Keep company policy, product, contract, and operating documents in one internal repository.</span>
                  </div>
                </article>
                <article className="list-row">
                  <div className="list-row-main">
                    <strong>Analyze uploaded drafts</strong>
                    <span>Check a new or revised document against stored internal content and regulatory report context.</span>
                  </div>
                </article>
                <article className="list-row">
                  <div className="list-row-main">
                    <strong>Coordinate updates</strong>
                    <span>Use matched sections, related regulations, and report recommendations to decide what to change next.</span>
                  </div>
                </article>
              </div>
            </section>
          </div>

          {analysis ? (
            <div className="page-stack">
              <section className="panel section-card">
                <div className="section-header">
                  <div>
                    <div className="eyebrow">Analysis summary</div>
                    <h3>{analysis.filename}</h3>
                  </div>
                  <span className={`status-pill tone-${getRiskClass(analysis.risk_level)}`}>
                    Risk {analysis.risk_level}
                  </span>
                </div>

                <div className="metric-grid report-metrics">
                  <article className="metric-card panel">
                    <div className="metric-value">{formatNumber(analysis.word_count)}</div>
                    <div className="metric-label">Words</div>
                  </article>
                  <article className="metric-card panel">
                    <div className="metric-value">{formatNumber(analysis.character_count)}</div>
                    <div className="metric-label">Characters</div>
                  </article>
                  <article className="metric-card panel">
                    <div className="metric-value">{analysis.detected_topics.length}</div>
                    <div className="metric-label">Topics detected</div>
                  </article>
                  <article className="metric-card panel">
                    <div className="metric-value">{analysis.related_internal_documents.length}</div>
                    <div className="metric-label">Internal matches</div>
                  </article>
                </div>

                <p className="section-copy">{analysis.summary}</p>
              </section>

              <div className="content-grid">
                <section className="panel section-card">
                  <div className="section-header">
                    <div>
                      <div className="eyebrow">Detected topics</div>
                      <h3>Compliance themes in the uploaded file</h3>
                    </div>
                  </div>
                  {analysis.detected_topics.length ? (
                    <div className="chip-wrap">
                      {analysis.detected_topics.map((topic) => (
                        <article key={topic.name} className="topic-chip">
                          <strong>{topic.name}</strong>
                          <span>{topic.keywords.join(', ')}</span>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state compact">No predefined compliance themes were detected in this file.</div>
                  )}
                </section>

                <section className="panel section-card">
                  <div className="section-header">
                    <div>
                      <div className="eyebrow">Flagged snippets</div>
                      <h3>Lines worth a closer look</h3>
                    </div>
                  </div>
                  {analysis.flagged_snippets.length ? (
                    <div className="snippet-list">
                      {analysis.flagged_snippets.map((snippet, index) => (
                        <article key={`${index}-${snippet.slice(0, 24)}`} className="snippet-card">
                          <FileSearch size={16} />
                          <p>{snippet}</p>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state compact">No notable snippets were extracted from the uploaded text.</div>
                  )}
                </section>
              </div>

              <div className="content-grid">
                <section className="panel section-card">
                  <div className="section-header">
                    <div>
                      <div className="eyebrow">Internal matches</div>
                      <h3>Closest indexed company documents</h3>
                    </div>
                  </div>
                  {analysis.related_internal_documents.length ? (
                    <div className="stack-list">
                      {analysis.related_internal_documents.map((document) => (
                        <article key={document.name} className="list-row complex">
                          <div className="list-row-main">
                            <strong>{document.name}</strong>
                            <span>{document.excerpt}</span>
                          </div>
                          <div className="list-row-meta">
                            <span className="tag neutral">{document.type || 'unknown'}</span>
                            <span className="tag neutral">{document.similarity_score ?? 0}% match</span>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state compact">
                      No internal matches were returned. Load internal documents to improve similarity analysis.
                    </div>
                  )}
                </section>

                <section className="panel section-card">
                  <div className="section-header">
                    <div>
                      <div className="eyebrow">Related regulations</div>
                      <h3>Closest stored regulator text</h3>
                    </div>
                  </div>
                  {analysis.related_regulations.length ? (
                    <div className="stack-list">
                      {analysis.related_regulations.map((regulation) => (
                        <article key={regulation.reference} className="list-row complex">
                          <div className="list-row-main">
                            <strong>{regulation.subject || regulation.reference}</strong>
                            <span>{regulation.excerpt}</span>
                          </div>
                          <div className="list-row-meta">
                            <span className="tag neutral">{regulation.source || 'Unknown source'}</span>
                            <span className="tag neutral">{regulation.similarity_score ?? 0}% match</span>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state compact">
                      No regulation chunks are available yet. Run scans to populate the regulation vector collection.
                    </div>
                  )}
                </section>
              </div>
            </div>
          ) : (
            <div className="panel empty-state">
              Upload a document to see its estimated risk level, detected topics, internal document matches, and related
              regulations.
            </div>
          )}
        </div>
      )}
    </section>
  );
}
