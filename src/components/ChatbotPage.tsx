import { Bot, Send, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { api } from '../lib/api';
import type { ChatResponse } from '../types';

const starterQuestions = [
  'What internal documents should we update for digital lending compliance?',
  'Summarize the latest compliance risks from our reports.',
  'Which policy areas are most likely impacted by customer consent changes?',
];

export default function ChatbotPage() {
  const [question, setQuestion] = useState(starterQuestions[0]);
  const [response, setResponse] = useState<ChatResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAsk = async (nextQuestion?: string) => {
    const prompt = (nextQuestion ?? question).trim();
    if (!prompt) {
      setError('Enter a question for the AI chatbot.');
      return;
    }

    setQuestion(prompt);
    setLoading(true);
    setError(null);

    try {
      const result = await api.chat(prompt);
      setResponse(result);
    } catch (chatError) {
      setError(chatError instanceof Error ? chatError.message : 'Chatbot request failed.');
      setResponse(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page-stack">
      <div className="content-grid">
        <section className="panel section-card">
          <div className="section-header">
            <div>
              <div className="eyebrow">Enterprise chatbot</div>
              <h3>Ask compliance questions using local reports, alerts, and internal documents</h3>
            </div>
          </div>
          <div className="chat-input-wrap">
            <textarea
              className="chat-input"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask what changed, what documents are affected, what to update, or what the latest risks are."
            />
            <button type="button" className="primary-button" disabled={loading} onClick={() => void handleAsk()}>
              <Send size={16} />
              <span>{loading ? 'Thinking...' : 'Ask chatbot'}</span>
            </button>
          </div>
          <div className="starter-grid">
            {starterQuestions.map((item) => (
              <button key={item} type="button" className="starter-card" onClick={() => void handleAsk(item)}>
                <Sparkles size={15} />
                <span>{item}</span>
              </button>
            ))}
          </div>
          {error ? <div className="banner danger">{error}</div> : null}
        </section>

        <section className="panel section-card">
          <div className="section-header">
            <div>
              <div className="eyebrow">How it answers</div>
              <h3>Local-first copilot flow</h3>
            </div>
          </div>
          <div className="stack-list">
            <article className="list-row">
              <div className="list-row-main">
                <strong>Looks at local context first</strong>
                <span>Reports, alerts, and internal documents are used as source material for each answer.</span>
              </div>
            </article>
            <article className="list-row">
              <div className="list-row-main">
                <strong>Uses Ollama when available</strong>
                <span>If the local model is online, the answer is expanded with stronger narrative guidance.</span>
              </div>
            </article>
            <article className="list-row">
              <div className="list-row-main">
                <strong>Still works without the model</strong>
                <span>The backend falls back to deterministic local analysis so the chatbot remains usable offline.</span>
              </div>
            </article>
          </div>
        </section>
      </div>

      <section className="panel section-card">
        <div className="section-header">
          <div>
            <div className="eyebrow">AI response</div>
            <h3>Detailed guidance</h3>
          </div>
          {response ? (
            <span className={`status-pill ${response.used_model ? 'tone-success' : 'tone-neutral'}`}>
              {response.used_model ? 'Answered with Ollama' : 'Answered with local fallback'}
            </span>
          ) : null}
        </div>

        {response ? (
          <div className="page-stack">
            <div className="chat-answer">
              <Bot size={18} />
              <p>{response.answer}</p>
            </div>

            <div className="content-grid">
              <section className="detail-block">
                <div className="eyebrow">Suggested actions</div>
                <div className="stack-list">
                  {response.suggested_actions.length ? (
                    response.suggested_actions.map((item, index) => (
                      <article key={`${index}-${item}`} className="list-row">
                        <div className="list-row-main">
                          <strong>Recommendation {index + 1}</strong>
                          <span>{item}</span>
                        </div>
                      </article>
                    ))
                  ) : (
                    <div className="empty-state compact">No suggested actions were generated.</div>
                  )}
                </div>
              </section>

              <section className="detail-block">
                <div className="eyebrow">Source evidence</div>
                <div className="stack-list">
                  {response.sources.documents.slice(0, 3).map((item) => (
                    <article key={item.path} className="list-row complex">
                      <div className="list-row-main">
                        <strong>{item.name}</strong>
                        <span>{item.excerpt}</span>
                      </div>
                      <span className="tag neutral">{item.similarity_score ?? 0}%</span>
                    </article>
                  ))}
                  {response.sources.reports.slice(0, 2).map((item) => (
                    <article key={item.reference} className="list-row complex">
                      <div className="list-row-main">
                        <strong>{item.subject || item.reference}</strong>
                        <span>{item.source}</span>
                      </div>
                      <span className="tag neutral">{item.similarity_score ?? 0}%</span>
                    </article>
                  ))}
                  {!response.sources.documents.length && !response.sources.reports.length ? (
                    <div className="empty-state compact">No related evidence was found for this question yet.</div>
                  ) : null}
                </div>
              </section>
            </div>
          </div>
        ) : (
          <div className="empty-state">
            Ask the chatbot about the latest regulatory changes, report findings, affected documents, or what should be updated next.
          </div>
        )}
      </section>
    </section>
  );
}
