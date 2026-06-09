import { useState, useEffect, useRef } from "react";
import { Sidebar, Note } from "./components/Sidebar";
import { Toolbar } from "./components/Toolbar";
import { Editor, EditorRef } from "./components/Editor";
import { Preview } from "./components/Preview";
import { StatusBar } from "./components/StatusBar";
import { SettingsModal } from "./components/SettingsModal";
import { open, save } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile, exists } from "@tauri-apps/plugin-fs";
import { Save, ToggleLeft, ToggleRight } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import {
  GitHubConfig,
  GitHubFile,
  fetchNotes,
  fetchFileContent,
  saveFileContent,
  getLatestFileSha,
} from "./utils/github";

interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

function App() {
  // Document State
  const [editorValue, setEditorValue] = useState<string>(
    "# Welcome to RepoNote\n\nRepoNote is a premium desktop Markdown Editor with a real-time live preview.\n\n## Key Features\n\n- **Live Rendering**: Write in standard Markdown and see updates instantly.\n- **Syntax Highlighting**: Beautiful CodeMirror 6 text editor built in.\n- **Native Desktop Integrations**: Open and save files anywhere on your filesystem using native OS file dialogs.\n- **Statistics**: View line, word, and character counts as you type.\n\n### Formatting Table Example\n\n| Feature | Status | Rating |\n|---|---|---|\n| Split View | Available | ⭐⭐⭐⭐⭐ |\n| Dark Theme | Native | ⭐⭐⭐⭐⭐ |\n| Keyboard Shortcuts | Active | ⭐⭐⭐⭐⭐ |\n\n### Code Snippet Example\n\n```javascript\n// Double a value\nconst double = (x) => x * 2;\nconsole.log(double(4)); // 8\n```\n\n> \"The clean style encourages writing structure and focus.\"\n"
  );
  const [filePath, setFilePath] = useState<string | null>(null);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [isModified, setIsModified] = useState<boolean>(false);
  const [notes, setNotes] = useState<Note[]>([]);

  // GitHub Sync State
  const [gitHubConfig, setGitHubConfig] = useState<GitHubConfig>({
    token: "",
    owner: "",
    repo: "",
    branch: "main",
    folderPath: "/notes",
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [keychainActive, setKeychainActive] = useState<boolean>(false);
  const [githubNotes, setGithubNotes] = useState<GitHubFile[]>([]);
  const [activeGithubPath, setActiveGithubPath] = useState<string | null>(null);
  const [activeGithubSha, setActiveGithubSha] = useState<string | null>(null);
  const [githubSyncStatus, setGithubSyncStatus] = useState<
    "connected" | "not_connected" | "syncing" | "synced" | "conflict" | "error"
  >("not_connected");

  // Layout & UI State
  const [viewMode, setViewMode] = useState<"editor" | "split" | "preview">("split");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [isLightTheme, setIsLightTheme] = useState<boolean>(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState<boolean>(true);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const editorRef = useRef<EditorRef>(null);
  const isOperationInProgress = useRef<boolean>(false);

  // Load recent notes from local storage on mount
  useEffect(() => {
    const savedNotes = localStorage.getItem("reponote_recent_notes");
    if (savedNotes) {
      try {
        setNotes(JSON.parse(savedNotes));
      } catch (err) {
        console.error("Failed to parse recent notes", err);
      }
    }
  }, []);

  // Sync theme
  useEffect(() => {
    if (isLightTheme) {
      document.documentElement.classList.add("light");
    } else {
      document.documentElement.classList.remove("light");
    }
  }, [isLightTheme]);

  // Toast Notification handler
  const showToast = (message: string, type: "success" | "error" | "info" = "info") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  // Keyboard Shortcuts (Cmd+S, Cmd+O, Cmd+N)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;

      if (isCmdOrCtrl && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (e.shiftKey) {
          handleSaveAs();
        } else {
          handleSave();
        }
      } else if (isCmdOrCtrl && e.key.toLowerCase() === "o") {
        e.preventDefault();
        handleOpen();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === "n") {
        e.preventDefault();
        handleNewNote();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editorValue, filePath, activeGithubPath, activeGithubSha, gitHubConfig]);

  // Debounced Auto-Save (only for local files)
  useEffect(() => {
    if (!autoSaveEnabled || !filePath || !isModified || activeGithubPath) return;

    const timer = setTimeout(async () => {
      try {
        await writeTextFile(filePath, editorValue);
        setIsModified(false);
        showToast("Auto-saved changes", "success");
      } catch (err) {
        console.error("Auto-save error:", err);
        showToast("Failed to auto-save file", "error");
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [editorValue, filePath, isModified, autoSaveEnabled, activeGithubPath]);

  // Track modification changes
  const handleEditorChange = (value: string) => {
    setEditorValue(value);
    setIsModified(true);
  };

  const updateRecentList = (path: string) => {
    const name = path.split("/").pop() || "Untitled.md";
    setNotes((prev) => {
      const filtered = prev.filter((n) => n.path !== path);
      const updated = [
        {
          id: path,
          title: name,
          path: path,
          lastModified: Date.now(),
        },
        ...filtered,
      ].slice(0, 15);
      localStorage.setItem("reponote_recent_notes", JSON.stringify(updated));
      return updated;
    });
  };

  // Load Keychain and Local Settings on mount
  useEffect(() => {
    const initGitHubConfig = async () => {
      // 1. Load configuration metadata from localStorage
      const savedConfigStr = localStorage.getItem("reponote_github_config");
      let loadedConfig: GitHubConfig = {
        token: "",
        owner: "",
        repo: "",
        branch: "main",
        folderPath: "/notes",
      };

      if (savedConfigStr) {
        try {
          const parsed = JSON.parse(savedConfigStr);
          loadedConfig = { ...loadedConfig, ...parsed };
        } catch (err) {
          console.error("Failed to parse GitHub config metadata", err);
        }
      }

      // 2. Try loading Token from native OS Keychain via Tauri Command
      try {
        const token = await invoke<string | null>("get_github_token");
        if (token) {
          loadedConfig.token = token;
          setKeychainActive(true);
        } else {
          // Fallback: Read token from localStorage if Keychain is empty
          const fallbackToken = localStorage.getItem("reponote_github_token");
          if (fallbackToken) {
            loadedConfig.token = fallbackToken;
          }
          setKeychainActive(false);
        }
      } catch (err) {
        console.warn("OS Keychain read error. Falling back to local storage.", err);
        // Fallback: Read token from localStorage
        const fallbackToken = localStorage.getItem("reponote_github_token");
        if (fallbackToken) {
          loadedConfig.token = fallbackToken;
        }
        setKeychainActive(false);
      }

      setGitHubConfig(loadedConfig);

      // 3. Auto sync files if repository is fully configured
      if (loadedConfig.token && loadedConfig.owner && loadedConfig.repo) {
        syncGitHubFilesList(loadedConfig);
      } else {
        setGithubSyncStatus("not_connected");
      }
    };

    initGitHubConfig();
  }, []);

  // Sync / Refresh GitHub files list
  const syncGitHubFilesList = async (config = gitHubConfig) => {
    if (!config.token || !config.owner || !config.repo) {
      setGithubSyncStatus("not_connected");
      return;
    }

    if (isOperationInProgress.current) return;
    isOperationInProgress.current = true;

    setGithubSyncStatus("syncing");
    try {
      const files = await fetchNotes(config);
      setGithubNotes(files);
      setGithubSyncStatus("connected");
    } catch (err: any) {
      console.error("Failed to fetch GitHub files:", err);
      setGithubSyncStatus("error");
      showToast(err.message || "Failed to fetch cloud file list", "error");
    } finally {
      isOperationInProgress.current = false;
    }
  };

  // Save Settings from Modal
  const handleSaveConfig = async (newConfig: GitHubConfig) => {
    setGitHubConfig(newConfig);

    // Save non-sensitive metadata in local storage
    const metadataConfig = {
      owner: newConfig.owner,
      repo: newConfig.repo,
      branch: newConfig.branch,
      folderPath: newConfig.folderPath,
    };
    localStorage.setItem("reponote_github_config", JSON.stringify(metadataConfig));

    // Try saving Personal Access Token securely in Keychain
    try {
      await invoke("save_github_token", { token: newConfig.token });
      setKeychainActive(true);
      // Clean up fallback local storage token if present
      localStorage.removeItem("reponote_github_token");
    } catch (err) {
      console.warn("Failed to store token securely in OS Keychain. Saving locally.", err);
      localStorage.setItem("reponote_github_token", newConfig.token);
      setKeychainActive(false);
    }

    showToast("Settings saved successfully", "success");
    syncGitHubFilesList(newConfig);
  };

  // Create New Local Note
  const handleNewNote = () => {
    if (isModified) {
      const confirmNew = window.confirm("You have unsaved changes. Discard and create new document?");
      if (!confirmNew) return;
    }
    setEditorValue("# Untitled\n\nStart writing in Markdown...");
    setFilePath(null);
    setActiveNoteId(null);
    setActiveGithubPath(null);
    setActiveGithubSha(null);
    setIsModified(false);
    showToast("Created new document", "info");
  };

  // Run async file action with lock check to serialize saves/syncs
  const runExclusive = async (action: () => Promise<void>) => {
    if (isOperationInProgress.current) {
      showToast("Another file operation is already in progress.", "info");
      return;
    }
    isOperationInProgress.current = true;
    try {
      await action();
    } finally {
      isOperationInProgress.current = false;
    }
  };

  // Create New Cloud File on GitHub
  const handleNewGitHubNote = async () => {
    if (isOperationInProgress.current) {
      showToast("Another file operation is in progress.", "info");
      return;
    }
    isOperationInProgress.current = true;
    try {
      if (!gitHubConfig.token || !gitHubConfig.owner || !gitHubConfig.repo) {
        showToast("Please configure GitHub settings first", "error");
        setIsSettingsOpen(true);
        return;
      }

      if (isModified) {
        const confirmNew = window.confirm("You have unsaved changes. Discard and create a new cloud document?");
        if (!confirmNew) return;
      }

      const fileNameInput = window.prompt("Enter new file name (e.g. todo.md):");
      if (!fileNameInput) return;

      let fileName = fileNameInput.trim();
      if (!fileName.endsWith(".md") && !fileName.endsWith(".markdown")) {
        fileName += ".md";
      }

      let cleanFolder = gitHubConfig.folderPath.trim().replace(/^\/+|\/+$/g, "");
      const relativePath = cleanFolder ? `${cleanFolder}/${fileName}` : fileName;

      setEditorValue(`# ${fileName.replace(/\.md$/, "")}\n\nStart writing...`);
      setFilePath(relativePath);
      setActiveGithubPath(relativePath);
      setActiveGithubSha(null);
      setActiveNoteId(null);
      setIsModified(true); // Mark modified so they can save it
      showToast(`Draft created: saving will push to ${relativePath}`, "info");
    } finally {
      isOperationInProgress.current = false;
    }
  };

  // Open Local File
  const handleOpen = async () => {
    if (isOperationInProgress.current) {
      showToast("Another file operation is in progress.", "info");
      return;
    }
    isOperationInProgress.current = true;
    try {
      const selected = await open({
        multiple: false,
        filters: [{ name: "Markdown", extensions: ["md", "markdown", "txt"] }],
      });

      if (selected && typeof selected === "string") {
        const content = await readTextFile(selected);
        setEditorValue(content);
        setFilePath(selected);
        setIsModified(false);
        setActiveGithubPath(null);
        setActiveGithubSha(null);

        // Add/move to recents
        updateRecentList(selected);
        setActiveNoteId(selected);
        showToast("Opened document successfully", "success");
      }
    } catch (err) {
      console.error("Open file error:", err);
      showToast("Error opening file", "error");
    } finally {
      isOperationInProgress.current = false;
    }
  };

  // Select Local Note from Recents
  const handleSelectNote = async (id: string) => {
    if (isOperationInProgress.current) {
      showToast("Another file operation is in progress.", "info");
      return;
    }
    isOperationInProgress.current = true;
    try {
      const note = notes.find((n) => n.id === id);
      if (!note) return;

      if (isModified) {
        const confirmSwitch = window.confirm("You have unsaved changes. Discard and open this note?");
        if (!confirmSwitch) return;
      }

      const fileExists = await exists(note.path);
      if (!fileExists) {
        showToast("File no longer exists on disk", "error");
        setNotes((prev) => {
          const updated = prev.filter((n) => n.id !== id);
          localStorage.setItem("reponote_recent_notes", JSON.stringify(updated));
          return updated;
        });
        return;
      }

      const content = await readTextFile(note.path);
      setEditorValue(content);
      setFilePath(note.path);
      setActiveNoteId(note.id);
      setActiveGithubPath(null);
      setActiveGithubSha(null);
      setIsModified(false);
      showToast(`Opened ${note.title}`, "success");
    } catch (err) {
      console.error("Select note error:", err);
      showToast("Error opening file", "error");
    } finally {
      isOperationInProgress.current = false;
    }
  };

  // Open / Select GitHub file
  const handleGitHubNoteSelect = async (path: string) => {
    if (isOperationInProgress.current) {
      showToast("Another file operation is in progress.", "info");
      return;
    }
    isOperationInProgress.current = true;
    setGithubSyncStatus("syncing");
    try {
      if (isModified) {
        const confirmSwitch = window.confirm("You have unsaved changes. Discard and open this cloud note?");
        if (!confirmSwitch) return;
      }

      const { content, sha } = await fetchFileContent(gitHubConfig, path);
      setEditorValue(content);
      setFilePath(path);
      setActiveGithubPath(path);
      setActiveGithubSha(sha);
      setActiveNoteId(null);
      setIsModified(false);
      setGithubSyncStatus("connected");
      showToast(`Loaded ${path.split("/").pop()} from GitHub`, "success");
    } catch (err: any) {
      console.error("Failed to load GitHub file:", err);
      setGithubSyncStatus("error");
      showToast(err.message || "Failed to open file from GitHub", "error");
    } finally {
      isOperationInProgress.current = false;
    }
  };

  // Remove Note from Recents List
  const handleDeleteNote = (id: string) => {
    setNotes((prev) => {
      const updated = prev.filter((n) => n.id !== id);
      localStorage.setItem("reponote_recent_notes", JSON.stringify(updated));
      return updated;
    });
    if (activeNoteId === id) {
      setFilePath(null);
      setActiveNoteId(null);
    }
    showToast("Removed from recents list", "info");
  };

  // Internal Save File implementation (without lock wrapping to prevent nested lock deadlocks)
  const saveDocument = async () => {
    // 1. If it's a GitHub-backed file
    if (activeGithubPath) {
      setGithubSyncStatus("syncing");
      try {
        // Fetch the latest SHA on remote repo for conflict checking
        const latestRemoteSha = await getLatestFileSha(gitHubConfig, activeGithubPath);

        // If the file exists on remote, and remote SHA is different from the one we loaded: CONFLICT!
        if (latestRemoteSha && latestRemoteSha !== activeGithubSha) {
          setGithubSyncStatus("conflict");
          const overwrite = window.confirm(
            `CONFLICT DETECTED!\n\nThe file "${activeGithubPath.split("/").pop()}" has been updated on GitHub by someone else since you loaded it.\n\nClick OK to FORCE OVERWRITE remote changes, or Cancel to keep your local edits unsaved.`
          );

          if (!overwrite) {
            showToast("Save cancelled. Conflict remains unresolved.", "info");
            return;
          }
        }

        // Save back to GitHub (if forcing, we supply latest remote SHA so GitHub allows overwriting)
        const shaToUse = latestRemoteSha || undefined;
        const newSha = await saveFileContent(gitHubConfig, activeGithubPath, editorValue, shaToUse);
        
        setActiveGithubSha(newSha);
        setIsModified(false);
        setGithubSyncStatus("synced");
        showToast("Committed changes to GitHub", "success");

        // Refresh folder listing in case new files were created
        syncGitHubFilesList();
      } catch (err: any) {
        console.error("Failed to save to GitHub:", err);
        setGithubSyncStatus("error");
        showToast(`Commit failed: ${err.message || "Unknown error"}`, "error");
      }
      return;
    }

    // 2. Standard Local File Saving
    if (!filePath) {
      await saveDocumentAs();
      return;
    }

    try {
      await writeTextFile(filePath, editorValue);
      setIsModified(false);
      updateRecentList(filePath);
      showToast("Saved document", "success");
    } catch (err) {
      console.error("Save file error:", err);
      showToast("Failed to save file", "error");
    }
  };

  // Internal Save As implementation
  const saveDocumentAs = async () => {
    try {
      const path = await save({
        filters: [{ name: "Markdown", extensions: ["md"] }],
        defaultPath: filePath || "Untitled.md",
      });

      if (path) {
        await writeTextFile(path, editorValue);
        setFilePath(path);
        setIsModified(false);
        setActiveGithubPath(null);
        setActiveGithubSha(null);
        updateRecentList(path);
        setActiveNoteId(path);
        showToast("Saved document successfully", "success");
      }
    } catch (err) {
      console.error("Save As error:", err);
      showToast("Failed to save file", "error");
    }
  };

  // UI trigger handlers wrapped with runExclusive lock check
  const handleSave = () => runExclusive(saveDocument);
  const handleSaveAs = () => runExclusive(saveDocumentAs);

  // Insert markdown helpers from Toolbar
  const handleInsertMarkdown = (prefix: string, suffix: string) => {
    editorRef.current?.insertMarkdown(prefix, suffix);
  };

  const isGitHubConfigured = !!(gitHubConfig.owner && gitHubConfig.repo && gitHubConfig.token);

  return (
    <div className="app-container">
      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            {toast.message}
          </div>
        ))}
      </div>

      <Sidebar
        notes={notes}
        activeNoteId={activeNoteId}
        collapsed={sidebarCollapsed}
        isLightTheme={isLightTheme}
        onNoteSelect={handleSelectNote}
        onNewNote={handleNewNote}
        onOpenNote={handleOpen}
        onDeleteNote={handleDeleteNote}
        onToggleTheme={() => setIsLightTheme(!isLightTheme)}
        // GitHub integration
        githubNotes={githubNotes}
        activeGithubPath={activeGithubPath}
        githubSyncStatus={githubSyncStatus}
        onGitHubNoteSelect={handleGitHubNoteSelect}
        onSyncNow={() => syncGitHubFilesList()}
        onNewGitHubNote={handleNewGitHubNote}
        onOpenSettings={() => setIsSettingsOpen(true)}
        gitHubConfigured={isGitHubConfigured}
      />

      <div className="main-workspace">
        <header className="workspace-header">
          <div className="header-left">
            <button
              className="menu-toggle-btn"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              <span>☰</span>
            </button>
            <span className="current-doc-title">
              {filePath ? filePath.split("/").pop() : "Untitled.md"}
            </span>
            {isModified ? (
              <span className="save-badge unsaved">Modified</span>
            ) : (
              <span className="save-badge saved">Saved</span>
            )}
          </div>

          <div className="header-right">
            {/* Auto-Save Toggler (Only active for local files) */}
            {!activeGithubPath && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: "0.75rem",
                  color: "var(--text-muted)",
                  marginRight: 10,
                  cursor: "pointer",
                }}
                onClick={() => setAutoSaveEnabled(!autoSaveEnabled)}
                title="Toggle automatic saving for local files"
              >
                {autoSaveEnabled ? (
                  <ToggleRight size={18} style={{ color: "var(--success)" }} />
                ) : (
                  <ToggleLeft size={18} style={{ color: "var(--text-dark)" }} />
                )}
                <span>Auto-Save</span>
              </div>
            )}

            {activeGithubPath && (
              <span style={{ fontSize: "0.75rem", color: "var(--text-dark)", marginRight: 12 }}>
                Cloud Mode
              </span>
            )}

            <button className="action-btn" onClick={handleSave} title="Save File (Cmd+S)">
              <Save size={14} />
              Save
            </button>
          </div>
        </header>

        <Toolbar
          viewMode={viewMode}
          sidebarCollapsed={sidebarCollapsed}
          onInsertMarkdown={handleInsertMarkdown}
          onChangeViewMode={setViewMode}
          onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
          onSave={handleSave}
          onSaveAs={handleSaveAs}
          onOpen={handleOpen}
        />

        <main className="workspace-panes">
          {viewMode !== "preview" && (
            <div className="workspace-pane editor-pane">
              <Editor ref={editorRef} value={editorValue} onChange={handleEditorChange} />
            </div>
          )}

          {viewMode === "split" && <div className="pane-divider" />}

          {viewMode !== "editor" && (
            <div className="workspace-pane preview-pane">
              <Preview value={editorValue} />
            </div>
          )}
        </main>

        <StatusBar
          value={editorValue}
          filePath={filePath}
          isModified={isModified}
          viewMode={viewMode}
        />
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        config={gitHubConfig}
        onSave={handleSaveConfig}
        keychainActive={keychainActive}
      />
    </div>
  );
}

export default App;
