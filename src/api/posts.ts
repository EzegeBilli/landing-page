import { apiRequest } from "./client";

export const postCategories = {
  news: "News",
  blog: "Blog",
  announcement: "Announcements",
  alumni_spotlight: "Alumni Spotlights",
  maritime_affairs: "Maritime Affairs",
} as const;

export type PostCategory = keyof typeof postCategories;

export interface PostSummary {
  _id: string;
  slug: string;
  title: string;
  category: PostCategory;
  tags: string[];
  status: "published";
  author?: { _id: string; fullName?: string; photoUrl?: string } | null;
  coverImageUrl?: string;
  metaDescription?: string;
  publishedAt?: string | null;
}

export interface Post extends PostSummary {
  body: string;
}

export interface PostFilters {
  category?: PostCategory;
  tag?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const postKeys = {
  list: (filters: PostFilters) => ["posts", "list", filters] as const,
  detail: (slug: string) => ["posts", "detail", slug] as const,
};

export async function listPosts(filters: PostFilters = {}) {
  const { data, pagination } = await apiRequest<PostSummary[]>("/posts", {
    auth: false,
    query: { ...filters },
  });
  if (!Array.isArray(data) || !pagination) {
    throw new Error("The server returned an incomplete article list.");
  }
  return { posts: data, pagination };
}

export async function getPost(slug: string) {
  const { data } = await apiRequest<Post>(`/posts/${encodeURIComponent(slug)}`, { auth: false });
  return data;
}

export function postDate(value?: string | null) {
  if (!value) return undefined;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return undefined;
  return new Intl.DateTimeFormat("en-NG", {
    timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric",
  }).format(date);
}

export const postPath = (slug: string) => `/news/${encodeURIComponent(slug)}`;
