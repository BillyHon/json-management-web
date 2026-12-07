import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../lib/api";

export function useFiles() {
  return useQuery({
    queryKey: ["files"],
    queryFn: () =>
      apiFetch<{ id: number; name: string; updated_at: string }[]>("/files"),
  });
}

export function useFile(id: number | undefined) {
  return useQuery({
    queryKey: ["files", id],
    queryFn: () =>
      apiFetch<{
        id: number;
        name: string;
        content: string;
        share_token: string | null;
      }>(`/files/${id}`),
    enabled: !!id,
  });
}

export function useCreateFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; content?: string }) =>
      apiFetch<{ id: number }>("/files", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["files"] }),
  });
}

export function useUpdateFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, content }: { id: number; content: string }) =>
      apiFetch("/files/" + id, {
        method: "PUT",
        body: JSON.stringify({ content }),
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["files"] });
      qc.invalidateQueries({ queryKey: ["files", vars.id] });
    },
  });
}

export function useDeleteFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch("/files/" + id, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["files"] }),
  });
}

export function useShareFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch<{ share_token: string }>(`/files/${id}/share`, {
        method: "POST",
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["files"] }),
  });
}

export function useRevokeShare() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/files/${id}/share`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["files"] }),
  });
}

export function useVersions(fileId: number | undefined) {
  return useQuery({
    queryKey: ["files", fileId, "versions"],
    queryFn: () =>
      apiFetch<{ id: number; created_at: string }[]>(
        `/files/${fileId}/versions`
      ),
    enabled: !!fileId,
  });
}

export function useVersion(fileId: number, versionId: number | undefined) {
  return useQuery({
    queryKey: ["files", fileId, "versions", versionId],
    queryFn: () =>
      apiFetch<{ id: number; content: string; created_at: string }>(
        `/files/${fileId}/versions/${versionId}`
      ),
    enabled: !!versionId,
  });
}

export function useSharedFile(token: string | undefined) {
  return useQuery({
    queryKey: ["share", token],
    queryFn: () =>
      apiFetch<{ name: string; content: string }>(`/share/${token}`),
    enabled: !!token,
  });
}
