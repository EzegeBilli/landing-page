import { ApiError, apiRequest } from "./client";
import type { Pagination } from "./mentorship";

// Business Directory API. Admins manage listings; members can only send requests.

/* ---------- Listings (public) ---------- */

export interface BusinessOwner {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  graduationYear: number | null;
}

/** Listing from GET /api/businesses. Only `id` and `businessName` are always set. */
export interface Business {
  id: string;
  businessName: string;
  /** Category value such as "maritime_shipping"; show its label from /categories. */
  category: string | null;
  description: string | null;
  location: string | null;
  logo: string | null;
  coverImage: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  isFeatured: boolean | null;
  createdAt: string | null;
  owner: BusinessOwner | null;
}

export interface BusinessCategory {
  value: string;
  label: string;
}

export interface BusinessFilters {
  search?: string;
  /** Exact category value. */
  category?: string;
  /** Partial match. */
  location?: string;
  page?: number;
  limit?: number;
}

/** React Query keys. Request keys include the user id so caches never leak across accounts. */
export const businessKeys = {
  list: (filters: BusinessFilters) => ["businesses", "list", filters] as const,
  detail: (id: string) => ["businesses", "detail", id] as const,
  categories: ["businesses", "categories"] as const,
  myRequests: (userId: string) => ["business-requests", "mine", userId] as const,
};

/** Public: featured first, then newest. Empty filters are not sent. */
export const listBusinesses = async (filters: BusinessFilters = {}): Promise<{ items: Business[]; pagination: Pagination }> => {
  const { data, pagination } = await apiRequest<Business[]>("/businesses", { query: { ...filters }, auth: false });
  const items = Array.isArray(data) ? data : [];
  return {
    items,
    pagination: pagination ?? { total: items.length, page: filters.page ?? 1, limit: filters.limit ?? items.length, pages: 1 },
  };
};

/** Public. Rejects with ApiError status 404 if the ID is invalid or the listing is not shown. */
export const getBusiness = (id: string) =>
  apiRequest<Business>(`/businesses/${encodeURIComponent(id)}`, { auth: false }).then(({ data }) => data);

export const getBusinessCategories = () =>
  apiRequest<BusinessCategory[]>("/businesses/categories", { auth: false })
    .then(({ data }) => (Array.isArray(data) ? data : []));

/** Label for a category value; falls back to a readable form of the raw value. */
export function categoryLabel(value: string | null | undefined, categories: BusinessCategory[] = []): string {
  if (!value) return "";
  const match = categories.find((c) => c.value === value);
  if (match) return match.label;
  const words = value.replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** "Rotimi Oladele ('17)", or just the name when the year is missing. Empty when there is no owner. */
export function ownerLine(owner: BusinessOwner | null | undefined): string {
  const name = owner?.fullName?.trim();
  if (!name) return "";
  return owner?.graduationYear ? `${name} ('${String(owner.graduationYear).slice(-2)})` : name;
}

/** Up to two initials for a logo placeholder, e.g. "Delta Marine Supplies" → "DM". */
export const businessInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter((word) => /^[a-z0-9]/i.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("") || "?";

/** An http(s) URL for a website field, or undefined if it can't be made safe. */
export function websiteHref(website: string | null | undefined): string | undefined {
  const value = website?.trim();
  if (!value) return undefined;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/* ---------- Requests (members) ---------- */

export type BusinessRequestType = "new_listing" | "update_listing" | "remove_listing";
export type BusinessRequestStatus = "pending" | "in_progress" | "completed" | "declined";

export interface BusinessRequestDetails {
  businessName?: string;
  category?: string;
  location?: string;
  description?: string;
  phone?: string;
  email?: string;
  website?: string;
  /** URL returned by uploadImage. */
  logo?: string;
  coverImage?: string;
}

export interface NewBusinessRequest {
  type: BusinessRequestType;
  /** Required for update_listing and remove_listing; must be the member's own listing. */
  businessId?: string;
  /** Required, at most 2000 characters. */
  message: string;
  details?: BusinessRequestDetails;
}

export interface BusinessRequest {
  id: string;
  type: BusinessRequestType;
  status: BusinessRequestStatus;
  message: string;
  details: BusinessRequestDetails | null;
  adminNote: string | null;
  business: { id: string; businessName: string } | null;
  createdAt: string;
  updatedAt: string;
}

export const MAX_REQUEST_MESSAGE = 2000;

export const requestTypeLabels: Record<BusinessRequestType, string> = {
  new_listing: "New listing",
  update_listing: "Update",
  remove_listing: "Removal",
};

export const requestStatusLabels: Record<BusinessRequestStatus, string> = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
  declined: "Declined",
};

const TOO_MANY_REQUESTS = "You have too many pending requests. Please wait for the admins to respond.";

/** Login required. A 429 (too many pending requests) gets a friendly message. */
export const sendBusinessRequest = async (request: NewBusinessRequest) => {
  try {
    return (await apiRequest<BusinessRequest>("/business-requests", { method: "POST", body: request })).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 429) throw new ApiError(TOO_MANY_REQUESTS, 429, error.details);
    throw error;
  }
};

/** Login required. Newest first. */
export const getMyBusinessRequests = () =>
  apiRequest<BusinessRequest[]>("/business-requests/mine").then(({ data }) => (Array.isArray(data) ? data : []));

/**
 * Field-level messages from a 400 response, keyed by form field ("businessName",
 * "message", …). Accepts the backend's flattened Zod errors ({ fieldErrors }) and
 * an issues array ([{ path, message }]); "details.businessName" maps to "businessName".
 */
export function requestFieldErrors(error: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (!(error instanceof ApiError) || !error.details || typeof error.details !== "object") return result;
  const add = (path: string, message: unknown) => {
    const field = path.replace(/^details\./, "");
    if (field && typeof message === "string" && !result[field]) result[field] = message;
  };
  const details = error.details as { fieldErrors?: Record<string, unknown> };
  if (details.fieldErrors && typeof details.fieldErrors === "object") {
    Object.entries(details.fieldErrors).forEach(([key, messages]) => add(key, Array.isArray(messages) ? messages[0] : messages));
  }
  if (Array.isArray(error.details)) {
    error.details.forEach((issue: { path?: unknown; message?: unknown }) => {
      const path = Array.isArray(issue?.path) ? issue.path.join(".") : String(issue?.path ?? "");
      add(path, issue?.message);
    });
  }
  return result;
}

/* ---------- Image upload (members) ---------- */

// TO CONFIRM with the backend: field name, response shape and limits of POST /api/uploads/image.
export const UPLOAD_FIELD = "image";
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** A reason the file can't be uploaded, or null if it looks fine. */
export function imageFileProblem(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return "Please choose a JPG, PNG or WebP image.";
  if (file.size > MAX_IMAGE_BYTES) return "Images must be 5 MB or smaller.";
  return null;
}

/** Uploads one image (login required) and returns its hosted URL. */
export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append(UPLOAD_FIELD, file);
  const { data } = await apiRequest<unknown>("/uploads/image", { method: "POST", body: form });
  const record = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const url = typeof data === "string" ? data : record.url ?? record.secureUrl ?? record.secure_url ?? record.imageUrl;
  if (typeof url !== "string" || !/^https?:\/\//i.test(url)) {
    throw new ApiError("The image uploaded but no link came back. Please try again.", 502);
  }
  return url;
}
