import React from "react";
import { 
  Bold, Italic, Heading1, Heading2, Heading3, Code, Quote, List, ListOrdered, Link, Image, Table, 
  Eye, Columns, LayoutGrid, Sidebar as SidebarIcon, Save, FolderOpen
} from "lucide-react";

interface ToolbarProps {
  viewMode: "editor" | "split" | "preview";
  sidebarCollapsed: boolean;
  onInsertMarkdown: (prefix: string, suffix: string) => void;
  onChangeViewMode: (mode: "editor" | "split" | "preview") => void;
  onToggleSidebar: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onOpen: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  viewMode,
  sidebarCollapsed,
  onInsertMarkdown,
  onChangeViewMode,
  onToggleSidebar,
  onSave,
  onSaveAs,
  onOpen
}) => {
  return (
    <div className="toolbar">
      <div className="toolbar-group">
        <button 
          className="toolbar-btn" 
          onClick={onToggleSidebar} 
          title={sidebarCollapsed ? "Show Sidebar" : "Hide Sidebar"}
          style={{ color: !sidebarCollapsed ? "var(--accent-primary)" : "var(--text-muted)" }}
        >
          <SidebarIcon size={16} />
        </button>
        <button className="toolbar-btn" onClick={onOpen} title="Open File (Cmd+O)">
          <FolderOpen size={16} />
        </button>
        <button className="toolbar-btn" onClick={onSave} title="Save File (Cmd+S)">
          <Save size={16} />
        </button>
        <button 
          className="toolbar-btn" 
          onClick={onSaveAs} 
          title="Save File As (Cmd+Shift+S)"
          style={{ fontSize: "0.75rem", fontWeight: "bold", padding: "0 6px" }}
        >
          As
        </button>
      </div>

      <div className="toolbar-divider" />

      {viewMode !== "preview" && (
        <>
          <div className="toolbar-group">
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("**", "**")} title="Bold">
              <Bold size={16} />
            </button>
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("*", "*")} title="Italic">
              <Italic size={16} />
            </button>
          </div>

          <div className="toolbar-divider" />

          <div className="toolbar-group">
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("# ", "")} title="Heading 1">
              <Heading1 size={16} />
            </button>
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("## ", "")} title="Heading 2">
              <Heading2 size={16} />
            </button>
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("### ", "")} title="Heading 3">
              <Heading3 size={16} />
            </button>
          </div>

          <div className="toolbar-divider" />

          <div className="toolbar-group">
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("`", "`")} title="Inline Code">
              <Code size={16} />
            </button>
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("\n```javascript\n", "\n```\n")} title="Code Block">
              <Code size={16} style={{ border: "1px dashed var(--text-dark)", borderRadius: 2 }} />
            </button>
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("> ", "")} title="Quote">
              <Quote size={16} />
            </button>
          </div>

          <div className="toolbar-divider" />

          <div className="toolbar-group">
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("- ", "")} title="Bulleted List">
              <List size={16} />
            </button>
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("1. ", "")} title="Numbered List">
              <ListOrdered size={16} />
            </button>
          </div>

          <div className="toolbar-divider" />

          <div className="toolbar-group">
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("[", "](https://)")} title="Link">
              <Link size={16} />
            </button>
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("![Image](", ")")} title="Image">
              <Image size={16} />
            </button>
            <button className="toolbar-btn" onClick={() => onInsertMarkdown("\n| Header 1 | Header 2 |\n| -------- | -------- |\n| Item 1   | Item 2   |\n", "")} title="Table">
              <Table size={16} />
            </button>
          </div>

          <div className="toolbar-divider" style={{ flexGrow: 1 }} />
        </>
      )}

      {viewMode === "preview" && <div style={{ flexGrow: 1 }} />}

      <div className="toolbar-group">
        <div className="view-toggle-container">
          <button 
            className={`view-toggle-item ${viewMode === "editor" ? "active" : ""}`}
            onClick={() => onChangeViewMode("editor")}
            title="Editor Only"
          >
            <LayoutGrid size={14} />
            Editor
          </button>
          <button 
            className={`view-toggle-item ${viewMode === "split" ? "active" : ""}`}
            onClick={() => onChangeViewMode("split")}
            title="Split View"
          >
            <Columns size={14} />
            Split
          </button>
          <button 
            className={`view-toggle-item ${viewMode === "preview" ? "active" : ""}`}
            onClick={() => onChangeViewMode("preview")}
            title="Preview Only"
          >
            <Eye size={14} />
            Preview
          </button>
        </div>
      </div>
    </div>
  );
};
