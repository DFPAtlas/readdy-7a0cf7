import { readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import ts from "typescript";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = mkdtempSync(join(tmpdir(), "lth-portfolio-create-"));

function compile(relativePath) {
  const source = readFileSync(join(here, relativePath), "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: relativePath,
  }).outputText;
  const target = join(outDir, relativePath.replace(/\.ts$/, ".js"));
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, output);
  return target;
}

const requireCjs = createRequire(import.meta.url);
const { runPropertyInsert, describeUnknownError, PROPERTY_SAVE_FAILED_MESSAGE } =
  requireCjs(compile("portfolioPropertyCreate.ts"));

const results = [];

function test(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      results.push({ name, ok: true });
    })
    .catch((error) => {
      results.push({ name, ok: false, error });
    });
}

async function outcomeOf(value) {
  let calls = 0;
  const outcome = await runPropertyInsert(async () => {
    calls += 1;
    return value;
  });
  assert.equal(calls, 1, "insert must be attempted exactly once");
  return outcome;
}

async function run() {
  await test("P1: minimal { error: null } resolves to success with exactly one write attempt", async () => {
    let calls = 0;
    const outcome = await runPropertyInsert(async () => {
      calls += 1;
      return { error: null };
    });
    assert.equal(outcome.status, "success");
    assert.equal(calls, 1);
  });

  await test("P1b: { data, error: null } still resolves to success", async () => {
    const outcome = await outcomeOf({ data: [{ id: "p1" }], error: null });
    assert.equal(outcome.status, "success");
  });

  await test("P2: returned Supabase error is reported as returned_error and never as success", async () => {
    let calls = 0;
    const dbError = {
      message: "new row violates row-level security policy",
      code: "42501",
      details: null,
      hint: null,
    };
    const outcome = await runPropertyInsert(async () => {
      calls += 1;
      return { data: null, error: dbError };
    });
    assert.equal(outcome.status, "returned_error");
    assert.equal(outcome.error, dbError);
    assert.match(outcome.message, /row-level security/);
    assert.equal(calls, 1);
  });

  await test("P2b: returned_error is preserved even when a failing status is also present", async () => {
    const dbError = { message: "permission denied for table properties", code: "42501" };
    const outcome = await outcomeOf({ status: 403, data: null, error: dbError });
    assert.equal(outcome.status, "returned_error");
    assert.equal(outcome.error, dbError);
    assert.match(outcome.message, /permission denied/);
  });

  await test("P2c: status 0 with a truthy error is unconfirmed, never returned_error or success", async () => {
    let calls = 0;
    const outcome = await runPropertyInsert(async () => {
      calls += 1;
      return { status: 0, error: { message: "fetch failed" } };
    });
    assert.equal(outcome.status, "thrown");
    assert.equal(outcome.message, null);
    assert.equal(calls, 1);
  });

  await test("P3: thrown network rejection is caught, reported, and not retried", async () => {
    let calls = 0;
    const outcome = await runPropertyInsert(async () => {
      calls += 1;
      throw new TypeError("Failed to fetch");
    });
    assert.equal(outcome.status, "thrown");
    assert.equal(outcome.message, "Failed to fetch");
    assert.equal(calls, 1);
  });

  await test("P4: synchronous throw inside the insert thunk is caught as a failure", async () => {
    let calls = 0;
    const outcome = await runPropertyInsert(() => {
      calls += 1;
      throw new Error("client not initialised");
    });
    assert.equal(outcome.status, "thrown");
    assert.equal(outcome.message, "client not initialised");
    assert.equal(calls, 1);
  });

  await test("P5: null, undefined and primitive results are unconfirmed, never success", async () => {
    for (const value of [undefined, null, "ok", 0, 42, true, () => {}]) {
      const outcome = await outcomeOf(value);
      assert.equal(outcome.status, "thrown");
      assert.equal(outcome.message, null);
    }
  });

  await test("P5b: array results are unconfirmed, even when the array has an error property", async () => {
    const withProp = [{ id: "p1" }];
    withProp.error = null;
    for (const value of [[], [{ id: "p1" }], withProp]) {
      const outcome = await outcomeOf(value);
      assert.equal(outcome.status, "thrown");
      assert.equal(outcome.message, null);
    }
  });

  await test("P5c: empty object or object without an error field is unconfirmed", async () => {
    for (const value of [{}, { data: [{ id: "p1" }] }, { status: 201 }]) {
      const outcome = await outcomeOf(value);
      assert.equal(outcome.status, "thrown");
      assert.equal(outcome.message, null);
    }
  });

  await test("P5d: own error set to undefined is unconfirmed", async () => {
    const outcome = await outcomeOf({ error: undefined });
    assert.equal(outcome.status, "thrown");
    assert.equal(outcome.message, null);
  });

  await test("P5e: other falsy error values are unconfirmed", async () => {
    for (const value of [0, "", false, NaN]) {
      const outcome = await outcomeOf({ error: value });
      assert.equal(outcome.status, "thrown", `error ${String(value)} must not succeed`);
      assert.equal(outcome.message, null);
    }
  });

  await test("P5f: inherited error field is unconfirmed", async () => {
    const inheritedNull = Object.create({ error: null });
    const inheritedError = Object.create({ error: { message: "boom" } });
    for (const value of [inheritedNull, inheritedError]) {
      const outcome = await outcomeOf(value);
      assert.equal(outcome.status, "thrown");
      assert.equal(outcome.message, null);
    }
  });

  await test("P6: conflicting or non-2xx status is rejected, confirmed 2xx succeeds", async () => {
    for (const status of [0, 100, 199, 300, 400, 500, -1]) {
      const outcome = await outcomeOf({ error: null, status });
      assert.equal(outcome.status, "thrown", `status ${status} must not succeed`);
      assert.equal(outcome.message, null);
    }
    for (const status of [200, 201, 204, 299]) {
      const outcome = await outcomeOf({ error: null, status });
      assert.equal(outcome.status, "success", `status ${status} should succeed`);
    }
  });

  await test("P7: uncertainty message never implies definitive failure, local persistence or retry", () => {
    assert.equal(
      PROPERTY_SAVE_FAILED_MESSAGE,
      "We couldn’t confirm whether the property was saved. Check your portfolio before trying again."
    );
    assert.match(PROPERTY_SAVE_FAILED_MESSAGE, /couldn’t confirm whether the property was saved/);
    assert.match(PROPERTY_SAVE_FAILED_MESSAGE, /check your portfolio/i);
    assert.equal(PROPERTY_SAVE_FAILED_MESSAGE.includes("saved locally"), false);
    assert.equal(PROPERTY_SAVE_FAILED_MESSAGE.includes("was not saved"), false);
    assert.equal(PROPERTY_SAVE_FAILED_MESSAGE.includes("success"), false);
    assert.equal(/automatically retr/i.test(PROPERTY_SAVE_FAILED_MESSAGE), false);
    assert.equal(/will retr/i.test(PROPERTY_SAVE_FAILED_MESSAGE), false);
  });

  await test("P8: unknown error shapes are normalised safely", () => {
    assert.equal(describeUnknownError(null), null);
    assert.equal(describeUnknownError(undefined), null);
    assert.equal(describeUnknownError({}), null);
    assert.equal(describeUnknownError({ message: "   " }), null);
    assert.equal(describeUnknownError("boom"), "boom");
    assert.equal(describeUnknownError({ message: "  spaced  " }), "spaced");
    assert.equal(describeUnknownError({ message: "x".repeat(400) }).length, 200);
  });

  await test("P9: every rejected result shape attempts the insert exactly once", async () => {
    const rejects = [
      {},
      { data: null },
      { error: undefined },
      { error: 0 },
      { error: null, status: 0 },
      { error: null, status: 500 },
      [],
      null,
      undefined,
      "ok",
    ];
    for (const value of rejects) {
      await outcomeOf(value);
    }
  });

  rmSync(outDir, { recursive: true, force: true });

  const failed = results.filter((entry) => !entry.ok);
  for (const entry of results) {
    console.log(`${entry.ok ? "PASS" : "FAIL"}  ${entry.name}`);
  }
  console.log(`\n${results.length - failed.length}/${results.length} passed`);

  if (failed.length > 0) {
    for (const entry of failed) {
      console.error(`\n${entry.name}\n`, entry.error);
    }
    throw new Error(`${failed.length} portfolio create regression test(s) failed`);
  }
}

run().catch((error) => {
  console.error(error);
  throw error;
});