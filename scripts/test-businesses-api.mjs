// Contract checks for the Business Directory API layer (public listings, member
// requests and image uploads) against the backend's business API reference. Mocked fetch.
import assert from "node:assert/strict";
import { loadTsModule } from "./load-ts-module.mjs";

globalThis.window ??= new EventTarget();
const API = "http://localhost:5000/api";

const { ApiError, setAccessToken } = await import(await loadTsModule("src/api/client.ts"));
const b = await import(await loadTsModule("src/api/businesses.ts"));

const originalFetch = globalThis.fetch;
function mockFetch(...handlers) {
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: new URL(url), options });
    const handler = handlers.shift();
    assert.ok(handler, `unexpected extra request to ${url}`);
    return handler(url, options);
  };
  return calls;
}
const json = (body, status = 200) => () => Response.json(body, { status });
const ok = (data, status = 200) => json({ success: true, data }, status);
const fail = (status, message, details) => json({ success: false, message, details }, status);
const bearer = (call) => call.options.headers?.Authorization;

const business = {
  id: "665f1c000000000000000001", businessName: "Delta Marine Supplies Ltd.", category: "maritime_shipping",
  description: "Line one\nLine two", location: "Warri, Delta State", logo: null, coverImage: null,
  phone: "+234 803 000 1111", email: null, website: "deltamarine.example.com", isFeatured: true,
  createdAt: "2026-12-01T10:00:00.000Z",
  owner: { id: "665a00000000000000000001", fullName: "Rotimi Oladele", avatarUrl: null, graduationYear: 2017 },
};

