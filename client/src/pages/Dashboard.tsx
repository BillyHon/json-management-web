import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { parseServerDate } from "../lib/date";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMe } from "../hooks/useAuth";
import { useFiles, useCreateFile, useDeleteFile } from "../hooks/useFiles";
import { logout } from "../lib/auth";

function LoadingScreen() {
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
        <span className="text-sm text-surface-400">Loading...</span>
      </div>
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
      <div className="w-20 h-20 bg-surface-100 rounded-2xl flex items-center justify-center mb-5">
        <svg
          width="36"
          height="36"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--color-surface-400)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="12" y1="18" x2="12" y2="12" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-surface-900 mb-1">
        No files yet
      </h3>
      <p className="text-sm text-surface-500 mb-6">
        Create your first JSON file to get started
      </p>
      <button
        onClick={onCreate}
        className="px-5 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors cursor-pointer"
      >
        Create your first file
      </button>
    </div>
  );
}

function EmptySearch() {
  return (
    <div className="flex flex-col items-center justify-center py-16 animate-fade-in">
      <div className="w-16 h-16 bg-surface-100 rounded-2xl flex items-center justify-center mb-4">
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
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </div>
      <h3 className="text-base font-semibold text-surface-700 mb-1">
        No results found
      </h3>
      <p className="text-sm text-surface-500">Try adjusting your search term</p>
    </div>
  );
}

export function Dashboard() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: user, isLoading: userLoading } = useMe();
  const [search, setSearch] = useState("");
  const [newFileName, setNewFileName] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const { data: files, isLoading } = useFiles();
  const createMutation = useCreateFile();
  const deleteMutation = useDeleteFile();

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      qc.clear();
      navigate("/login");
    },
  });

  if (userLoading) return <LoadingScreen />;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const filtered = (files || []).filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-surface-50">
      <header className="bg-white border-b border-surface-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <svg
                width="18"
                height="18"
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
            <span className="text-lg font-bold text-surface-900 tracking-tight">
              JSON Manager
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-50 rounded-lg border border-surface-200">
              <div className="w-6 h-6 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-xs font-semibold">
                {user.username.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm text-surface-700 font-medium">
                {user.username}
              </span>
            </div>
            <button
              onClick={() => logoutMutation.mutate()}
              className="px-3 py-1.5 text-sm text-surface-500 hover:text-surface-700 hover:bg-surface-100 rounded-lg transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-surface-900">Your Files</h2>
            <p className="text-sm text-surface-500 mt-0.5">
              {files?.length ?? 0} file{(files?.length ?? 0) !== 1 ? "s" : ""}
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="px-4 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors flex items-center gap-2 cursor-pointer"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New File
          </button>
        </div>

        <div className="relative mb-6">
          <svg
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search files..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-xs pl-10 pr-3.5 py-2.5 bg-white border border-surface-200 rounded-lg text-sm text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
          />
        </div>

        {showCreate && (
          <div className="mb-6 p-4 bg-white rounded-xl border border-surface-200 shadow-sm animate-slide-down">
            <label className="block text-sm font-medium text-surface-700 mb-2">
              New file name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g., config.json"
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                className="flex-1 px-3.5 py-2.5 bg-surface-50 border border-surface-200 rounded-lg text-sm text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newFileName.trim()) {
                    createMutation.mutate(
                      { name: newFileName.trim() },
                      {
                        onSuccess: (data) => {
                          setShowCreate(false);
                          setNewFileName("");
                          navigate(`/editor/${data.id}`);
                        },
                      },
                    );
                  }
                  if (e.key === "Escape") {
                    setShowCreate(false);
                    setNewFileName("");
                  }
                }}
              />
              <button
                onClick={() => {
                  if (newFileName.trim())
                    createMutation.mutate(
                      { name: newFileName.trim() },
                      {
                        onSuccess: (data) => {
                          setShowCreate(false);
                          setNewFileName("");
                          navigate(`/editor/${data.id}`);
                        },
                      },
                    );
                }}
                disabled={createMutation.isPending}
                className="px-5 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {createMutation.isPending ? "Creating..." : "Create"}
              </button>
              <button
                onClick={() => {
                  setShowCreate(false);
                  setNewFileName("");
                }}
                className="px-4 py-2.5 bg-surface-100 text-surface-700 rounded-lg text-sm font-medium hover:bg-surface-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-20 bg-white rounded-xl border border-surface-200 animate-pulse"
              />
            ))}
          </div>
        ) : files?.length === 0 ? (
          <EmptyState onCreate={() => setShowCreate(true)} />
        ) : filtered.length === 0 ? (
          <EmptySearch />
        ) : (
          <div className="space-y-2">
            {filtered.map((file, i) => (
              <div
                key={file.id}
                className="group flex items-center justify-between p-4 bg-white rounded-xl border border-surface-200 hover:border-primary-200 hover:shadow-sm transition-all animate-slide-up cursor-pointer"
                style={{
                  animationDelay: `${i * 50}ms`,
                  animationFillMode: "backwards",
                }}
                onClick={() => navigate(`/editor/${file.id}`)}
              >
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-10 h-10 bg-primary-50 border border-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--color-primary-600)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-surface-900 truncate group-hover:text-primary-600 transition-colors">
                      {file.name}
                    </div>
                    <div className="text-xs text-surface-400 mt-0.5">
                      Updated{" "}
                      {parseServerDate(file.updated_at).toLocaleDateString(
                        undefined,
                        {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      )}
                    </div>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm("Delete this file?"))
                      deleteMutation.mutate(file.id);
                  }}
                  className="px-3 py-1.5 text-sm text-surface-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
