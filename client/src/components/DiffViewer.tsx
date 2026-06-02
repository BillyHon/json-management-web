import { DiffEditor } from "@monaco-editor/react";

export function DiffViewer({
  original,
  modified,
  onClose,
}: {
  original: string;
  modified: string;
  onClose: () => void;
}) {
  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-amber-800">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span className="font-medium">Comparing versions</span>
        </div>
        <button
          onClick={onClose}
          className="text-sm text-surface-500 hover:text-surface-700 px-2 py-1 rounded hover:bg-amber-100 transition-colors cursor-pointer"
        >
          Close diff
        </button>
      </div>
      <DiffEditor
        height="100%"
        originalLanguage="json"
        modifiedLanguage="json"
        original={original}
        modified={modified}
        options={{
          readOnly: true,
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: "var(--font-mono)",
          automaticLayout: true,
          scrollBeyondLastLine: false,
        }}
      />
    </div>
  );
}
