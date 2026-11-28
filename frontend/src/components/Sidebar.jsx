
import {
  Search,
  Library,
  FileSearch,
  BrainCircuit,
  Settings,
  PanelLeftClose,
} from "lucide-react";

const navigation = [
  {
    id: "engine",
    label: "Research Engine",
    icon: Search,
  },
  {
    id: "library",
    label: "Research Library",
    icon: Library,
  },
  {
    id: "evidence",
    label: "Evidence & Citations",
    icon: FileSearch,
  },
];

export default function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <BrainCircuit size={23} />
        </div>

        <div>
          <h2>EVIDEX</h2>
          <span>RESEARCH INTELLIGENCE</span>
        </div>

        <button className="collapse-button" title="Sidebar">
          <PanelLeftClose size={18} />
        </button>
      </div>

      <div className="sidebar-workspace">
        <span className="sidebar-label">WORKSPACE</span>
        <div className="workspace-card">
          <div className="workspace-avatar">R</div>
          <div>
            <strong>Research Workspace</strong>
            <span>Personal library</span>
          </div>
        </div>
      </div>

      <div className="sidebar-navigation">
        <span className="sidebar-label">RESEARCH TOOLS</span>

        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              className={`nav-item ${
                activePage === item.id ? "active" : ""
              }`}
              onClick={() => setActivePage(item.id)}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-status">
          <span className="status-dot"></span>
          <span>Research engine ready</span>
        </div>

        <button className="settings-button">
          <Settings size={18} />
          <span>Settings</span>
        </button>

        <div className="sidebar-footer">
          <div className="profile-avatar">E</div>
          <div>
            <strong>Evidex User</strong>
            <span>Research workspace</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
