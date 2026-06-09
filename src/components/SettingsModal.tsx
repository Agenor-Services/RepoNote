import React, { useState, useEffect } from "react";
import { X, Eye, EyeOff, CheckCircle2, AlertTriangle, Key } from "lucide-react";
import { GitHubConfig, testConnection } from "../utils/github";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: GitHubConfig;
  onSave: (newConfig: GitHubConfig) => void;
  keychainActive: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onSave,
  keychainActive,
}) => {
  const [token, setToken] = useState(config.token);
  const [owner, setOwner] = useState(config.owner);
  const [repo, setRepo] = useState(config.repo);
  const [branch, setBranch] = useState(config.branch || "main");
  const [folderPath, setFolderPath] = useState(config.folderPath || "/notes");

  const [showToken, setShowToken] = useState(false);
  const [testState, setTestState] = useState<"idle" | "testing" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  // Sync internal state when config prop changes
  useEffect(() => {
    setToken(config.token);
    setOwner(config.owner);
    setRepo(config.repo);
    setBranch(config.branch || "main");
    setFolderPath(config.folderPath || "/notes");
  }, [config, isOpen]);

  if (!isOpen) return null;

  const handleTest = async () => {
    if (!token || !owner || !repo) {
      setTestState("error");
      setErrorMessage("Please fill in Token, Owner, and Repository fields first.");
      return;
    }

    setTestState("testing");
    setErrorMessage("");

    try {
      const activeConfig: GitHubConfig = { token, owner, repo, branch, folderPath };
      const success = await testConnection(activeConfig);
      if (success) {
        setTestState("success");
      } else {
        setTestState("error");
        setErrorMessage("Failed to authenticate or find repository.");
      }
    } catch (err: any) {
      setTestState("error");
      setErrorMessage(err.message || "Connection failed. Please check details.");
    }
  };

  const handleSave = () => {
    onSave({ token, owner, repo, branch, folderPath });
    onClose();
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.6)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
    >
      <div
        style={{
          width: "500px",
          maxHeight: "90vh",
          backgroundColor: "var(--bg-sidebar)",
          border: "1px solid var(--border-color)",
          borderRadius: "12px",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.4), 0 10px 10px -5px rgba(0, 0, 0, 0.4)",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid var(--border-color)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Key size={18} style={{ color: "var(--accent-cyan)" }} />
            <h3 style={{ fontFamily: "var(--font-title)", fontWeight: 700, margin: 0, color: "white" }}>
              GitHub Sync Configuration
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "none",
              color: "var(--text-muted)",
              cursor: "pointer",
              display: "flex",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Keychain status banner */}
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "6px",
              backgroundColor: keychainActive ? "rgba(16, 185, 129, 0.05)" : "rgba(245, 158, 11, 0.05)",
              border: `1px solid ${keychainActive ? "rgba(16, 185, 129, 0.15)" : "rgba(245, 158, 11, 0.15)"}`,
              fontSize: "0.75rem",
              color: keychainActive ? "var(--success)" : "var(--warning)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            {keychainActive ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
            <span>
              {keychainActive
                ? "OS Keychain secure storage is active. Token is safely vaulted."
                : "OS Keychain unavailable. Storing settings in standard local storage configuration."}
            </span>
          </div>

          {/* Form fields */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>
              GitHub Personal Access Token (PAT)
            </label>
            <div style={{ position: "relative" }}>
              <input
                type={showToken ? "text" : "password"}
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="ghp_..."
                style={{
                  width: "100%",
                  padding: "10px 40px 10px 12px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "rgba(0, 0, 0, 0.15)",
                  color: "white",
                  outline: "none",
                  fontSize: "0.85rem",
                }}
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                style={{
                  position: "absolute",
                  right: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "transparent",
                  border: "none",
                  color: "var(--text-muted)",
                  cursor: "pointer",
                  display: "flex",
                }}
              >
                {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <span style={{ fontSize: "0.7rem", color: "var(--text-dark)" }}>
              Requires a PAT with `contents: read/write` permissions for the repository.
            </span>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>
                Repository Owner
              </label>
              <input
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="octocat"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "rgba(0, 0, 0, 0.15)",
                  color: "white",
                  outline: "none",
                  fontSize: "0.85rem",
                }}
              />
            </div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>
                Repository Name
              </label>
              <input
                type="text"
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                placeholder="my-notes"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "rgba(0, 0, 0, 0.15)",
                  color: "white",
                  outline: "none",
                  fontSize: "0.85rem",
                }}
              />
            </div>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>
                Branch Name
              </label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="main"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "rgba(0, 0, 0, 0.15)",
                  color: "white",
                  outline: "none",
                  fontSize: "0.85rem",
                }}
              />
            </div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>
                Notes Path in Repo
              </label>
              <input
                type="text"
                value={folderPath}
                onChange={(e) => setFolderPath(e.target.value)}
                placeholder="/notes"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  backgroundColor: "rgba(0, 0, 0, 0.15)",
                  color: "white",
                  outline: "none",
                  fontSize: "0.85rem",
                }}
              />
            </div>
          </div>

          {/* Connection Test Result */}
          {testState !== "idle" && (
            <div
              style={{
                padding: "12px",
                borderRadius: "6px",
                backgroundColor:
                  testState === "testing"
                    ? "rgba(255, 255, 255, 0.02)"
                    : testState === "success"
                    ? "rgba(16, 185, 129, 0.05)"
                    : "rgba(239, 68, 68, 0.05)",
                border: `1px solid ${
                  testState === "testing"
                    ? "var(--border-color)"
                    : testState === "success"
                    ? "rgba(16, 185, 129, 0.15)"
                    : "rgba(239, 68, 68, 0.15)"
                }`,
                fontSize: "0.8rem",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              {testState === "testing" && (
                <span
                  style={{
                    display: "inline-block",
                    width: "14px",
                    height: "14px",
                    border: "2px solid var(--text-dark)",
                    borderTopColor: "var(--accent-cyan)",
                    borderRadius: "50%",
                    animation: "spin 1s linear infinite",
                  }}
                />
              )}
              {testState === "success" && (
                <CheckCircle2 size={16} style={{ color: "var(--success)" }} />
              )}
              {testState === "error" && (
                <AlertTriangle size={16} style={{ color: "var(--danger)" }} />
              )}
              <span
                style={{
                  color:
                    testState === "success"
                      ? "var(--success)"
                      : testState === "error"
                      ? "var(--danger)"
                      : "var(--text-main)",
                }}
              >
                {testState === "testing" && "Testing repository access..."}
                {testState === "success" && "Connection established! Private repository is accessible."}
                {testState === "error" && (errorMessage || "Connection failed. Please check your credentials.")}
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "16px 20px",
            borderTop: "1px solid var(--border-color)",
            display: "flex",
            justifyContent: "flex-end",
            gap: 10,
          }}
        >
          <button
            onClick={handleTest}
            disabled={testState === "testing"}
            style={{
              padding: "8px 14px",
              border: "1px solid var(--border-color)",
              borderRadius: "6px",
              backgroundColor: "rgba(255, 255, 255, 0.03)",
              color: "var(--text-main)",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Test Connection
          </button>
          <button
            onClick={handleSave}
            style={{
              padding: "8px 16px",
              border: "none",
              borderRadius: "6px",
              background: "var(--accent-gradient)",
              color: "white",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Save Settings
          </button>
        </div>
      </div>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
