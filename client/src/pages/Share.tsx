import { useParams } from "react-router-dom";
import { useSharedFile } from "../hooks/useFiles";
import Editor from "@monaco-editor/react";
import { JsonTreeView } from "../components/JsonTreeView";

export function Share() {
  const { token } = useParams<{ token: string }>();
  const { data, isLoading, error } = useSharedFile(token);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center animate-pulse-soft">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="4 17 10 11 4 5" />
              <line x1="12" y1="19" x2="20" y2="19" />
            </svg>
          </div>
          <span className="text-sm text-surface-400">Loading shared file...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-50">
        <div className="text-center animate-fade-in">
          <div className="w-20 h-20 bg-surface-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--color-surface-400)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
              <polyline points="13 2 13 9 20 9" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-surface-900 mb-2">File not available</h1>
          <p className="text-sm text-surface-500 max-w-xs">
            This shared file does not exist or the sharing link has been revoked.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="bg-white border-b border-surface-200 px-6 h-14 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="4 17 10 11 4 5" />
              <line x1="12" y1="19" x2="20" y2="19" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-semibold text-surface-900">{data.name}</h1>
            <span className="text-xs text-surface-400">Shared file &middot; Read only</span>
          </div>
        </div>
        <span className="text-xs text-surface-400 bg-surface-50 border border-surface-200 px-2.5 py-1 rounded-full">
          <span className="inline-block w-1.5 h-1.5 bg-surface-400 rounded-full mr-1.5 align-middle" />
          Read only
        </span>
      </header>
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-hidden">
          <Editor
            height="100%"
            defaultLanguage="json"
            value={data.content}
            options={{
              readOnly: true,
              minimap: { enabled: false },
              fontSize: 14,
              fontFamily: "var(--font-mono)",
              automaticLayout: true,
              padding: { top: 16 },
              lineNumbersMinChars: 3,
              scrollBeyondLastLine: false,
            }}
          />
        </div>
        <div className="w-80 border-l border-surface-200 bg-surface-50 flex flex-col">
          <div className="px-4 py-3 border-b border-surface-200 bg-white">
            <h3 className="text-xs font-semibold text-surface-500 uppercase tracking-wider">Tree View</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <JsonTreeView data={data.content} />
          </div>
        </div>
      </div>
    </div>
  );
}
