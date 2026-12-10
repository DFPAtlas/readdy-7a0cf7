import { readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import ts from "typescript";

const here = dirname(fileURLToPath(import.meta.url));
const root = here;
const outDir = mkdtempSync(join(tmpdir(), "lth-recovery-"));

function compile(relativePath) {
  const source = readFileSync(join(root, relativePath), "utf8");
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

compile("authRecovery.ts");
const transactionPath = compile("recoveryTransaction.ts");

const requireCjs = createRequire(import.meta.url);
const recovery = requireCjs(join(outDir, "authRecovery.js"));
const {
  RecoveryController,
  ExchangeCache,
  RECOVERY_DUPLICATE_SUBMIT_ERROR,
} = requireCjs(transactionPath);

const {
  RECOVERY_LINK_ERROR,
  RECOVERY_EXCHANGE_ERROR,
  RECOVERY_SESSION_ERROR,
  RECOVERY_GRANT_TTL_MS,
  parseRecoveryLink,
  isProvenRecoveryExchange,
  grantMatchesSession,
  fragmentCorrelatesWithSession,
} = recovery;

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function deferred() {
  let resolvePromise;
  let rejectPromise;
  const promise = new Promise((resolve, reject) => {
    resolvePromise = resolve;
    rejectPromise = reject;
  });
  return { promise, resolve: resolvePromise, reject: rejectPromise };
}

const VALID_SESSION = { access_token: "tok", user: { id: "u1" } };

function harness(overrides = {}) {
  const calls = { exchange: 0, updatePassword: 0, getSession: 0 };
  const behaviour = {
    exchange:
      overrides.exchange ||
      (async () => ({
        ok: true,
        redirectType: "PASSWORD_RECOVERY",
        userId: "u1",
        accessToken: "tok",
      })),
    getSession:
      overrides.getSession ||
      (async () => ({ session: VALID_SESSION, error: null })),
    awaitImplicit: overrides.awaitImplicit || (async () => null),
    updatePassword: overrides.updatePassword || (async () => ({ error: null })),
  };

  const controller = new RecoveryController({
    exchange: (code) => {
      calls.exchange += 1;
      return behaviour.exchange(code);
    },
    awaitImplicit: (link, isLive) => behaviour.awaitImplicit(link, isLive),
    getSession: () => {
      calls.getSession += 1;
      return behaviour.getSession();
    },
    updatePassword: (password) => {
      calls.updatePassword += 1;
      return behaviour.updatePassword(password);
    },
    discardExchangeCache: overrides.discardExchangeCache,
    now: overrides.now,
  });

  return { controller, calls, behaviour };
}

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

async function run() {
  await test("R01-a: deferred exchange, SIGNED_OUT, then resolve stays invalid with zero password updates", async () => {
    const gate = deferred();
    const { controller, calls } = harness({ exchange: () => gate.promise });
    const started = controller.start({ kind: "pkce", code: "c1" });
    await flush();
    assert.equal(controller.getState(), "checking");

    controller.handleAuthEvent("SIGNED_OUT", null);
    assert.equal(controller.getState(), "invalid");
    assert.equal(controller.getError(), RECOVERY_SESSION_ERROR);

    gate.resolve({
      ok: true,
      redirectType: "PASSWORD_RECOVERY",
      userId: "u1",
      accessToken: "tok",
    });
    await started;
    await flush();

    assert.equal(controller.getState(), "invalid");
    assert.notEqual(controller.getState(), "ready");

    const result = await controller.updatePassword("correct-horse-battery");
    assert.equal(result.ok, false);
    assert.equal(calls.updatePassword, 0);
  });

  await test("R01-b: deferred exchange, session replacement, then resolve stays invalid", async () => {
    const gate = deferred();
    const { controller, calls } = harness({
      exchange: () => gate.promise,
      getSession: async () => ({
        session: { access_token: "other-token", user: { id: "u2" } },
        error: null,
      }),
    });
    const started = controller.start({ kind: "pkce", code: "c2" });
    gate.resolve({
      ok: true,
      redirectType: "PASSWORD_RECOVERY",
      userId: "u1",
      accessToken: "tok",
    });
    await started;

    assert.equal(controller.getState(), "invalid");
    const result = await controller.updatePassword("correct-horse-battery");
    assert.equal(result.ok, false);
    assert.equal(calls.updatePassword, 0);
  });

  await test("R01-c: stale grant and shared promise reuse across remount stays invalid", async () => {
    const shared = deferred();
    const first = harness({ exchange: () => shared.promise });
    const firstRun = first.controller.start({ kind: "pkce", code: "c3" });
    shared.resolve({
      ok: true,
      redirectType: "PASSWORD_RECOVERY",
      userId: "u1",
      accessToken: "tok",
    });
    await firstRun;
    assert.equal(first.controller.getState(), "ready");

    first.controller.cancel();

    const second = harness({ exchange: () => shared.promise });
    second.behaviour.getSession = async () => ({ session: null, error: null });
    await second.controller.start({ kind: "pkce", code: "c3" });

    assert.equal(second.controller.getState(), "invalid");
    const result = await second.controller.updatePassword("correct-horse-battery");
    assert.equal(result.ok, false);
    assert.equal(second.calls.updatePassword, 0);
  });

  await test("R01-d: signout during verifyBeforeUpdate yields false and zero password updates", async () => {
    const { controller, calls, behaviour } = harness();
    await controller.start({ kind: "pkce", code: "c4" });
    assert.equal(controller.getState(), "ready");

    const gate = deferred();
    behaviour.getSession = () => gate.promise;

    const verifying = controller.verifyBeforeUpdate();
    await flush();
    controller.handleAuthEvent("SIGNED_OUT", null);
    gate.resolve({ session: VALID_SESSION, error: null });

    assert.equal(await verifying, false);
    assert.equal(controller.getState(), "invalid");

    const result = await controller.updatePassword("correct-horse-battery");
    assert.equal(result.ok, false);
    assert.equal(calls.updatePassword, 0);
  });

  await test("R01-e: stale async error after signout cannot change terminal state", async () => {
    const gate = deferred();
    const { controller } = harness({ exchange: () => gate.promise });
    const started = controller.start({ kind: "pkce", code: "c5" });
    controller.handleAuthEvent("SIGNED_OUT", null);
    gate.reject(new Error("network"));
    await started;
    await flush();
    assert.equal(controller.getState(), "invalid");
    assert.equal(controller.getError(), RECOVERY_SESSION_ERROR);
  });

  await test("R01-f: grant expiry invalidates authorization", async () => {
    let clock = 1000;
    const { controller, calls } = harness({ now: () => clock });
    await controller.start({ kind: "pkce", code: "c6" });
    assert.equal(controller.getState(), "ready");

    clock += RECOVERY_GRANT_TTL_MS + 1;
    assert.equal(await controller.verifyBeforeUpdate(), false);
    assert.equal(controller.getState(), "invalid");
    assert.equal(calls.updatePassword, 0);
  });

  await test("R01-g: valid PKCE recovery reaches ready and updates exactly once", async () => {
    const { controller, calls } = harness();
    await controller.start({ kind: "pkce", code: "c7" });
    assert.equal(controller.getState(), "ready");

    const result = await controller.updatePassword("correct-horse-battery");
    assert.equal(result.ok, true);
    assert.equal(calls.updatePassword, 1);

    controller.complete();
    assert.equal(controller.getState(), "complete");
    assert.equal(await controller.verifyBeforeUpdate(), false);
    assert.equal(controller.getState(), "complete");
    assert.equal(calls.updatePassword, 1);
  });

  await test("R01-h: unproven exchange redirect type is rejected", async () => {
    const { controller, calls } = harness({
      exchange: async () => ({
        ok: true,
        redirectType: "SIGNED_IN",
        userId: "u1",
        accessToken: "tok",
      }),
    });
    await controller.start({ kind: "pkce", code: "c8" });
    assert.equal(controller.getState(), "invalid");
    assert.equal(controller.getError(), RECOVERY_EXCHANGE_ERROR);
    assert.equal(await controller.verifyBeforeUpdate(), false);
    assert.equal(calls.updatePassword, 0);
  });

  await test("R01-i: missing or error link evidence is rejected without any exchange", async () => {
    const none = harness();
    await none.controller.start({ kind: "none" });
    assert.equal(none.controller.getState(), "invalid");
    assert.equal(none.controller.getError(), RECOVERY_LINK_ERROR);
    assert.equal(none.calls.exchange, 0);

    const errored = harness();
    await errored.controller.start({ kind: "error" });
    assert.equal(errored.controller.getState(), "invalid");
    assert.equal(errored.calls.exchange, 0);

    const failed = harness({ exchange: async () => ({ ok: false }) });
    await failed.controller.start({ kind: "pkce", code: "c9" });
    assert.equal(failed.controller.getState(), "invalid");
    assert.equal(failed.controller.getError(), RECOVERY_EXCHANGE_ERROR);
  });

  await test("R01-j: duplicate submission is blocked and only one update runs", async () => {
    const gate = deferred();
    const { controller, calls } = harness({ updatePassword: () => gate.promise });
    await controller.start({ kind: "pkce", code: "c10" });
    assert.equal(controller.getState(), "ready");

    const first = controller.updatePassword("correct-horse-battery");
    await flush();
    const second = await controller.updatePassword("correct-horse-battery");
    assert.equal(second.ok, false);
    assert.equal(second.message, RECOVERY_DUPLICATE_SUBMIT_ERROR);
    assert.equal(calls.updatePassword, 1);

    gate.resolve({ error: null });
    assert.equal((await first).ok, true);
  });

  await test("R01-k: same-user token replacement cannot inherit a recovery grant", async () => {
    const { controller, behaviour, calls } = harness();
    await controller.start({ kind: "pkce", code: "c11" });
    assert.equal(controller.getState(), "ready");
    controller.handleAuthEvent("TOKEN_REFRESHED", VALID_SESSION);
    assert.equal(await controller.verifyBeforeUpdate(), true);

    controller.handleAuthEvent("TOKEN_REFRESHED", {
      access_token: "tok-other-session",
      user: { id: "u1" },
    });
    behaviour.getSession = async () => ({
      session: { access_token: "tok-other-session", user: { id: "u1" } },
      error: null,
    });
    assert.equal(await controller.verifyBeforeUpdate(), false);
    assert.equal(controller.getState(), "invalid");
    assert.equal(controller.getError(), RECOVERY_SESSION_ERROR);
    assert.equal((await controller.updatePassword("correct-horse-battery")).ok, false);
    assert.equal(calls.updatePassword, 0);
  });

  await test("R01-l: correlated implicit recovery authorises, late grant after signout does not", async () => {
    const good = harness({
      now: () => 0,
      awaitImplicit: async () => ({ userId: "u1", accessToken: "tok", createdAt: 0 }),
    });
    await good.controller.start({
      kind: "implicit",
      accessToken: "tok",
      refreshToken: "rt",
    });
    assert.equal(good.controller.getState(), "ready");

    const gate = deferred();
    const stale = harness({ awaitImplicit: () => gate.promise });
    const started = stale.controller.start({
      kind: "implicit",
      accessToken: "tok",
      refreshToken: "rt",
    });
    await flush();
    stale.controller.handleAuthEvent("SIGNED_OUT", null);
    gate.resolve({ userId: "u1", accessToken: "tok", createdAt: 0 });
    await started;
    assert.equal(stale.controller.getState(), "invalid");
    assert.equal(stale.calls.updatePassword, 0);
  });

  await test("R01-m: link parsing and session correlation helpers reject forged or malformed evidence", async () => {
    assert.deepEqual(parseRecoveryLink("", ""), { kind: "none" });
    assert.deepEqual(parseRecoveryLink("?code=abc123", ""), {
      kind: "pkce",
      code: "abc123",
    });
    assert.deepEqual(parseRecoveryLink("?code=", ""), { kind: "error" });
    assert.deepEqual(parseRecoveryLink("?type=recovery", ""), { kind: "error" });
    assert.deepEqual(parseRecoveryLink("?error=access_denied", ""), { kind: "error" });
    assert.deepEqual(
      parseRecoveryLink("", "#access_token=at&refresh_token=rt&type=recovery"),
      { kind: "implicit", accessToken: "at", refreshToken: "rt" }
    );
    assert.deepEqual(parseRecoveryLink("", "#access_token=at&refresh_token=rt"), {
      kind: "error",
    });
    assert.deepEqual(parseRecoveryLink("?code=bad code!", ""), { kind: "error" });
    assert.deepEqual(parseRecoveryLink(`?code=${"a".repeat(2049)}`, ""), {
      kind: "error",
    });

    assert.equal(isProvenRecoveryExchange("PASSWORD_RECOVERY"), true);
    assert.equal(isProvenRecoveryExchange("SIGNED_IN"), false);
    assert.equal(isProvenRecoveryExchange(null), false);

    const link = { kind: "implicit", accessToken: "at", refreshToken: "rt" };
    assert.equal(fragmentCorrelatesWithSession(link, "at", "u1"), true);
    assert.equal(fragmentCorrelatesWithSession(link, "other", "u1"), false);
    assert.equal(fragmentCorrelatesWithSession(link, null, "u1"), false);

    const grant = { userId: "u1", accessToken: "tok", createdAt: 0 };
    assert.equal(grantMatchesSession(grant, VALID_SESSION, 0), true);
    assert.equal(grantMatchesSession(grant, null, 0), false);
    assert.equal(
      grantMatchesSession(grant, { access_token: "tok", user: { id: "u2" } }, 0),
      false
    );
    assert.equal(
      grantMatchesSession(grant, VALID_SESSION, RECOVERY_GRANT_TTL_MS + 1),
      false
    );
  });

  await test("R01-n: exchange cache deduplicates concurrent identical codes and clears on demand", async () => {
    let calls = 0;
    const cache = new ExchangeCache(async () => {
      calls += 1;
      return {
        ok: true,
        redirectType: "PASSWORD_RECOVERY",
        userId: "u1",
        accessToken: "tok",
      };
    });

    const a = cache.get("dup");
    const b = cache.get("dup");
    assert.equal(a, b);
    await Promise.all([a, b]);
    assert.equal(calls, 1);

    await cache.get("dup");
    assert.equal(calls, 2, "settled exchange results must not be reused");
    cache.clear();
    await cache.get("dup");
    assert.equal(calls, 3);
  });

  await test("R01-o: successful update consumes the grant without page cooperation", async () => {
    const { controller, calls } = harness();
    await controller.start({ kind: "pkce", code: "once" });
    assert.equal((await controller.updatePassword("correct-horse-battery")).ok, true);
    assert.equal(controller.getState(), "complete");
    assert.equal((await controller.updatePassword("correct-horse-battery")).ok, false);
    assert.equal(calls.updatePassword, 1);
  });

  await test("R01-p: starting a new transaction revokes the previous ready grant", async () => {
    const { controller, behaviour, calls } = harness();
    await controller.start({ kind: "pkce", code: "old" });
    const gate = deferred();
    behaviour.exchange = () => gate.promise;
    const next = controller.start({ kind: "pkce", code: "new" });
    assert.equal(controller.getState(), "checking");
    assert.equal((await controller.updatePassword("correct-horse-battery")).ok, false);
    gate.resolve({ ok: false });
    await next;
    assert.equal(controller.getState(), "invalid");
    assert.equal(calls.updatePassword, 0);
  });

  await test("R01-q: expired or mismatched implicit grant cannot become ready", async () => {
    const link = { kind: "implicit", accessToken: "tok", refreshToken: "rt" };
    const expired = harness({
      now: () => RECOVERY_GRANT_TTL_MS + 1,
      awaitImplicit: async () => ({ userId: "u1", accessToken: "tok", createdAt: 0 }),
    });
    await expired.controller.start(link);
    assert.equal(expired.controller.getState(), "invalid");
    const mismatch = harness({
      now: () => 0,
      awaitImplicit: async () => ({ userId: "u1", accessToken: "other", createdAt: 0 }),
    });
    await mismatch.controller.start(link);
    assert.equal(mismatch.controller.getState(), "invalid");
  });

  await test("R01-r: signout during actual submit verification blocks update", async () => {
    const { controller, behaviour, calls } = harness();
    await controller.start({ kind: "pkce", code: "submit" });
    const gate = deferred();
    behaviour.getSession = () => gate.promise;
    const submitting = controller.updatePassword("correct-horse-battery");
    controller.handleAuthEvent("SIGNED_OUT", null);
    gate.resolve({ session: VALID_SESSION, error: null });
    assert.equal((await submitting).ok, false);
    assert.equal(calls.updatePassword, 0);
  });

  await test("R01-s: rejected session verification fails closed", async () => {
    const { controller, behaviour, calls } = harness();
    await controller.start({ kind: "pkce", code: "reject" });
    behaviour.getSession = async () => { throw new Error("network"); };
    assert.equal((await controller.updatePassword("correct-horse-battery")).ok, false);
    assert.equal(controller.getState(), "invalid");
    assert.equal(calls.updatePassword, 0);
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
    throw new Error(`${failed.length} recovery regression test(s) failed`);
  }
}

run().catch((error) => {
  console.error(error);
  throw error;
});