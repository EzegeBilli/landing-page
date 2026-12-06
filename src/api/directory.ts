import { apiRequest } from "./client";
import type { Pagination } from "./mentorship";

/** Public alumni record from GET /api/directory. Only `id` and `fullName` are always set. */
export interface AlumniDirectoryEntry {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  department: string | null;
  graduationYear: number | null;
  currentRole: string | null;
  company: string | null;
  location: string | null;
}

export interface DirectoryFilters {
  search?: string;
  /** Backend department name, matched exactly (case-insensitive). */
  department?: string;
  graduationYear?: number;
  page?: number;
  limit?: number;
}

/** React Query keys for the public directory. */
export const directoryKeys = {
  list: (filters: DirectoryFilters) => ["directory", filters] as const,
  entry: (id: string) => ["directory", "entry", id] as const,
};

/** Public endpoint: no Bearer token, no refresh. Empty filters are not sent. */
export const listDirectory = async (filters: DirectoryFilters = {}): Promise<{ items: AlumniDirectoryEntry[]; pagination: Pagination }> => {
  const { data, pagination } = await apiRequest<AlumniDirectoryEntry[]>("/directory", {
    query: { ...filters },
    auth: false,
  });
  const items = Array.isArray(data) ? data : [];
  return {
    items,
    pagination: pagination ?? { total: items.length, page: filters.page ?? 1, limit: filters.limit ?? items.length, pages: 1 },
  };
};

/** One alumnus by id. Rejects with ApiError status 404 if not listed. Not used yet (for a future profile page). */
export const getDirectoryEntry = (id: string) =>
  apiRequest<AlumniDirectoryEntry>(`/directory/${encodeURIComponent(id)}`, { auth: false })
    .then(({ data }) => data);
