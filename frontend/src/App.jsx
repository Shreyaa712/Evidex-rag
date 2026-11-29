
import { useState } from "react";
import {
  Search,
  Library,
  FileSearch,
  Bell,
  ChevronDown,
} from "lucide-react";

import Sidebar from "./components/Sidebar";
import ResearchEngine from "./components/ResearchEngine";
import "./App.css";
import ResearchLibrary from "./components/ResearchLibrary";
import EvidenceExplorer from "./components/EvidenceExplorer";
const pageDetails = {
  engine: {
    title: "Research Engine",
    subtitle: "Explore knowledge across your research papers.",
    icon: Search,
  },
  library: {
    title: "Research Library",
    subtitle: "Manage and organize your research collection.",
    icon: Library,
  },
  evidence: {
    title: "Evidence & Citations",
    subtitle: "Inspect supporting evidence behind your answers.",
    icon: FileSearch,
  },
};

export default function App() {
  const [latestResearch, setLatestResearch] = useState(null);
  const [activePage, setActivePage] = useState("engine");
  const currentPage = pageDetails[activePage];
  const PageIcon = currentPage.icon;

  return (
    <div className="app-layout">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <strong>{currentPage.title}</strong>
          </div>

          <div className="topbar-actions">
            <div className="system-status">
              <span className="status-dot"></span>
              System ready
            </div>

            <button className="icon-button">
              <Bell size={19} />
            </button>

            <button className="workspace-switcher">
              <span className="small-avatar">R</span>
              Workspace
              <ChevronDown size={15} />
            </button>
          </div>
        </header>

        <section className="page-content">
          {activePage === "engine" ? (
            <ResearchEngine onResearchComplete={setLatestResearch} />
          ) : activePage === "library" ? (
            <ResearchLibrary />
          ) : (
            
            <EvidenceExplorer research={latestResearch} />
          )}
        </section>
      </main>
    </div>
  );
}

