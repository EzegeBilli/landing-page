// Contract checks for the profile and mentorship API layer against the shapes
// documented in the backend's API_DOCUMENTATION.md. Uses a mocked fetch.
import assert from "node:assert/strict";
import { loadTsModule } from "./load-ts-module.mjs";

globalThis.window ??= new EventTarget();
const API = "http://localhost:5000/api";

const { ApiError, SESSION_EXPIRED_EVENT, setAccessToken, hasAccessToken } = await import(await loadTsModule("src/api/client.ts"));
const profile = await import(await loadTsModule("src/api/profile.ts"));
const mentorship = await import(await loadTsModule("src/api/mentorship.ts"));
const { profilePatch } = await import(await loadTsModule("src/api/profilePatch.ts"));
const directory = await import(await loadTsModule("src/api/directory.ts"));

const originalFetch = globalThis.fetch;
/** Installs a fetch mock that serves `handlers` in order and records each call. */
function mockFetch(...handlers) {
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url, options, body: options.body ? JSON.parse(options.body) : undefined });
    const handler = handlers.shift();
    assert.ok(handler, `unexpected extra request to ${url}`);
    return handler(url, options);
  };
  return calls;
}
const ok = (data, message = "OK", status = 200) => () => Response.json({ success: true, message, data }, { status });
const fail = (status, message, details) => () => Response.json({ success: false, message, details }, { status });
const refreshed = (token) => ok({ refreshed: true, accessToken: token, expiresIn: 900 }, "Token refreshed");
const bearer = (call) => call.options.headers?.Authorization;

