import { JsonViewer } from "@textea/json-viewer";

export function JsonTreeView({ data }: { data: string }) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    return (
      <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
        Invalid JSON
      </div>
    );
  }
  return (
    <div className="text-xs -mx-1">
      <JsonViewer value={parsed} theme="light" defaultInspectDepth={3} />
    </div>
  );
}
