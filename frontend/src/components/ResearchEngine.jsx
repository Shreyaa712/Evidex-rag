
import { useState } from "react";
import {
  Search,
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  FileText,
  LoaderCircle,
  BookOpen,
  ShieldCheck,
  RotateCcw,
  XCircle,
} from "lucide-react";

import { askQuestion } from "../services/api";

const suggestions = [
  {
    category: "RETRIEVAL",
    question: "How does Dense Passage Retrieval work?",
  },
  {
    category: "LLM RESEARCH",
    question: "What causes the Lost in the Middle problem?",
  },
  {
    category: "EVALUATION",
    question: "How can RAG evaluation measure answer quality?",
  },
];

export default function ResearchEngine({ onResearchComplete }) {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAsk(event) {
    event.preventDefault();

    if (question.trim().length < 3 || loading) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const data = await askQuestion(question.trim());
      setResult(data);
      onResearchComplete(data);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function resetResearch() {
    setQuestion("");
    setResult(null);
    setError("");
    onResearchComplete(null);
  }

  return (
    <div className="research-engine">

      {/* Research introduction */}

      <div className="engine-intro">
        <div className="engine-eyebrow">
          <Sparkles size={14} />
          INTELLIGENT RESEARCH WORKSPACE
        </div>

        <h2>
          Discover insights.
          <br />
          <span>Backed by evidence.</span>
        </h2>

        <p>
          Ask complex questions across your research papers.
          Evidex retrieves relevant evidence and generates
          answers grounded in your documents.
        </p>
      </div>

      {/* Question input */}

      <form className="research-query-card" onSubmit={handleAsk}>
        <div className="query-card-header">
          <div className="query-heading">
            <div className="query-icon">
              <Search size={19} />
            </div>

            <div>
              <strong>Research Query</strong>
              <span>What would you like to investigate?</span>
            </div>
          </div>

          <div className="query-mode">
            <span className="mode-dot"></span>
            Research mode
          </div>
        </div>

        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask anything about your research papers..."
          rows={4}
          disabled={loading}
        />

        <div className="query-card-footer">
          <span>
            <ShieldCheck size={14} />
            Answers supported by retrieved evidence
          </span>

          <button
            className="ask-button"
            type="submit"
            disabled={loading || question.trim().length < 3}
          >
            {loading ? (
              <>
                <LoaderCircle className="spin" size={17} />
                Researching...
              </>
            ) : (
              <>
                Ask Evidex
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Error message */}

      {error && (
        <div className="research-error">
          <XCircle size={19} />
          <span>{error}</span>
        </div>
      )}

      {/* Loading state */}

      {loading && (
        <div className="research-loading">
          <LoaderCircle className="spin" size={27} />

          <div>
            <strong>Investigating your question...</strong>
            <p>
              Retrieving relevant research and generating
              an evidence-backed response.
            </p>
          </div>
        </div>
      )}

      {/* Suggested questions */}

      {!result && !loading && (
        <div className="suggestion-section">
          <div className="section-heading">
            <div>
              <h3>Explore research questions</h3>
              <p>Not sure where to start? Try one of these.</p>
            </div>

            <Sparkles size={19} />
          </div>

          <div className="suggestion-grid">
            {suggestions.map((item) => (
              <button
                className="suggestion-card"
                key={item.question}
                type="button"
                onClick={() => setQuestion(item.question)}
              >
                <span>{item.category}</span>

                <strong>{item.question}</strong>

                <ArrowUpRight size={17} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Research answer */}

      {result && (
        <div className="research-results">

          <div className="results-heading">
            <div>
              <span className="results-eyebrow">
                <Sparkles size={13} />
                RESEARCH RESULTS
              </span>

              <h3>Research findings</h3>
            </div>

            <button
              className="new-research-button"
              onClick={resetResearch}
              type="button"
            >
              <RotateCcw size={15} />
              New research
            </button>
          </div>

          <div className="answer-card">
            <div className="answer-card-heading">
              <div className="answer-icon">
                <BookOpen size={19} />
              </div>

              <div>
                <strong>Generated Answer</strong>
                <span>Based on retrieved research evidence</span>
              </div>
            </div>

            <div className="original-question">
              <span>YOUR QUESTION</span>
              <p>{question}</p>
            </div>

            <div className="answer-content">
              {result.answer}
            </div>
          </div>

          <div className="sources-card">
            <div className="sources-heading">
              <div>
                <h3>Retrieved evidence</h3>
                <p>
                  Research passages used to support this answer.
                </p>
              </div>

              <span className="source-count">
                {result.sources?.length || 0} Sources
              </span>
            </div>

            {result.sources?.length > 0 ? (
              result.sources.map((source) => (
                <div
                  className="source-item"
                  key={`${source.number}-${source.paper_id}-${source.page_number}`}
                >
                  <div className="source-item-heading">
                    <div className="source-file-icon">
                      <FileText size={17} />
                    </div>

                    <div>
                      <strong>
                        Source [{source.number}]
                      </strong>

                      <span>
                        Paper {source.paper_id}
                        {" · "}
                        Page {source.page_number}
                        {source.section && ` · ${source.section}`}
                      </span>
                    </div>
                  </div>

                  <blockquote>{source.text}</blockquote>
                </div>
              ))
            ) : (
              <p className="no-sources">
                No source passages were returned for this answer.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Research footer */}

      {!result && (
        <div className="engine-footer">
          <div>
            <ShieldCheck size={16} />
            Evidence-first research
          </div>

          <span>Powered by Evidex RAG</span>
        </div>
      )}
    </div>
  );
}
