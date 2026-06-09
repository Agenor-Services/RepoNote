import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface PreviewProps {
  value: string;
}

export const Preview: React.FC<PreviewProps> = ({ value }) => {
  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || "");
            const isBlock = !!match;

            if (isBlock) {
              return (
                <div style={{ position: "relative", marginBottom: "1.2rem" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      backgroundColor: "rgba(255, 255, 255, 0.03)",
                      border: "1px solid var(--border-color)",
                      borderBottom: "none",
                      borderTopLeftRadius: "6px",
                      borderTopRightRadius: "6px",
                      padding: "4px 12px",
                      fontSize: "0.75rem",
                      color: "var(--text-dark)",
                      fontFamily: "var(--font-title)",
                      fontWeight: 600,
                      textTransform: "uppercase",
                    }}
                  >
                    <span>{match[1]}</span>
                  </div>
                  <pre
                    className={className}
                    style={{
                      marginTop: 0,
                      borderTopLeftRadius: 0,
                      borderTopRightRadius: 0,
                      backgroundColor: "#08090d",
                      border: "1px solid var(--border-color)",
                    }}
                  >
                    <code
                      style={{
                        padding: 0,
                        backgroundColor: "transparent",
                        color: "#cbd5e1",
                      }}
                      {...props}
                    >
                      {children}
                    </code>
                  </pre>
                </div>
              );
            }

            return (
              <code className={className} {...props}>
                {children}
              </code>
            );
          },
        }}
      >
        {value}
      </ReactMarkdown>
    </div>
  );
};
