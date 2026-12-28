import assert from "node:assert/strict";
import { test } from "node:test";
import { geonodeTools } from "../dist/index.js";

const ctx = { toolCallId: "test", messages: [] };
const key = process.env.GEONODE_API_KEY;

test("throws a clear error without a key", async () => {
  const saved = process.env.GEONODE_API_KEY;
  delete process.env.GEONODE_API_KEY;
  try {
    await assert.rejects(geonodeTools(), /GEONODE_API_KEY/);
  } finally {
    if (saved !== undefined) process.env.GEONODE_API_KEY = saved;
  }
});

// Live checks against the Geonode server; they run only when a key is set.
test("loads tools and extracts a page", { skip: !key && "GEONODE_API_KEY not set" }, async () => {
  const geonode = await geonodeTools();
  try {
    for (const name of ["extract", "search", "map", "crawl"]) assert.ok(geonode.tools[name], name);
    const result = await geonode.tools.extract.execute(
      { extract_request: { url: "https://example.com" } },
      ctx,
    );
    assert.equal(result.isError, false);
    assert.match(JSON.stringify(result.content), /Example Domain/);
  } finally {
    await geonode.close();
  }
});

test("a wrong key comes back as a tool error", { skip: !key && "GEONODE_API_KEY not set" }, async () => {
  const geonode = await geonodeTools({ apiKey: "wrong-key" });
  try {
    const result = await geonode.tools.extract.execute(
      { extract_request: { url: "https://example.com" } },
      ctx,
    );
    assert.equal(result.isError, true);
    assert.match(JSON.stringify(result.content), /UNAUTHORIZED/);
  } finally {
    await geonode.close();
  }
});
