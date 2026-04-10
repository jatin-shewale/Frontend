import { Mail, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { api, formatBytes, formatDateTime, formatTimestamp } from '../lib/api';
import type { AlertItem, AuditEvent, ChromaDataResponse, SystemInfoResponse } from '../types';

interface AlertsAuditProps {
  alerts: AlertItem[];
  auditLog: AuditEvent[];
  systemInfo: SystemInfoResponse | null;
  chromaData: ChromaDataResponse | null;
}

export default function AlertsAudit({ alerts, auditLog, systemInfo, chromaData }: AlertsAuditProps) {
  const [emailMessage, setEmailMessage] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const handleSendEmail = async () => {
    setSending(true);
    setEmailMessage(null);
    setEmailError(null);

    try {
      const result = await api.sendAlertEmail('Compliance System Alerts');
      setEmailMessage(result.message ?? 'Alert email sent.');
    } catch (error) {
      setEmailError(error instanceof Error ? error.message : 'Email send failed.');
    } finally {
      setSending(false);
    }
  };

  const internalDocPreviews = chromaData?.previews?.internal_docs ?? [];
  const regulationPreviews = chromaData?.previews?.regulations ?? [];

  return (
    <section className="page-stack">
      <div className="content-grid">
        <section className="panel section-card">
          <div className="section-header">
            <div>
              <div className="eyebrow">System alerts</div>
              <h3>Live compliance and platform alerts</h3>
            </div>
            <button
              type="button"
              className="primary-button"
              disabled={!systemInfo?.email_configured || sending}
              onClick={() => void handleSendEmail()}
            >
              <Mail size={16} />
              <span>{sending ? 'Sending...' : 'Send alert email'}</span>
            </button>
          </div>
          <div className="stack-list">
            {alerts.map((alert, index) => (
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
          {!systemInfo?.email_configured ? (
            <div className="banner danger">SMTP settings are not configured yet, so alert emails are disabled.</div>
          ) : null}
          {emailMessage ? <div className="banner success">{emailMessage}</div> : null}
          {emailError ? <div className="banner danger">{emailError}</div> : null}
        </section>

        <section className="panel section-card">
          <div className="section-header">
            <div>
              <div className="eyebrow">ChromaDB browser</div>
              <h3>Persisted binary files and collection stats</h3>
            </div>
          </div>
          <div className="stack-list">
            <article className="list-row">
              <div className="list-row-main">
                <strong>Persist directory</strong>
                <span>{chromaData?.persist_dir ?? 'Not available'}</span>
              </div>
            </article>
            <article className="list-row">
              <div className="list-row-main">
                <strong>Internal docs collection</strong>
                <span>{chromaData?.collections?.internal_docs ?? 0} indexed chunks</span>
              </div>
            </article>
            <article className="list-row">
              <div className="list-row-main">
                <strong>Regulations collection</strong>
                <span>{chromaData?.collections?.regulations ?? 0} indexed chunks</span>
              </div>
            </article>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>File</th>
                  <th>Size</th>
                  <th>Updated</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {(chromaData?.files ?? []).slice(0, 20).map((file) => (
                  <tr key={file.relative_path}>
                    <td>{file.relative_path}</td>
                    <td>{formatBytes(file.size_bytes)}</td>
                    <td>{formatTimestamp(file.modified_at)}</td>
                    <td>{file.extension || 'bin'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="content-grid chroma-preview-grid">
            <section className="detail-block">
              <div className="eyebrow">Readable internal docs preview</div>
              <div className="stack-list">
                {internalDocPreviews.length ? (
                  internalDocPreviews.map((item) => (
                    <article key={item.id} className="list-row">
                      <div className="list-row-main">
                        <strong>{item.id}</strong>
                        <span>{item.document_preview}</span>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="empty-state compact">No readable internal document chunks available yet.</div>
                )}
              </div>
            </section>
            <section className="detail-block">
              <div className="eyebrow">Readable regulations preview</div>
              <div className="stack-list">
                {regulationPreviews.length ? (
                  regulationPreviews.map((item) => (
                    <article key={item.id} className="list-row">
                      <div className="list-row-main">
                        <strong>{item.id}</strong>
                        <span>{item.document_preview}</span>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="empty-state compact">No readable regulation chunks available yet.</div>
                )}
              </div>
            </section>
          </div>
        </section>
      </div>

      <section className="panel section-card">
        <div className="section-header">
          <div>
            <div className="eyebrow">Audit log</div>
            <h3>Tracked system activity</h3>
          </div>
          <div className="section-copy inline">
            <ShieldCheck size={16} />
            <span>{auditLog.length} events loaded</span>
          </div>
        </div>
        <div className="stack-list">
          {auditLog.length ? (
            auditLog.map((event: AuditEvent, index) => (
              <article key={`${event.timestamp}-${index}`} className="list-row complex">
                <div className="list-row-main">
                  <strong>{event.action}</strong>
                  <span>{JSON.stringify(event.details)}</span>
                </div>
                <div className="list-row-meta">
                  <span className="tag neutral">{event.event_type}</span>
                  <span className="tag neutral">{event.level}</span>
                  <span className="tag neutral">{formatDateTime(event.timestamp)}</span>
                </div>
              </article>
            ))
          ) : (
            <div className="empty-state">No audit events have been recorded yet.</div>
          )}
        </div>
      </section>
    </section>
  );
}
