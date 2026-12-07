import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../services/api";

export function useFiles() {
  return useQuery({
    queryKey: ["files"],
    queryFn: () => apiFetch("/files"),
  });
}

export function useFile(id) {
  return useQuery({
    queryKey: ["files", id],
    queryFn: () => apiFetch(`/files/${id}`),
    enabled: !!id,
  });
}

export function useCreateFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) =>
      apiFetch("/files", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["files"] }),
  });
}

export function useUpdateFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, content }) =>
      apiFetch("/files/update", {
        method: "POST",
        body: JSON.stringify({ id, content }),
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
    mutationFn: (id) =>
      apiFetch("/files/delete", { method: "POST", body: JSON.stringify({ id }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["files"] }),
  });
}

export function useShareFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiFetch("/files/share", { method: "POST", body: JSON.stringify({ id }) }),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: ["files"] });
      qc.invalidateQueries({ queryKey: ["files", id] });
    },
  });
}

export function useRevokeShare() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiFetch("/files/unshare", { method: "POST", body: JSON.stringify({ id }) }),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: ["files"] });
      qc.invalidateQueries({ queryKey: ["files", id] });
    },
  });
}

export function useVersions(fileId) {
  return useQuery({
    queryKey: ["files", fileId, "versions"],
    queryFn: () => apiFetch(`/files/${fileId}/versions`),
    enabled: !!fileId,
  });
}

export function useVersion(fileId, versionId) {
  return useQuery({
    queryKey: ["files", fileId, "versions", versionId],
    queryFn: () => apiFetch(`/files/${fileId}/versions/${versionId}`),
    enabled: !!versionId,
  });
}

export function useSharedFile(token) {
  return useQuery({
    queryKey: ["share", token],
    queryFn: () => apiFetch(`/share/${token}`),
    enabled: !!token,
  });
}