try {
  // ---- Profile (Bearer-authenticated) ----
  setAccessToken("jwt-1"); // as stored by a successful login
  let calls = mockFetch(ok({ _id: "u1" }, "Profile updated"));
  await profile.updateMyProfile({ fullName: "Ada Obi", graduationYear: 2022, bio: null });
  assert.equal(calls[0].url, `${API}/users/me`);
  assert.equal(calls[0].options.method, "PATCH");
  assert.equal(bearer(calls[0]), "Bearer jwt-1");
  assert.notEqual(calls[0].options.credentials, "include", "protected requests use the header, not cookies");
  assert.equal(calls[0].options.headers["Content-Type"], "application/json");
  assert.deepEqual(calls[0].body, { fullName: "Ada Obi", graduationYear: 2022, bio: null });

  calls = mockFetch(ok({ avatarUrl: "https://res.cloudinary.com/x.jpg" }, "Profile avatar updated"));
  const avatar = await profile.uploadMyAvatar("data:image/jpeg;base64,/9j/AA==");
  assert.equal(calls[0].url, `${API}/users/me/avatar`);
  assert.equal(calls[0].options.method, "POST");
  assert.equal(bearer(calls[0]), "Bearer jwt-1");
  assert.deepEqual(calls[0].body, { data: "data:image/jpeg;base64,/9j/AA==" });
  assert.equal(avatar.data.avatarUrl, "https://res.cloudinary.com/x.jpg");

  calls = mockFetch(ok({ isMentor: true, mentorExpertise: ["Watchkeeping"] }));
  await profile.updateMyMentorSettings({ isMentor: true, mentorExpertise: ["Watchkeeping"] });
  assert.equal(calls[0].url, `${API}/users/me/mentor`);
  assert.equal(calls[0].options.method, "PATCH");
  assert.equal(bearer(calls[0]), "Bearer jwt-1");
  assert.deepEqual(calls[0].body, { isMentor: true, mentorExpertise: ["Watchkeeping"] });

  // Zod validation errors are surfaced with their field messages.
  mockFetch(fail(400, "Validation failed", { formErrors: [], fieldErrors: { fullName: ["String must contain at least 2 character(s)"] } }));
  await assert.rejects(profile.updateMyProfile({ fullName: "A" }), (error) =>
    error instanceof ApiError && error.status === 400 && /Validation failed: fullName: String must contain/.test(error.message));
  mockFetch(fail(503, "Image uploads are not configured on this server"));
  await assert.rejects(profile.uploadMyAvatar("data:image/png;base64,iVBORw0KGgo="), /Image uploads are not configured/);

  // ---- Field conversion + protected fields ----
  const current = { fullName: "Ada Obi", discipline: "B.Sc. Nautical Science", graduationYear: "2022", company: "NLNG", bio: "Hi" };
  const form = { fullName: " Ada Obi ", discipline: "B.Sc. Port Management", graduationYear: "2023", currentRole: "", company: "NLNG", location: " Lagos ", phone: "", bio: "" };
  assert.deepEqual(profilePatch(current, form), {
    department: "B.Sc. Port Management", graduationYear: 2023, location: "Lagos", bio: null,
  });
  assert.deepEqual(profilePatch(current, { ...form, discipline: current.discipline, graduationYear: "", location: "", bio: "Hi" }), { graduationYear: null });
  const unchanged = { fullName: "Ada Obi", discipline: "B.Sc. Nautical Science", graduationYear: "2022", currentRole: "", company: "NLNG", location: "", phone: "", bio: "Hi" };
  assert.deepEqual(profilePatch(current, unchanged), {});
  // Directory visibility: absent means listed; only a change is sent.
  assert.deepEqual(profilePatch(current, { ...unchanged, showInDirectory: true }), {});
  assert.deepEqual(profilePatch(current, { ...unchanged, showInDirectory: false }), { showInDirectory: false });
  assert.deepEqual(profilePatch({ ...current, showInDirectory: false }, { ...unchanged, showInDirectory: true }), { showInDirectory: true });
  for (const key of Object.keys(profilePatch(current, form))) {
    assert.ok(!["email", "userType", "membershipType", "role", "avatarUrl", "isMentor"].includes(key));
  }

  // ---- Token expiry + refresh ----
  // Expired token: refresh (cookie), store the new token, retry once with it.
  setAccessToken("jwt-old");
  calls = mockFetch(fail(401, "Token expired"), refreshed("jwt-new"), ok([]));
  await mentorship.getSentRequests();
  assert.deepEqual(calls.map((c) => c.url), [`${API}/mentorship/requests/sent`, `${API}/auth/refresh`, `${API}/mentorship/requests/sent`]);
  assert.equal(bearer(calls[0]), "Bearer jwt-old");
  assert.equal(calls[1].options.method, "POST");
  assert.equal(calls[1].options.credentials, "include");
  assert.equal(bearer(calls[1]), undefined, "refresh relies on the cookie only");
  assert.equal(bearer(calls[2]), "Bearer jwt-new");

  // Failed refresh: token cleared, session-expired event, no further retries.
  let expired = 0;
  window.addEventListener(SESSION_EXPIRED_EVENT, () => { expired += 1; });
  calls = mockFetch(fail(401, "Token expired"), fail(401, "Refresh session is expired or has already been used"));
  await assert.rejects(mentorship.getSentRequests(), (error) => error instanceof ApiError && error.status === 401 && /session has expired/.test(error.message));
  assert.equal(calls.length, 2);
  assert.equal(expired, 1);
  assert.equal(hasAccessToken(), false);

  // Retried request still 401: give up after one retry (no loop).
  setAccessToken("jwt-a");
  calls = mockFetch(fail(401, "x"), refreshed("jwt-b"), fail(401, "x"));
  await assert.rejects(mentorship.getReceivedRequests(), /session has expired/);
  assert.equal(calls.length, 3);
  assert.equal(expired, 2);

  // Server unreachable during refresh: a network error, not a sign-out.
  setAccessToken("jwt-c");
  mockFetch(fail(401, "x"), () => { throw new TypeError("Failed to fetch"); });
  await assert.rejects(mentorship.getSentRequests(), (error) => error instanceof ApiError && error.status === 0);
  assert.equal(expired, 2);

  // Concurrent 401s share a single refresh, and both retry with the new token.
  setAccessToken("jwt-d");
  calls = mockFetch(fail(401, "x"), fail(401, "x"), refreshed("jwt-e"), ok([]), ok([]));
  await Promise.all([mentorship.getSentRequests(), mentorship.getReceivedRequests()]);
  assert.equal(calls.filter((c) => c.url.endsWith("/auth/refresh")).length, 1);
  assert.deepEqual(calls.slice(3).map(bearer), ["Bearer jwt-e", "Bearer jwt-e"]);

  // A request that failed with a token already replaced in flight retries without refreshing.
  setAccessToken("jwt-f");
  calls = mockFetch(() => { setAccessToken("jwt-g"); return fail(401, "x")(); }, ok([]));
  await mentorship.getSentRequests();
  assert.deepEqual(calls.map((c) => c.url), [`${API}/mentorship/requests/sent`, `${API}/mentorship/requests/sent`]);
  assert.equal(bearer(calls[1]), "Bearer jwt-g");

  // ---- Mentor discovery ----
  const mentor = { id: "a".repeat(24), fullName: "Capt. Bello", avatarUrl: null, currentRole: "Master", company: null, location: "Lagos", department: "B.Sc. Nautical Science", discipline: "B.Sc. Nautical Science", faculty: null, graduationYear: 2020, bio: null, linkedin: null, mentorExpertise: ["Watchkeeping"] };
  calls = mockFetch(ok({ items: [mentor], pagination: { total: 1, page: 2, limit: 12, pages: 3 } }, "Mentors retrieved"));
  const result = await mentorship.listMentors({ department: "B.Sc. Nautical Science", search: "", expertise: undefined, page: 2, limit: 12 });
  const query = new URL(calls[0].url).searchParams;
  assert.equal(bearer(calls[0]), undefined, "public endpoint: no token sent");
  assert.equal(query.get("department"), "B.Sc. Nautical Science");
  assert.equal(query.get("page"), "2");
  assert.equal(query.get("limit"), "12");
  assert.equal(query.has("search"), false, "empty filters are omitted");
  assert.equal(query.has("expertise"), false);
  assert.equal(result.items[0].fullName, "Capt. Bello");
  assert.equal(result.pagination.pages, 3);
  assert.equal("email" in result.items[0], false);

  // ---- Alumni directory (public; data is an array, pagination at the top level) ----
  const entry = { id: "507f1f77bcf86cd799439011", fullName: "Ada Okafor", avatarUrl: null, department: "Nautical Science",
    graduationYear: 2022, currentRole: null, company: "Nigerian Navy", location: null };
  calls = mockFetch(() => Response.json({ success: true, data: [entry], pagination: { total: 312, page: 2, limit: 24, pages: 13 } }));
  const listed = await directory.listDirectory({ search: "ada", department: undefined, page: 2, limit: 24 });
  const directoryQuery = new URL(calls[0].url).searchParams;
  assert.equal(new URL(calls[0].url).pathname, "/api/directory");
  assert.equal(bearer(calls[0]), undefined, "public endpoint: no token sent");
  assert.equal(directoryQuery.get("search"), "ada");
  assert.equal(directoryQuery.has("department"), false, "empty filters are omitted");
  assert.equal(directoryQuery.get("page"), "2");
  assert.equal(listed.items[0].fullName, "Ada Okafor");
  assert.deepEqual(listed.pagination, { total: 312, page: 2, limit: 24, pages: 13 });

  calls = mockFetch(ok(entry));
  assert.equal((await directory.getDirectoryEntry("507f1f77bcf86cd799439011")).fullName, "Ada Okafor");
  assert.equal(calls[0].url, `${API}/directory/507f1f77bcf86cd799439011`);
  mockFetch(fail(404, "Alumnus not found"));
  await assert.rejects(directory.getDirectoryEntry("missing"), (error) => error instanceof ApiError && error.status === 404);

  // ---- Mentorship requests ----
  calls = mockFetch(ok({ _id: "r1", status: "pending" }, "Mentorship request sent", 201));
  await mentorship.sendMentorshipRequest({ mentorId: mentor.id, message: "I would like guidance." });
  assert.equal(calls[0].url, `${API}/mentorship/requests`);
  assert.equal(bearer(calls[0]), "Bearer jwt-g");
  assert.equal(calls[0].options.method, "POST");
  assert.deepEqual(calls[0].body, { mentorId: mentor.id, message: "I would like guidance." });

  mockFetch(fail(409, "You already have an open request or mentorship with this mentor"));
  await assert.rejects(mentorship.sendMentorshipRequest({ mentorId: mentor.id, message: "Again" }),
    (error) => error instanceof ApiError && error.status === 409 && /already have an open request/.test(error.message));

  calls = mockFetch(ok([{ id: "r1", mentorId: mentor.id, mentorName: "Capt. Bello", message: "Hi", status: "pending", createdAt: "2026-11-10T00:00:00Z" }], "Sent requests retrieved"));
  const sent = await mentorship.getSentRequests();
  assert.equal(calls[0].url, `${API}/mentorship/requests/sent`);
  assert.equal(sent[0].status, "pending");
  assert.equal(sent[0].mentorEmail, undefined, "no contact details before acceptance");

  calls = mockFetch(ok([{ id: "r1", requesterId: "b".repeat(24), requesterName: "Ada", message: "Hi", status: "accepted", createdAt: "2026-11-10T00:00:00Z", requesterEmail: "ada@example.com" }]));
  const received = await mentorship.getReceivedRequests();
  assert.equal(calls[0].url, `${API}/mentorship/requests/received`);
  assert.equal(received[0].requesterEmail, "ada@example.com");

  calls = mockFetch(ok({ _id: "r1", status: "accepted" }, "Mentorship request accepted"));
  await mentorship.respondToRequest("r1", "accepted");
  assert.equal(calls[0].url, `${API}/mentorship/requests/r1`);
  assert.equal(calls[0].options.method, "PATCH");
  assert.equal(bearer(calls[0]), "Bearer jwt-g");
  assert.deepEqual(calls[0].body, { status: "accepted" });

  mockFetch(fail(403, "Only the mentor can respond to this request"));
  await assert.rejects(mentorship.respondToRequest("r1", "declined"), /Only the mentor can respond/);

  // ---- Status mapping + retry policy ----
  assert.equal(mentorship.statusLabel("pending").label, "Pending");
  assert.equal(mentorship.statusLabel("requested").label, "Pending");
  assert.equal(mentorship.statusLabel("active").label, "Accepted");
  assert.equal(mentorship.statusLabel("declined").tone, "declined");
  assert.equal(mentorship.statusLabel("cancelled").label, "Cancelled");
  assert.equal(mentorship.statusLabel("completed").label, "Completed");
  assert.equal(mentorship.retryUnlessClientError(0, new ApiError("x", 404)), false);
  assert.equal(mentorship.retryUnlessClientError(0, new ApiError("x", 503)), true);
  assert.equal(mentorship.retryUnlessClientError(2, new ApiError("x", 0)), false);

  console.log("Profile & mentorship API checks passed (mocked): Bearer header on profile/avatar/mentor writes, field conversion, validation errors, token refresh + single retry, failed refresh, concurrent 401s, network errors, discovery filters, alumni directory, requests, statuses, and contact privacy.");
} finally {
  globalThis.fetch = originalFetch;
}
