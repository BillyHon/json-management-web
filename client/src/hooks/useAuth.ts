import { useQuery } from "@tanstack/react-query";
import { getMe } from "../lib/auth";

export function useMe() {
  return useQuery({ queryKey: ["me"], queryFn: getMe, retry: false });
}
