import React from "react";
import { FileText, Eye, CheckCircle, AlertCircle } from "lucide-react";

interface StatusBarProps {
  value: string;
  filePath: string | null;
  isModified: boolean;
  viewMode: string;
}

export const StatusBar: React.FC<StatusBarProps> = ({ value, filePath, isModified, viewMode }) => {
  const getStats = () => {
    const chars = value.length;
    const words = value.trim() === "" ? 0 : value.trim().split(/\s+/).length;
    const lines = value.split("\n").length;
    const readingTime = Math.max(1, Math.ceil(words / 200));
    return { chars, words, lines, readingTime };
  };

  const { chars, words, lines, readingTime } = getStats();
  const fileName = filePath ? filePath.split("/").pop() : "Untitled.md";

  return (
    <div className="status-bar">
      <div className="status-left">
        <div className="status-item" title="Current Active Document">
          <FileText size={12} />
          <span>{fileName}</span>
        </div>
        <div className="status-divider" style={{ width: 1, height: 12, backgroundColor: "var(--border-color)" }} />
        <div className="status-item">
          {isModified ? (
            <span style={{ color: "var(--warning)", display: "flex", alignItems: "center", gap: 4 }}>
              <AlertCircle size={12} />
              Unsaved Changes
            </span>
          ) : (
            <span style={{ color: "var(--success)", display: "flex", alignItems: "center", gap: 4 }}>
              <CheckCircle size={12} />
              Saved
            </span>
          )}
        </div>
      </div>
      <div className="status-right">
        <div className="status-item">
          <span>{lines} lines</span>
        </div>
        <div className="status-item">
          <span>{words} words</span>
        </div>
        <div className="status-item">
          <span>{chars} chars</span>
        </div>
        <div className="status-item" title="Estimated Reading Time">
          <span>{readingTime} min read</span>
        </div>
        <div className="status-divider" style={{ width: 1, height: 12, backgroundColor: "var(--border-color)" }} />
        <div className="status-item" title="Current View Layout">
          <Eye size={12} />
          <span style={{ textTransform: "capitalize" }}>{viewMode}</span>
        </div>
      </div>
    </div>
  );
};
