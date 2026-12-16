// ta-provider-chain-v1: hardened provider chain for /api/chat.
//
// Rules (Teva's 2026-12-16 23:58 «المزوّدات مشغولة» drop):
// - A hard stop (429 rate-limit, 401/403 auth, 404 model-gone) on a provider
//   moves to the NEXT provider immediately; the stopped provider is never
//   retried within the same pass.
// - Transient failures (5xx, 408, network, timeout, empty content) get ONE
//   retry on the same provider after exponential backoff with jitter, then
//   the chain moves on.
// - If every provider fails in pass 1, the chain waits ~8s and runs ONE
//   more pass (fresh stopped-set: a rate window may have cleared) before
//   the caller may surface a busy error. An overall deadline can cut the
//   second pass short.
// - The chain order ends with a fast last-resort provider so something
//   almost always answers.
// - Streaming: chunks are buffered until the first real text arrives; only
//   then does the caller commit (writeHead). A provider that dies before
//   commit falls through to the next with zero duplicated text; a provider
//   that dies after commit ends the stream with the text already sent.
//
// Pure and injectable (sleep/rng/providers) so tests can mock every path.
// Never logs or returns key values.

export const PROVIDER_CHAIN_MARKER = "ta-provider-chain-v1";

export const BUSY_ERROR = "المزوّدات مشغولة لحظيًا — دوس «إعادة المحاولة» وهبعت نفس رسالتك من غير ما تعيد كتابتها.";

export function backoffMs(attempt, rng = Math.random) {
  const base = Math.min(4000, 400 * 2 ** Math.max(0, attempt));
  return base + Math.floor(rng() * 250);
}

// status 0 = network/timeout (no HTTP response).
export function classifyFailure(status = 0, { empty = false } = {}) {
  if (status === 429) return "hard"; // rate-limit stop: next provider, no retry this pass
  if (status === 401 || status === 403 || status === 404) return "hard";
  if (empty) return "transient";
  if (status === 0 || status === 408 || status >= 500) return "transient";
  return "transient";
}

const realSleep = (ms) => new Promise((r) => setTimeout(r, ms));

// providers: [{ id, attempt: async () => ({ ok, status, text }) }]
// attempt() may throw (network) — treated as status 0 transient.
export async function runChain({
  providers,
  passes = 2,
  interPassMs = 8000,
  maxAttemptsPerProvider = 2,
  sleep = realSleep,
  rng = Math.random,
  deadlineAt = Infinity,
  now = Date.now,
} = {}) {
  const attempts = [];
  for (let pass = 1; pass <= passes; pass++) {
    if (pass > 1) {
      if (now() + interPassMs > deadlineAt) break;
      await sleep(interPassMs);
    }
    const stopped = new Set(); // per-pass hard stops
    for (const p of providers) {
      if (stopped.has(p.id)) continue;
      for (let a = 0; a < maxAttemptsPerProvider; a++) {
        if (now() > deadlineAt) return { ok: false, busy: true, attempts, deadline: true };
        let res;
        try {
          res = await p.attempt();
        } catch (e) {
          res = { ok: false, status: 0, text: "", error: e };
        }
        const text = res && typeof res.text === "string" ? res.text : "";
        const ok = !!(res && res.ok && text.trim());
        attempts.push({ pass, provider: p.id, attempt: a + 1, status: (res && res.status) || 0, ok });
        if (ok) return { ok: true, text, provider: p.id, pass, attempts };
        const kind = classifyFailure((res && res.status) || 0, { empty: !!(res && res.ok && !text.trim()) });
        if (kind === "hard") { stopped.add(p.id); break; }
        if (a < maxAttemptsPerProvider - 1) await sleep(backoffMs(a, rng));
      }
    }
  }
  return { ok: false, busy: true, attempts };
}

// Streaming variant.
// providers: [{ id, open: async () => ({ ok, status, chunks }) }]
//   chunks: async iterable yielding text strings. open() may throw.
// onCommit(): called once, right before the first forwarded chunk.
// onChunk(text): forwarded text, in order, never duplicated.
// Returns { ok, text, provider, pass, partial, attempts } — partial=true
// means the winning provider died after commit; text holds what was sent.
export async function runStreamChain({
  providers,
  onCommit = () => {},
  onChunk = () => {},
  passes = 2,
  interPassMs = 8000,
  sleep = realSleep,
  rng = Math.random,
  deadlineAt = Infinity,
  now = Date.now,
} = {}) {
  const attempts = [];
  for (let pass = 1; pass <= passes; pass++) {
    if (pass > 1) {
      if (now() + interPassMs > deadlineAt) break;
      await sleep(interPassMs);
    }
    const stopped = new Set();
    for (const p of providers) {
      if (stopped.has(p.id)) continue;
      if (now() > deadlineAt) return { ok: false, busy: true, text: "", attempts, deadline: true };
      let opened;
      try {
        opened = await p.open();
      } catch (e) {
        opened = { ok: false, status: 0, error: e };
      }
      if (!opened || !opened.ok || !opened.chunks) {
        const status = (opened && opened.status) || 0;
        attempts.push({ pass, provider: p.id, status, ok: false, phase: "open" });
        if (classifyFailure(status) === "hard") stopped.add(p.id);
        else await sleep(backoffMs(0, rng));
        continue;
      }
      let committed = false;
      let text = "";
      let failed = false;
      let failStatus = 0;
      try {
        for await (const chunk of opened.chunks) {
          const c = typeof chunk === "string" ? chunk : "";
          if (!c) continue;
          if (!committed) { committed = true; onCommit(); }
          text += c;
          onChunk(c);
        }
      } catch (e) {
        failed = true;
        failStatus = (e && e.status) || 0;
      }
      attempts.push({ pass, provider: p.id, status: failStatus, ok: committed && !failed, phase: committed ? "stream" : "empty" });
      if (committed) {
        // Text already reached the user: end cleanly, never append a
        // second provider's answer on top of it.
        return { ok: true, text, provider: p.id, pass, partial: failed, attempts };
      }
      // Nothing sent yet: fall through to the next provider, no duplication.
      if (classifyFailure(failStatus, { empty: !failed }) === "hard") stopped.add(p.id);
      else await sleep(backoffMs(0, rng));
    }
  }
  return { ok: false, busy: true, text: "", attempts };
}
