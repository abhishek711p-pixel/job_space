// eslint-disable-next-line @typescript-eslint/no-require-imports -- Next loads this standalone CommonJS handler.
const { Pool } = require("pg");

// Cache values remain local and bounded; shared tags are coordinated through Postgres.
const sharedTags = new Set(["jobs", "cms-config", "admin-dashboard", "admin-categories", "centres"]);
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const entries = new Map();
const localTags = new Map();
let remoteTags = new Map();
let bytes = 0;
let refreshAfter = 0;
let refreshing;
const maxBytes = 64 * 1024 * 1024;

function remove(key) {
  const previous = entries.get(key);
  if (!previous) return;
  bytes -= previous.value.byteLength;
  entries.delete(key);
}
function clear() {
  entries.clear();
  bytes = 0;
}
function expiration(tags) {
  return Math.max(0, ...tags.map((tag) => Math.max(localTags.get(tag) ?? 0, remoteTags.get(tag) ?? 0)));
}
async function refreshTags() {
  if (Date.now() < refreshAfter) return;
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const { rows } = await pool.query('SELECT "tag", "invalidatedAt" FROM "CacheTagVersion"');
      remoteTags = new Map(rows.map((row) => [row.tag, Number(row.invalidatedAt)]));
      refreshAfter = Date.now() + 1000;
    } catch (error) {
      clear();
      console.error("[cache] shared invalidation unavailable", error.message);
    } finally {
      refreshing = undefined;
    }
  })();
  return refreshing;
}
module.exports = {
  refreshTags,
  async get(key, softTags = []) {
    await refreshTags();
    const item = entries.get(key);
    if (!item) return;
    if (Date.now() >= item.timestamp + item.revalidate * 1000 || expiration([...item.tags, ...softTags]) > item.timestamp) {
      remove(key);
      return;
    }
    entries.delete(key);
    entries.set(key, item);
    return { ...item, value: new ReadableStream({ start(controller) { controller.enqueue(item.value); controller.close(); } }) };
  },
  async set(key, pendingEntry) {
    const entry = await pendingEntry;
    if (entry.expire === 0) return;
    let value;
    try { value = new Uint8Array(await new Response(entry.value).arrayBuffer()); } catch { return; }
    if (value.byteLength > maxBytes || expiration(entry.tags) > entry.timestamp) return;
    remove(key);
    while (entries.size >= 1000 || bytes + value.byteLength > maxBytes) remove(entries.keys().next().value);
    entries.set(key, { ...entry, value });
    bytes += value.byteLength;
  },
  async getExpiration(tags) {
    await refreshTags();
    return expiration(tags);
  },
  async updateTags(tags) {
    const now = Date.now();
    if (localTags.size + tags.length > 5000) { clear(); localTags.clear(); }
    for (const tag of tags) localTags.set(tag, now);
    const shared = tags.filter((tag) => sharedTags.has(tag));
    if (shared.length) {
      await pool.query('INSERT INTO "CacheTagVersion" ("tag", "invalidatedAt") SELECT unnest($1::text[]), $2::bigint ON CONFLICT ("tag") DO UPDATE SET "invalidatedAt" = GREATEST("CacheTagVersion"."invalidatedAt", EXCLUDED."invalidatedAt")', [shared, now]);
      for (const tag of shared) remoteTags.set(tag, now);
    }
  },
};
