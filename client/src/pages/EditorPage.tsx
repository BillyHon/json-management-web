import { useState, useCallback, useRef, useEffect } from "react";
import { useParams, useNavigate, Navigate } from "react-router-dom";
import { parseServerDate } from "../lib/date";
import Editor, { type OnMount } from "@monaco-editor/react";
import {
  useFile,
  useUpdateFile,
  useShareFile,
  useRevokeShare,
  useVersions,
  useVersion,
} from "../hooks/useFiles";
import { useMe } from "../hooks/useAuth";
import { JsonTreeView } from "../components/JsonTreeView";
import { DiffViewer } from "../components/DiffViewer";
import { SchemaValidator } from "../components/SchemaValidator";
import { useEditorStore } from "../store/editorStore";

type EditorInstance = Parameters<OnMount>[0];
type MonacoInstance = Parameters<OnMount>[1];

export function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const fileNumId = Number(id);
  const { data: user, isLoading: userLoading } = useMe();
  const { data: file, isLoading } = useFile(fileNumId);
  const updateMutation = useUpdateFile();
  const shareMutation = useShareFile();
  const revokeShareMutation = useRevokeShare();
  const { data: versions } = useVersions(fileNumId);
  const [content, setContent] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [diffVersionId, setDiffVersionId] = useState<number | null>(null);
  const [importError, setImportError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [editorInstance, setEditorInstance] = useState<EditorInstance | null>(
    null,
  );
  const [monacoInstance, setMonacoInstance] = useState<MonacoInstance | null>(
    null,
  );
  const [showSaved, setShowSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleEditorMount: OnMount = useCallback((ed, mon) => {
    setEditorInstance(ed);
    setMonacoInstance(mon);
  }, []);

  // The route component is reused when only :id changes, so reset all
  // per-file state to avoid carrying the previous file's content over
  useEffect(() => {
    setContent(null);
    setShareUrl(null);
    setDiffVersionId(null);
    setImportError("");
    setSaveError("");
  }, [fileNumId]);

  const { activeTab, setActiveTab, sidebarOpen, toggleSidebar } =
    useEditorStore();

  const currentContent = content ?? file?.content ?? "{}";

  const { data: diffVersion } = useVersion(
    fileNumId,
    diffVersionId ?? undefined,
  );

  const handleSave = useCallback(() => {
    setSaveError("");
    updateMutation.mutate(
      { id: fileNumId, content: currentContent },
      {
        onSuccess: () => {
          setShowSaved(true);
          setTimeout(() => setShowSaved(false), 2000);
        },
        onError: (e: Error) => setSaveError(e.message || "Failed to save"),
      },
    );
  }, [fileNumId, currentContent, updateMutation]);

  const handleExport = useCallback(() => {
    const blob = new Blob([currentContent], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${file?.name || "export"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [currentContent, file?.name]);

  const handleImport = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setImportError("");
    const reader = new FileReader();
    reader.onload = () => {
      try {
        JSON.parse(reader.result as string);
        setContent(reader.result as string);
      } catch {
        setImportError("Invalid JSON file");
      }
    };
    reader.readAsText(f);
    e.target.value = "";
  }, []);

  const handleShare = useCallback(async () => {
    const result = await shareMutation.mutateAsync(fileNumId);
    setShareUrl(`${window.location.origin}/share/${result.share_token}`);
  }, [fileNumId, shareMutation]);

  const handleRevokeShare = useCallback(async () => {
    await revokeShareMutation.mutateAsync(fileNumId);
    setShareUrl(null);
  }, [fileNumId, revokeShareMutation]);

  // Wait for the session check before deciding: while useMe is still loading,
  // user is undefined even for authenticated visitors
  if (userLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center animate-pulse-soft">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="4 17 10 11 4 5" />
              <line x1="12" y1="19" x2="20" y2="19" />
            </svg>
          </div>
          <span className="text-sm text-surface-400">Loading editor...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!file) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-50">
        <div className="text-center">
          <div className="w-16 h-16 bg-surface-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--color-surface-400)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-surface-700">
            File not found
          </h2>
          <button
            onClick={() => navigate("/")}
            className="mt-4 text-sm text-primary-600 hover:text-primary-700 font-medium cursor-pointer"
          >
            Back to dashboard
          </button>
        </div>
      </div>
    );
  }

  const isShared = file.share_token || shareUrl;

  const diffVersionIndex =
    diffVersionId != null && versions
      ? versions.findIndex((v) => v.id === diffVersionId)
      : -1;
  const diffVersionEntry =
    diffVersionIndex >= 0 ? versions![diffVersionIndex] : undefined;
  const diffOriginalLabel = diffVersionEntry
    ? `${diffVersionIndex === 0 ? "Current" : `v${versions!.length - diffVersionIndex}`} · ${parseServerDate(diffVersionEntry.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`
    : "Historical Version";

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="bg-white border-b border-surface-200 px-4 h-14 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700 transition-colors px-2 py-1.5 rounded-md hover:bg-surface-50 cursor-pointer"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Files
          </button>
          <div className="w-px h-5 bg-surface-200" />
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-primary-50 border border-primary-100 rounded flex items-center justify-center">
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--color-primary-600)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
            <h1 className="text-sm font-semibold text-surface-900">
              {file.name}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleImport}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 text-sm text-surface-600 hover:text-surface-800 hover:bg-surface-50 rounded-md transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Import
          </button>
          <button
            onClick={handleExport}
            className="px-3 py-1.5 text-sm text-surface-600 hover:text-surface-800 hover:bg-surface-50 rounded-md transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export
          </button>
          <div className="w-px h-5 bg-surface-200 mx-1" />
          {isShared ? (
            <button
              onClick={handleRevokeShare}
              disabled={revokeShareMutation.isPending}
              className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              Revoke
            </button>
          ) : (
            <button
              onClick={handleShare}
              disabled={shareMutation.isPending}
              className="px-3 py-1.5 text-sm text-surface-600 hover:text-surface-800 hover:bg-surface-50 rounded-md transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 9.9-1" />
              </svg>
              Share
            </button>
          )}
          <button
            onClick={toggleSidebar}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${
              sidebarOpen
                ? "text-primary-600 bg-primary-50"
                : "text-surface-600 hover:text-surface-800 hover:bg-surface-50"
            }`}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="15" y1="3" x2="15" y2="21" />
            </svg>
            Panel
          </button>
          <div className="w-px h-5 bg-surface-200 mx-1" />
          <button
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="px-4 py-1.5 text-sm bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50 transition-colors font-medium cursor-pointer flex items-center gap-1.5"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1-2 2h4l2-3h6l2 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 21 7 13 17 13 17 21" />
            </svg>
            {updateMutation.isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </header>

      {importError && (
        <div className="px-4 py-2.5 bg-red-50 border-b border-red-200 text-red-700 text-sm flex items-center gap-2 animate-slide-down">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          {importError}
        </div>
      )}

      {saveError && (
        <div className="px-4 py-2.5 bg-red-50 border-b border-red-200 text-red-700 text-sm flex items-center gap-2 animate-slide-down">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          {saveError}
        </div>
      )}

      {shareUrl && (
        <div className="px-4 py-2.5 bg-primary-50 border-b border-primary-200 text-primary-700 text-sm flex items-center gap-3 animate-slide-down">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </svg>
          <span className="font-medium">Share URL:</span>
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-primary-800 transition-colors"
          >
            {shareUrl}
          </a>
        </div>
      )}

      {showSaved && (
        <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 text-emerald-700 text-sm flex items-center gap-2 animate-slide-down">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          Changes saved successfully
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-hidden">
          {diffVersion ? (
            <DiffViewer
              original={diffVersion.content}
              modified={currentContent}
              originalLabel={diffOriginalLabel}
              modifiedLabel="Current Version"
              onClose={() => setDiffVersionId(null)}
            />
          ) : (
            <Editor
              height="100%"
              defaultLanguage="json"
              value={currentContent}
              onChange={(v) => setContent(v ?? "")}
              onMount={handleEditorMount}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                fontFamily: "var(--font-mono)",
                automaticLayout: true,
                padding: { top: 16 },
                lineNumbersMinChars: 3,
                renderLineHighlight: "line",
                scrollBeyondLastLine: false,
              }}
            />
          )}
        </div>

        {sidebarOpen && (
          <div className="w-80 border-l border-surface-200 bg-surface-50 flex flex-col animate-fade-in">
            <div className="flex border-b border-surface-200 bg-white">
              {[
                {
                  key: "editor" as const,
                  label: "History",
                  icon: (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  ),
                },
                {
                  key: "tree" as const,
                  label: "Tree",
                  icon: (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="8" y1="6" x2="21" y2="6" />
                      <line x1="8" y1="12" x2="21" y2="12" />
                      <line x1="8" y1="18" x2="21" y2="18" />
                      <line x1="3" y1="6" x2="3.01" y2="6" />
                      <line x1="3" y1="12" x2="3.01" y2="12" />
                      <line x1="3" y1="18" x2="3.01" y2="18" />
                    </svg>
                  ),
                },
                {
                  key: "schema" as const,
                  label: "Schema",
                  icon: (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="16 18 22 12 16 6" />
                      <polyline points="8 6 2 12 8 18" />
                    </svg>
                  ),
                },
              ].map(({ key, label, icon }) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`flex-1 py-2.5 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
                    activeTab === key
                      ? "text-primary-600 border-b-2 border-primary-600"
                      : "text-surface-400 hover:text-surface-600"
                  }`}
                >
                  {icon}
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {activeTab === "tree" && <JsonTreeView data={currentContent} />}
              {activeTab === "schema" && (
                <SchemaValidator
                  content={currentContent}
                  editor={editorInstance}
                  monaco={monacoInstance}
                />
              )}
              {activeTab === "editor" && (
                <div>
                  <h3 className="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-3">
                    Version History
                  </h3>
                  {versions && versions.length > 0 ? (
                    <div className="space-y-1">
                      {versions.map((v, i) => (
                        <button
                          key={v.id}
                          onClick={() => setDiffVersionId(v.id)}
                          className={`w-full text-left px-3 py-2.5 text-sm rounded-lg transition-colors flex items-center justify-between group cursor-pointer ${
                            diffVersionId === v.id
                              ? "bg-primary-50 text-primary-700"
                              : "hover:bg-white text-surface-700"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full ${i === 0 ? "bg-primary-500" : "bg-surface-300"}`}
                            />
                            <span className="font-medium">
                              {i === 0 ? "Current" : `v${versions.length - i}`}
                            </span>
                          </span>
                          <span className="text-xs text-surface-400">
                            {parseServerDate(v.created_at).toLocaleDateString(
                              undefined,
                              {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              },
                            )}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <div className="w-12 h-12 bg-surface-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="var(--color-surface-400)"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 16 14" />
                        </svg>
                      </div>
                      <p className="text-xs text-surface-400">
                        No versions yet
                      </p>
                      <p className="text-xs text-surface-400 mt-1">
                        Save to create a version
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