try {
  setAccessToken("jwt-1");

  // ---- Public listings: no token, empty filters omitted, top-level pagination ----
  let calls = mockFetch(json({ success: true, data: [business], pagination: { total: 42, page: 2, limit: 20, pages: 3 } }));
  const list = await b.listBusinesses({ search: "delta", category: undefined, location: "", page: 2, limit: 20 });
  assert.equal(calls[0].url.pathname, "/api/businesses");
  assert.equal(bearer(calls[0]), undefined, "public endpoint: no token sent");
  assert.equal(calls[0].url.searchParams.get("search"), "delta");
  assert.equal(calls[0].url.searchParams.get("page"), "2");
  assert.equal(calls[0].url.searchParams.get("limit"), "20");
  assert.equal(calls[0].url.searchParams.has("category"), false);
  assert.equal(calls[0].url.searchParams.has("location"), false);
  assert.equal(list.items[0].businessName, "Delta Marine Supplies Ltd.");
  assert.deepEqual(list.pagination, { total: 42, page: 2, limit: 20, pages: 3 });

  calls = mockFetch(ok(business));
  assert.equal((await b.getBusiness("665f1c000000000000000001")).id, business.id);
  assert.equal(calls[0].url.href, `${API}/businesses/665f1c000000000000000001`);
  assert.equal(bearer(calls[0]), undefined);
  mockFetch(fail(404, "Business not found"));
  await assert.rejects(b.getBusiness("nope"), (error) => error instanceof ApiError && error.status === 404);

  calls = mockFetch(ok([{ value: "maritime_shipping", label: "Maritime & Shipping" }, { value: "other", label: "Other" }]));
  const categories = await b.getBusinessCategories();
  assert.equal(calls[0].url.pathname, "/api/businesses/categories");
  assert.equal(bearer(calls[0]), undefined);
  assert.equal(b.categoryLabel("maritime_shipping", categories), "Maritime & Shipping");
  assert.equal(b.categoryLabel("logistics_transport", categories), "Logistics transport", "unknown values stay readable");
  assert.equal(b.categoryLabel(null, categories), "");

  // ---- Display helpers ----
  assert.equal(b.ownerLine(business.owner), "Rotimi Oladele ('17)");
  assert.equal(b.ownerLine({ ...business.owner, graduationYear: null }), "Rotimi Oladele");
  assert.equal(b.ownerLine(null), "");
  assert.equal(b.websiteHref("deltamarine.example.com"), "https://deltamarine.example.com/");
  assert.equal(b.websiteHref("http://x.example.com/a"), "http://x.example.com/a");
  assert.equal(b.websiteHref("javascript:alert(1)"), undefined, "never a javascript: link");
  assert.equal(b.websiteHref(null), undefined);
  assert.equal(b.businessInitials("Delta Marine Supplies Ltd."), "DM");
  assert.equal(b.requestTypeLabels.remove_listing, "Removal");
  assert.equal(b.requestStatusLabels.in_progress, "In progress");

  // ---- Member requests: Bearer token, body as documented ----
  const created = { id: "6670", type: "new_listing", status: "pending", message: "Please list us", details: { businessName: "Delta" },
    adminNote: null, business: null, createdAt: "2026-12-02T10:00:00.000Z", updatedAt: "2026-12-02T10:00:00.000Z" };
  calls = mockFetch(ok(created, 201));
  const request = { type: "new_listing", message: "Please list us", details: { businessName: "Delta", category: "maritime_shipping" } };
  assert.equal((await b.sendBusinessRequest(request)).status, "pending");
  assert.equal(calls[0].url.href, `${API}/business-requests`);
  assert.equal(calls[0].options.method, "POST");
  assert.equal(bearer(calls[0]), "Bearer jwt-1");
  assert.deepEqual(JSON.parse(calls[0].options.body), request);

  mockFetch(fail(429, "Too many pending requests"));
  await assert.rejects(b.sendBusinessRequest(request), (error) =>
    error instanceof ApiError && error.status === 429 && error.message === "You have too many pending requests. Please wait for the admins to respond.");

  // Validation errors map to form fields (flattened Zod and issue arrays; "details." prefix dropped).
  mockFetch(fail(400, "Validation failed", { formErrors: [], fieldErrors: { message: ["Required"], "details.category": ["Invalid category"] } }));
  const validation = await b.sendBusinessRequest(request).catch((error) => error);
  assert.deepEqual(b.requestFieldErrors(validation), { message: "Required", category: "Invalid category" });
  assert.deepEqual(b.requestFieldErrors(new ApiError("Bad", 400, [{ path: ["details", "businessName"], message: "Too short" }])), { businessName: "Too short" });
  assert.deepEqual(b.requestFieldErrors(new Error("network")), {});

  calls = mockFetch(ok([created]));
  assert.equal((await b.getMyBusinessRequests())[0].id, "6670");
  assert.equal(calls[0].url.href, `${API}/business-requests/mine`);
  assert.equal(bearer(calls[0]), "Bearer jwt-1");

  // ---- Image upload: multipart with the file in UPLOAD_FIELD, URL read from data ----
  const file = new File([new Uint8Array([1, 2, 3])], "logo.png", { type: "image/png" });
  calls = mockFetch(ok({ url: "https://res.cloudinary.com/demo/logo.png" }, 201));
  assert.equal(await b.uploadImage(file), "https://res.cloudinary.com/demo/logo.png");
  assert.equal(calls[0].url.href, `${API}/uploads/image`);
  assert.equal(calls[0].options.method, "POST");
  assert.equal(bearer(calls[0]), "Bearer jwt-1");
  assert.ok(calls[0].options.body instanceof FormData, "sent as multipart");
  assert.equal(calls[0].options.headers["Content-Type"], undefined, "browser sets the multipart boundary");
  assert.equal(calls[0].options.body.get(b.UPLOAD_FIELD).name, "logo.png");
  mockFetch(ok({ secure_url: "https://res.cloudinary.com/demo/cover.jpg" }));
  assert.equal(await b.uploadImage(file), "https://res.cloudinary.com/demo/cover.jpg");
  mockFetch(ok({}));
  await assert.rejects(b.uploadImage(file), /no link came back/);

  // Client-side checks before uploading.
  assert.equal(b.imageFileProblem(file), null);
  assert.match(b.imageFileProblem(new File(["x"], "a.gif", { type: "image/gif" })), /JPG, PNG or WebP/);
  assert.match(b.imageFileProblem(new File([new Uint8Array(b.MAX_IMAGE_BYTES + 1)], "big.jpg", { type: "image/jpeg" })), /5 MB/);

  console.log("Business API checks passed (mocked): public listings, filters, detail 404, categories, display helpers, requests, 429 message, field errors, my requests, multipart image upload and file checks.");
} finally {
  globalThis.fetch = originalFetch;
  setAccessToken(null);
}
