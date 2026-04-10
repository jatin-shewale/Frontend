import { ExternalLink, FileJson, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, formatDateTime } from '../lib/api';
import type { ReportDetail, ReportSummary } from '../types';

interface ReportsProps {
  reports: ReportSummary[];
}

function renderValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join(', ');
  }
  if (value === null || value === undefined || value === '') {
    return 'Not available';
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

export default function Reports({ reports }: ReportsProps) {
  const [selectedFilename, setSelectedFilename] = useState<string | null>(reports[0]?.filename ?? null);
  const [selectedReport, setSelectedReport] = useState<ReportDetail | null>(null);
  const [markdownPreview, setMarkdownPreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reportLooksEmpty =
    !!selectedReport &&
    selectedReport.executive_summary.total_changes === 0 &&
    selectedReport.executive_summary.critical_impacts === 0 &&
    selectedReport.executive_summary.moderate_impacts === 0 &&
    selectedReport.impact_matrix.length === 0 &&
    selectedReport.draft_amendments.length === 0;

  useEffect(() => {
    if (!reports.length) {
      setSelectedFilename(null);
      setSelectedReport(null);
      return;
    }

    if (!selectedFilename || !reports.some((report) => report.filename === selectedFilename)) {
      setSelectedFilename(reports[0].filename);
    }
  }, [reports, selectedFilename]);

  useEffect(() => {
    let active = true;

    async function loadDetail() {
      if (!selectedFilename) {
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const [detail, markdown] = await Promise.all([
          api.getReport(selectedFilename),
          api.getReportMarkdown(selectedFilename).catch(() => ''),
        ]);
        if (active) {
          setSelectedReport(detail);
          setMarkdownPreview(markdown);
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load the report.');
          setSelectedReport(null);
          setMarkdownPreview('');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadDetail();
    return () => {
      active = false;
    };
  }, [selectedFilename]);

  if (!reports.length) {
    return (
      <section className="page-stack">
        <div className="panel empty-state">
          No generated reports yet. Run the full pipeline from Operations and the latest JSON reports will show up here.
        </div>
      </section>
    );
  }

  return (
    <section className="page-stack">
      <div className="hero-card panel enterprise-hero">
        <div>
          <div className="eyebrow">Report intelligence</div>
          <h2>Review generated compliance reports, decisions, impacts, and drafted amendments in one place.</h2>
          <p className="section-copy">
            The report workspace combines saved JSON output, markdown previews, and enterprise decision support so
            teams can move from analysis to action quickly.
          </p>
        </div>
        <div className="hero-meta">
          <span className="status-pill tone-success">{reports.length} reports available</span>
          <span className="status-pill tone-neutral">{selectedReport?.source || 'Awaiting selection'}</span>
        </div>
      </div>

      <section className="report-layout">
      <aside className="panel report-list">
        <div className="section-header">
          <div>
            <div className="eyebrow">Generated output</div>
            <h3>Available reports</h3>
          </div>
        </div>
        <div className="stack-list">
          {reports.map((report) => (
            <button
              key={report.filename}
              type="button"
              className={`report-list-item ${selectedFilename === report.filename ? 'active' : ''}`}
              onClick={() => setSelectedFilename(report.filename)}
            >
              <div className="report-list-icon">
                <FileJson size={16} />
              </div>
              <div className="report-list-copy">
                <strong>{report.title || report.filename}</strong>
                <span>{report.source || 'Unknown source'}</span>
                <span>{formatDateTime(report.generated_at)}</span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section className="panel report-detail">
        {loading ? (
          <div className="empty-state">Loading report details...</div>
        ) : error ? (
          <div className="banner danger">{error}</div>
        ) : selectedReport ? (
          <div className="page-stack">
            {reportLooksEmpty ? (
              <div className="banner warning">
                This saved report contains no structured changes or impacts. It usually means the pipeline extracted
                the source text but did not receive a usable structured analysis for that run. Re-run the full
                pipeline with Ollama available to generate richer reports going forward.
              </div>
            ) : null}
            <div className="report-header">
              <div className="report-header-copy">
                <div className="eyebrow">Selected report</div>
                <h3>{selectedReport.title}</h3>
                <p className="section-copy">
                  Generated {formatDateTime(selectedReport.generated_at)} from {selectedReport.source || 'unknown source'}.
                </p>
              </div>
              <div className="report-actions">
                <a
                  className="link-button"
                  href={`/reports/${encodeURIComponent(selectedFilename ?? '')}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={15} />
                  <span>Open raw JSON</span>
                </a>
                <a
                  className="link-button"
                  href={`/api/reports/${encodeURIComponent(selectedFilename ?? '')}/download?format=json`}
                >
                  <span>Download JSON</span>
                </a>
                <a
                  className="link-button"
                  href={`/api/reports/${encodeURIComponent(selectedFilename ?? '')}/download?format=markdown`}
                >
                  <span>Download Markdown</span>
                </a>
              </div>
            </div>

            <div className="metric-grid report-metrics">
              <article className="metric-card panel">
                <div className="metric-value">{selectedReport.executive_summary.total_changes}</div>
                <div className="metric-label">Total changes</div>
              </article>
              <article className="metric-card panel">
                <div className="metric-value">{selectedReport.executive_summary.critical_impacts}</div>
                <div className="metric-label">Critical impacts</div>
              </article>
              <article className="metric-card panel">
                <div className="metric-value">{selectedReport.executive_summary.moderate_impacts}</div>
                <div className="metric-label">Moderate impacts</div>
              </article>
              <article className="metric-card panel">
                <div className="metric-value">{selectedReport.executive_summary.documents_affected.length}</div>
                <div className="metric-label">Documents affected</div>
              </article>
            </div>

            <section className="detail-block">
              <div className="eyebrow">Regulation</div>
              <div className="detail-grid">
                <div>
                  <span className="detail-label">ID</span>
                  <strong>{selectedReport.regulation.id || 'Not available'}</strong>
                </div>
                <div>
                  <span className="detail-label">Title</span>
                  <strong>{selectedReport.regulation.title || 'Not available'}</strong>
                </div>
                <div>
                  <span className="detail-label">Date</span>
                  <strong>{selectedReport.regulation.date || 'Not available'}</strong>
                </div>
                <div>
                  <span className="detail-label">Generated</span>
                  <strong>{formatDateTime(selectedReport.generated_at)}</strong>
                </div>
              </div>
            </section>

            <section className="detail-block">
              <div className="section-header">
                <div>
                  <div className="eyebrow">Decision recommendations</div>
                  <h4>Enterprise decisions leadership should take</h4>
                </div>
              </div>
              {selectedReport.decision_recommendations.length ? (
                <div className="stack-list">
                  {selectedReport.decision_recommendations.map((decision, index) => (
                    <article key={`${index}-${renderValue(decision.title)}`} className="list-row complex">
                      <div className="list-row-main">
                        <strong>{renderValue(decision.title)}</strong>
                        <span>{renderValue(decision.recommended_decision)}</span>
                        <span>{renderValue(decision.rationale)}</span>
                      </div>
                      <div className="list-row-meta">
                        <span className="tag neutral">{renderValue(decision.owner)}</span>
                        <span className="tag neutral">{renderValue(decision.urgency)}</span>
                        <span className="tag neutral">{renderValue(decision.approval_level)}</span>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state compact">No enterprise decision recommendations were generated for this report.</div>
              )}
            </section>

            <section className="detail-block">
              <div className="section-header">
                <div>
                  <div className="eyebrow">Priority actions</div>
                  <h4>Most urgent remediation steps</h4>
                </div>
              </div>
              {selectedReport.priority_actions.length ? (
                <div className="stack-list">
                  {selectedReport.priority_actions.map((action, index) => (
                    <article key={`${index}-${renderValue(action.document)}`} className="list-row">
                      <div className="list-row-main">
                        <strong>{renderValue(action.document)}</strong>
                        <span>{renderValue(action.required_action ?? action.action)}</span>
                      </div>
                      <span className="tag neutral">{renderValue(action.urgency)}</span>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state compact">No priority actions were generated for this report.</div>
              )}
            </section>

            <section className="detail-block">
              <div className="section-header">
                <div>
                  <div className="eyebrow">Impact matrix</div>
                  <h4>Detected document impacts</h4>
                </div>
              </div>
              {selectedReport.impact_matrix.length ? (
                <div className="stack-list">
                  {selectedReport.impact_matrix.map((impact, index) => (
                    <article key={`${index}-${renderValue(impact.document)}`} className="list-row complex">
                      <div className="list-row-main">
                        <strong>{renderValue(impact.document)}</strong>
                        <span>{renderValue(impact.required_action ?? impact.action)}</span>
                      </div>
                      <div className="list-row-meta">
                        <span className="tag neutral">{renderValue(impact.impact_level)}</span>
                        <span className="tag neutral">{renderValue(impact.deadline_urgency ?? impact.urgency)}</span>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state compact">No impact rows are available in this report.</div>
              )}
            </section>

            <section className="detail-block">
              <div className="section-header">
                <div>
                  <div className="eyebrow">Draft amendments</div>
                  <h4>Suggested document updates</h4>
                </div>
              </div>
              {selectedReport.draft_amendments.length ? (
                <div className="stack-list">
                  {selectedReport.draft_amendments.map((draft, index) => (
                    <article key={`${index}-${renderValue(draft.document)}`} className="draft-card">
                      <div className="draft-header">
                        <FileText size={16} />
                        <strong>{renderValue(draft.document)}</strong>
                      </div>
                      <p>{renderValue(draft.amendment ?? draft.draft_text ?? draft.text)}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state compact">No draft amendments were generated for this report.</div>
              )}
            </section>

            <section className="detail-block">
              <div className="section-header">
                <div>
                  <div className="eyebrow">Rendered markdown</div>
                  <h4>View the saved report inside the app</h4>
                </div>
              </div>
              {markdownPreview ? (
                <div className="markdown-preview">
                  <pre>{markdownPreview}</pre>
                </div>
              ) : (
                <div className="empty-state compact">Markdown preview is not available for this report.</div>
              )}
            </section>
          </div>
        ) : (
          <div className="empty-state">Select a report to inspect its details.</div>
        )}
      </section>
      </section>
    </section>
  );
}
