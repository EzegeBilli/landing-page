import assert from "node:assert/strict";
import { loadTsModule } from "./load-ts-module.mjs";

const { setAccessToken } = await import(await loadTsModule("src/api/client.ts"));
const { getPost, listPosts, postCategories, postDate, postPath } = await import(await loadTsModule("src/api/posts.ts"));
const { parseArticleBody } = await import(await loadTsModule("src/pages/news-detail/articleBody.ts"));

const originalFetch = globalThis.fetch;
const pagination = { total: 13, page: 2, limit: 12, pages: 2 };
const summary = { _id: "post-id", slug: "at-sea", title: "At Sea", category: "blog", status: "published", tags: ["Sea & Ports"] };
let calls = [];

function mock(data, status = 200) {
  calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url: new URL(url), options });
    return Response.json(data, { status });
  };
}

function assertPublicRequest(path) {
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.pathname, path);
  assert.equal(calls[0].options.method, "GET");
  assert.equal(calls[0].options.headers.Authorization, undefined);
}

try {
  setAccessToken("existing-user-token");
  assert.deepEqual(Object.keys(postCategories), ["news", "blog", "announcement", "alumni_spotlight", "maritime_affairs"]);

  for (const category of ["news", "blog"]) {
    mock({ success: true, data: [{ ...summary, category }], pagination });
    const result = await listPosts({ category, search: "At Sea & Abroad", tag: "Sea & Ports", page: 2, limit: 12 });
    assertPublicRequest("/api/posts");
    assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), {
      category, search: "At Sea & Abroad", tag: "Sea & Ports", page: "2", limit: "12",
    });
    assert.deepEqual(result, { posts: [{ ...summary, category }], pagination });
  }

  const body = "## Heading\r\nA paragraph\r\nover two lines.\r\n\r\n- First\r\n- <script>second</script>";
  mock({ success: true, data: { ...summary, body } });
  assert.deepEqual(await getPost("a/b?"), { ...summary, body });
  assertPublicRequest("/api/posts/a%2Fb%3F");
  assert.equal(postPath("a/b?"), "/news/a%2Fb%3F");
  assert.deepEqual(parseArticleBody(body), [
    { kind: "heading", text: "Heading" },
    { kind: "paragraph", text: "A paragraph over two lines." },
    { kind: "list", items: ["First", "<script>second</script>"] },
  ]);

  for (const status of [401, 404, 500]) {
    mock({ success: false, message: "Post unavailable" }, status);
    await assert.rejects(getPost("unavailable"), (error) => error.status === status);
    assertPublicRequest("/api/posts/unavailable");
  }

  mock({ success: true, data: [] });
  await assert.rejects(listPosts(), /incomplete article list/);
  assert.equal(postDate(null), undefined);
  assert.equal(postDate("2026-11-13T23:30:00Z"), "14 Nov 2026");
  console.log("Posts API checks passed (mocked): public requests, category and text filters, pagination, slug encoding, errors, article blocks, and Lagos dates.");
} finally {
  globalThis.fetch = originalFetch;
  setAccessToken(null);
}
