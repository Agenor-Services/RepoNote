import { useRef, useImperativeHandle, forwardRef } from "react";
import CodeMirror, { ReactCodeMirrorRef } from "@uiw/react-codemirror";
import { markdown } from "@codemirror/lang-markdown";
import { EditorSelection } from "@codemirror/state";

interface EditorProps {
  value: string;
  onChange: (value: string) => void;
}

export interface EditorRef {
  insertMarkdown: (prefix: string, suffix: string) => void;
}

export const Editor = forwardRef<EditorRef, EditorProps>(({ value, onChange }, ref) => {
  const editorRef = useRef<ReactCodeMirrorRef>(null);

  useImperativeHandle(ref, () => ({
    insertMarkdown: (prefix: string, suffix: string) => {
      const view = editorRef.current?.view;
      if (!view) return;

      const state = view.state;

      const transaction = view.state.changeByRange((range) => {
        const selectedText = state.sliceDoc(range.from, range.to);
        const replacement = `${prefix}${selectedText}${suffix}`;
        return {
          changes: { from: range.from, to: range.to, insert: replacement },
          range: EditorSelection.cursor(range.from + prefix.length + selectedText.length + suffix.length),
        };
      });

      view.dispatch(transaction);
      view.focus();
    },
  }));

  return (
    <div style={{ height: "100%", width: "100%" }}>
      <CodeMirror
        ref={editorRef}
        value={value}
        height="100%"
        theme="dark"
        extensions={[markdown()]}
        onChange={(val) => onChange(val)}
        basicSetup={{
          lineNumbers: true,
          highlightActiveLineGutter: true,
          highlightSpecialChars: true,
          history: true,
          drawSelection: true,
          dropCursor: true,
          allowMultipleSelections: true,
          indentOnInput: true,
          syntaxHighlighting: true,
          bracketMatching: true,
          closeBrackets: true,
          autocompletion: true,
          rectangularSelection: true,
          crosshairCursor: true,
          highlightActiveLine: true,
          highlightSelectionMatches: true,
          closeBracketsKeymap: true,
          defaultKeymap: true,
          searchKeymap: true,
          historyKeymap: true,
          foldKeymap: true,
          completionKeymap: true,
          lintKeymap: true,
        }}
      />
    </div>
  );
});

Editor.displayName = "Editor";
