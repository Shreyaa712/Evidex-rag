
import {
  FileSearch,
  BookOpen,
  FileText,
  Search,
} from "lucide-react";

export default function EvidenceExplorer({ research }) {
  const sources = research?.sources || [];

  return (
    <div className="evidence-explorer">
      <div className="page-heading">
        <div className="page-icon">
          <FileSearch size={22} />
        </div>

        <div>
          <h1>Evidence & Citations</h1>
          <p>
            Inspect the research evidence supporting your generated answers.
          </p>
        </div>
      </div>

      {!research ? (
        <div className="evidence-empty-state">
          <div className="evidence-empty-icon">
            <Search size={30} />
          </div>

          <h2>No research evidence yet</h2>

          <p>
            Ask a question in the Research Engine first.
            Your retrieved sources and citations will appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="evidence-summary">
            <div className="evidence-summary-header">
              <BookOpen size={19} />
              <h2>Latest Research Answer</h2>
            </div>

            <p>{research.answer}</p>
          </div>

          <div className="evidence-section-header">
            <div>
              <h2>Supporting Evidence</h2>
              <p>
                {sources.length} sources retrieved for this answer
              </p>
            </div>
          </div>

          <div className="evidence-source-list">
            {sources.map((source, index) => (
              <div
                className="evidence-source-card"
                key={`${source.paper_id}-${source.page_number}-${index}`}
              >
                <div className="evidence-source-top">
                  <div className="evidence-source-number">
                    <FileText size={17} />
                    <span>Source {source.number || index + 1}</span>
                  </div>

                  <span className="evidence-page-badge">
                    Page {source.page_number}
                  </span>
                </div>

                <div className="evidence-source-meta">
                  <span>
                    Paper ID: {source.paper_id}
                  </span>

                  <span>
                    Section: {source.section || "Not specified"}
                  </span>
                </div>

                <div className="evidence-source-text">
                  {source.text}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
