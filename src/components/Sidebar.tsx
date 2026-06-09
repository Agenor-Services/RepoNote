import React from "react";
import { FilePlus, FolderOpen, Trash2, Sun, Moon, FileText, Settings, RefreshCw, Cloud, AlertTriangle, CheckCircle } from "lucide-react";
import { GitHubFile } from "../utils/github";

export interface Note {
  id: string;
  title: string;
  path: string;
  lastModified: number;
}

interface SidebarProps {
  notes: Note[];
  activeNoteId: string | null;
  collapsed: boolean;
  isLightTheme: boolean;
  onNoteSelect: (noteId: string) => void;
  onNewNote: () => void;
  onOpenNote: () => void;
  onDeleteNote: (noteId: string) => void;
  onToggleTheme: () => void;
  // GitHub Integration Props
  githubNotes: GitHubFile[];
  activeGithubPath: string | null;
  githubSyncStatus: "connected" | "not_connected" | "syncing" | "synced" | "conflict" | "error";
  onGitHubNoteSelect: (path: string) => void;
  onSyncNow: () => void;
  onNewGitHubNote: () => void;
  onOpenSettings: () => void;
  gitHubConfigured: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  notes,
  activeNoteId,
  collapsed,
  isLightTheme,
  onNoteSelect,
  onNewNote,
  onDeleteNote,
  onToggleTheme,
  onOpenNote,
  // GitHub
  githubNotes,
  activeGithubPath,
  githubSyncStatus,
  onGitHubNoteSelect,
  onSyncNow,
  onNewGitHubNote,
  onOpenSettings,
  gitHubConfigured,
}) => {
  if (collapsed) return null;

  const renderStatusIndicator = () => {
    switch (githubSyncStatus) {
      case "syncing":
        return (
          <span style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--accent-cyan)", fontSize: "0.7rem" }}>
            <span className="sync-spinner" style={{ display: "inline-block", width: "10px", height: "10px", border: "1.5px solid var(--text-dark)", borderTopColor: "var(--accent-cyan)", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
            Syncing...
          </span>
        );
      case "synced":
        return (
          <span style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--success)", fontSize: "0.7rem" }}>
            <CheckCircle size={10} />
            Synced
          </span>
        );
      case "connected":
        return (
          <span style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--success)", fontSize: "0.7rem" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "var(--success)" }} />
            Connected
          </span>
        );
      case "conflict":
        return (
          <span style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--warning)", fontSize: "0.7rem" }}>
            <AlertTriangle size={10} />
            Conflict
          </span>
        );
      case "error":
        return (
          <span style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--danger)", fontSize: "0.7rem" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "var(--danger)" }} />
            Sync Error
          </span>
        );
      case "not_connected":
      default:
        return (
          <span style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--text-dark)", fontSize: "0.7rem" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "var(--text-dark)" }} />
            Offline
          </span>
        );
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="logo-container">
          <div className="logo-icon">R</div>
          <span className="app-title">RepoNote</span>
        </div>
      </div>

      <button className="new-note-btn" onClick={onNewNote}>
        <FilePlus size={16} />
        New Document
      </button>

      {/* Local Files List */}
      <div className="notes-list-section" style={{ maxHeight: "40%", flex: "none" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingRight: 8 }}>
          <div className="section-label">Local Recents</div>
          <button 
            onClick={onOpenNote}
            title="Open local file"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--text-dark)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center"
            }}
          >
            <FolderOpen size={14} className="footer-btn" style={{ padding: 2 }} />
          </button>
        </div>

        {notes.length === 0 ? (
          <div style={{ padding: "8px 12px", fontSize: "0.75rem", color: "var(--text-dark)", textAlign: "center" }}>
            No recent local files.
          </div>
        ) : (
          notes.map((note) => (
            <div
              key={note.id}
              className={`note-item ${activeNoteId === note.id && !activeGithubPath ? "active" : ""}`}
              onClick={() => onNoteSelect(note.id)}
            >
              <div className="note-info">
                <div className="note-title" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <FileText size={14} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
                  {note.title}
                </div>
              </div>
              <button
                className="delete-note-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteNote(note.id);
                }}
                title="Remove from recents"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))
        )}
      </div>

      <div style={{ borderTop: "1px solid var(--border-color)", margin: "8px 0" }} />

      {/* GitHub Sync Section */}
      <div className="notes-list-section" style={{ flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingRight: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div className="section-label" style={{ paddingRight: 0 }}>GitHub Files</div>
          </div>
          {gitHubConfigured && (
            <div style={{ display: "flex", gap: 4 }}>
              <button
                onClick={onNewGitHubNote}
                title="Create new file on GitHub"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--text-muted)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <FilePlus size={12} className="footer-btn" style={{ padding: 2 }} />
              </button>
              <button
                onClick={onSyncNow}
                disabled={githubSyncStatus === "syncing"}
                title="Sync repository notes list"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--text-muted)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <RefreshCw size={12} className="footer-btn" style={{ padding: 2, animation: githubSyncStatus === "syncing" ? "spin 1s linear infinite" : "none" }} />
              </button>
            </div>
          )}
        </div>

        <div style={{ padding: "0 8px 6px 8px" }}>
          {renderStatusIndicator()}
        </div>

        {!gitHubConfigured ? (
          <div
            onClick={onOpenSettings}
            style={{
              padding: "16px 12px",
              margin: "4px 8px",
              fontSize: "0.75rem",
              color: "var(--text-dark)",
              textAlign: "center",
              border: "1px dashed var(--border-color)",
              borderRadius: "8px",
              cursor: "pointer",
              transition: "border-color 0.2s",
            }}
            onMouseEnter={(e) => e.currentTarget.style.borderColor = "var(--accent-cyan)"}
            onMouseLeave={(e) => e.currentTarget.style.borderColor = "var(--border-color)"}
          >
            <Cloud size={18} style={{ marginBottom: 6, color: "var(--text-dark)" }} />
            <div>Click to configure GitHub private sync</div>
          </div>
        ) : githubNotes.length === 0 && githubSyncStatus !== "syncing" ? (
          <div style={{ padding: "8px 12px", fontSize: "0.75rem", color: "var(--text-dark)", textAlign: "center" }}>
            No markdown files found in configured folder path.
          </div>
        ) : (
          githubNotes.map((file) => (
            <div
              key={file.path}
              className={`note-item ${activeGithubPath === file.path ? "active" : ""}`}
              onClick={() => onGitHubNoteSelect(file.path)}
            >
              <div className="note-info">
                <div className="note-title" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Cloud size={14} style={{ color: "var(--accent-cyan)", flexShrink: 0 }} />
                  {file.name}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="sidebar-footer">
        <div style={{ display: "flex", gap: 8 }}>
          <button className="footer-btn" onClick={onToggleTheme} title={isLightTheme ? "Switch to Dark Mode" : "Switch to Light Mode"}>
            {isLightTheme ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button className="footer-btn" onClick={onOpenSettings} title="Configure GitHub Sync Settings">
            <Settings size={16} />
          </button>
        </div>
        <span style={{ fontSize: "0.7rem", color: "var(--text-dark)" }}>v2.0.0</span>
      </div>
      
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
