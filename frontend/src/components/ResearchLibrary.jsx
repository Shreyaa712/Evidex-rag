
import { useEffect, useRef, useState } from "react";
import { uploadPDF, getDocuments, deleteDocument } from "../services/api";
import {
  Upload,
  FileText,
  FolderOpen,
  Search,
  FileUp,
  CheckCircle2,
  Clock3,
  AlertCircle,
  X,
  Plus,
  BookOpen,
  Database,
} from "lucide-react";
import {
  // Keep your existing icons
  Trash2,
} from "lucide-react";

export default function ResearchLibrary() {
  const fileInputRef = useRef(null);

  const [deletingId, setDeletingId] = useState(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [documents, setDocuments] = useState([]);


useEffect(() => {
  async function loadDocuments() {
    try {
      const data = await getDocuments();

      setDocuments(
        data.documents.map((doc) => ({
          id: doc.paper_id,
          name: doc.paper_name,
          pageCount: doc.page_count,
          chunkCount: doc.chunk_count,
          status: doc.status,
        }))
      );
    } catch (error) {
      setUploadError(error.message);
    }
  }

  loadDocuments();
}, []);


  // Select and validate a PDF
  function handleFile(file) {
    if (!file) return;

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setUploadError("Please select a PDF file.");
      setUploadMessage("");
      return;
    }

    setUploadError("");
    setUploadMessage("");
    setSelectedFile(file);
  }

  // Handle file picker selection
  function handleFileChange(event) {
    handleFile(event.target.files[0]);
    event.target.value = "";
  }

  // Upload PDF and index it through FastAPI
  async function handleUpload() {
    if (!selectedFile || uploading) return;

    setUploading(true);
    setUploadMessage("");
    setUploadError("");

    try {
      const result = await uploadPDF(selectedFile);

      const newDocument = {
        id: result.paper_id,
        name: result.paper_name,
        pageCount: result.page_count,
        chunkCount: result.chunk_count,
        status: "indexed",
      };

      setDocuments((previous) => [
        newDocument,
        ...previous,
      ]);

      setUploadMessage(
        `${result.paper_name} uploaded and indexed successfully!`
      );

      setSelectedFile(null);
    } catch (error) {
      setUploadError(error.message || "PDF upload failed.");
    } finally {
      setUploading(false);
    }
  }

  // Handle drag and drop
  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    handleFile(event.dataTransfer.files[0]);
  }

  // Remove selected file
  function removeSelectedFile() {
    if (uploading) return;
    setSelectedFile(null);
    setUploadError("");
    setUploadMessage("");
  }

  // Search documents
  const filteredDocuments = documents.filter((document) =>
    document.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Dynamic statistics
  const indexedCount = documents.filter(
    (doc) => doc.status === "indexed"
  ).length;

  const processingCount = documents.filter(
    (doc) => doc.status === "processing"
  ).length;

  const totalChunks = documents.reduce(
    (total, doc) => total + doc.chunkCount,
    0
  );

  async function handleDelete(paperId) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this document? This action cannot be undone."
  );

  if (!confirmed) return;

  try {
    setDeletingId(paperId);
    setUploadError("");

    await deleteDocument(paperId);

    setDocuments((previousDocuments) =>
      previousDocuments.filter((doc) => doc.id !== paperId)
    );
  } catch (error) {
    setUploadError(error.message);
  } finally {
    setDeletingId(null);
  }
}

  return (
    <div className="research-library">

      {/* Page heading */}
      <div className="library-heading">
        <div>
          <div className="library-eyebrow">
            KNOWLEDGE MANAGEMENT
          </div>

          <h1>Research Library</h1>

          <p>
            Organize your research papers and build your evidence
            collection.
          </p>
        </div>

        <button
          className="library-upload-button"
          onClick={() => fileInputRef.current?.click()}
        >
          <Plus size={18} />
          Upload PDF
        </button>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={handleFileChange}
      />

      {/* Statistics */}
      <div className="library-stats">

        <div className="library-stat-card">
          <div className="library-stat-icon purple">
            <BookOpen size={20} />
          </div>

          <div>
            <span>Total papers</span>
            <strong>{documents.length}</strong>
          </div>
        </div>

        <div className="library-stat-card">
          <div className="library-stat-icon green">
            <CheckCircle2 size={20} />
          </div>

          <div>
            <span>Indexed</span>
            <strong>{indexedCount}</strong>
          </div>
        </div>

        <div className="library-stat-card">
          <div className="library-stat-icon orange">
            <Clock3 size={20} />
          </div>

          <div>
            <span>Processing</span>
            <strong>{processingCount}</strong>
          </div>
        </div>

        <div className="library-stat-card">
          <div className="library-stat-icon blue">
            <Database size={20} />
          </div>

          <div>
            <span>Total chunks</span>
            <strong>{totalChunks}</strong>
          </div>
        </div>

      </div>

      {/* Upload section */}
      <section className="library-section">

        <div className="library-section-heading">
          <div>
            <h2>Add research papers</h2>
            <p>
              Upload PDF documents to your research workspace.
            </p>
          </div>
        </div>

        <div
          className={`upload-dropzone ${
            isDragging ? "dragging" : ""
          }`}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => {
            if (!uploading) fileInputRef.current?.click();
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              fileInputRef.current?.click();
            }
          }}
        >
          <div className="upload-icon">
            <FileUp size={27} />
          </div>

          <h3>Drag and drop your PDF here</h3>

          <p>
            or <span>browse files</span> from your computer
          </p>

          <div className="upload-file-hint">
            <FileText size={14} />
            PDF files only
          </div>
        </div>

        {/* Selected file */}
        {selectedFile && (
          <div className="selected-file-card">

            <div className="selected-file-icon">
              <FileText size={21} />
            </div>

            <div className="selected-file-info">
              <strong>{selectedFile.name}</strong>

              <span>
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                {" · "}
                Ready for upload
              </span>
            </div>

            <span className="file-ready-status">
              <CheckCircle2 size={15} />
              Ready
            </span>

            <button
              className="library-upload-button"
              onClick={handleUpload}
              disabled={uploading}
            >
              {uploading ? (
                <>
                  <Clock3 size={16} />
                  Indexing...
                </>
              ) : (
                <>
                  <Upload size={16} />
                  Upload & Index
                </>
              )}
            </button>

            <button
              className="remove-file-button"
              onClick={removeSelectedFile}
              disabled={uploading}
              aria-label="Remove selected file"
            >
              <X size={17} />
            </button>

          </div>
        )}

        {/* Upload success and error feedback */}
        {uploadMessage && (
          <div className="upload-feedback success">
            <CheckCircle2 size={16} />
            {uploadMessage}
          </div>
        )}

        {uploadError && (
          <div className="upload-feedback error">
            <AlertCircle size={16} />
            {uploadError}
          </div>
        )}

        <div className="upload-note">
          <AlertCircle size={15} />
          Your documents will be processed and indexed before they
          become available for research.
        </div>

      </section>

      {/* Document listing */}
      <section className="library-section documents-section">

        <div className="library-section-heading document-heading">

          <div>
            <h2>Your documents</h2>
            <p>
              Browse and manage your uploaded research papers.
            </p>
          </div>

          <div className="document-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
            />
          </div>

        </div>

        {/* Document table */}
        <div className="document-table">

          <div className="document-table-header">
            <span>DOCUMENT</span>
            <span>PAGES</span>
            <span>CHUNKS</span>
            <span>INDEXING STATUS</span>
          </div>

          {filteredDocuments.length === 0 ? (

            <div className="library-empty-state">

              <div className="empty-folder-icon">
                <FolderOpen size={31} />
              </div>

              <h3>
                {searchQuery
                  ? "No matching documents"
                  : "Your research library is empty"}
              </h3>

              <p>
                {searchQuery
                  ? "Try a different search term."
                  : "Upload your first research paper to start building your knowledge collection."}
              </p>

              {!searchQuery && (
                <button
                  className="empty-upload-button"
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
                >
                  <Upload size={16} />
                  Upload your first PDF
                </button>
              )}

            </div>

          ) : (

            filteredDocuments.map((document) => (

              <div
                className="document-row"
                key={document.id}
              >

                <div className="document-name">
                  <div className="document-pdf-icon">
                    <FileText size={19} />
                  </div>

                  <span>{document.name}</span>
                </div>

                <span>{document.pageCount ?? "—"}</span>

                <span>{document.chunkCount ?? "—"}</span>
                <button
                    className="delete-document-btn"
                    onClick={() => handleDelete(document.id)}
                    disabled={deletingId === document.id}
                    title="Delete document"
>
                    {deletingId === document.id ? (
                    <Clock3 size={17} />
                    ) : (
                    <Trash2 size={17} />
                    )}
                </button>

                <span
                  className={`index-status ${document.status}`}
                >
                  {document.status === "indexed" ? (
                    <CheckCircle2 size={15} />
                  ) : document.status === "processing" ? (
                    <Clock3 size={15} />
                  ) : (
                    <AlertCircle size={15} />
                  )}

                  {document.status}
                </span>

              </div>

            ))

          )}

        </div>

      </section>

      {/* Indexing status legend */}
      <div className="indexing-legend">

        <span>INDEXING STATUS</span>

        <div>
          <i className="legend-dot indexed-dot" />
          Indexed
        </div>

        <div>
          <i className="legend-dot processing-dot" />
          Processing
        </div>

        <div>
          <i className="legend-dot failed-dot" />
          Failed
        </div>

      </div>

    </div>
  );

}