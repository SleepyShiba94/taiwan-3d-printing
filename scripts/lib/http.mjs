// Shared polite-HTTP helpers for data scripts.

export const USER_AGENT = 'TW3DPInfoBot/1.0 (+https://sleepyshiba94.github.io/taiwan-3d-printing/about/)';

/**
 * Minimal robots.txt evaluation for our user agent: honours the most specific matching group
 * (our bot name, else '*') and longest-match Allow/Disallow with '*' and '$' wildcards.
 */
export function robotsAllows(robotsTxt, pathname, agent = 'TW3DPInfoBot') {
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (const rawLine of String(robotsTxt ?? '').split(/\r?\n/)) {
    const line = rawLine.replace(/#.*/, '').trim();
    if (!line) continue;
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (key === 'user-agent') {
      if (!lastWasAgent) { current = { agents: [], rules: [] }; groups.push(current); }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if ((key === 'allow' || key === 'disallow') && current) {
      current.rules.push({ allow: key === 'allow', pattern: value });
      lastWasAgent = false;
    } else {
      lastWasAgent = false;
    }
  }
  const me = agent.toLowerCase();
  const group = groups.find((g) => g.agents.some((a) => a !== '*' && me.includes(a)))
    ?? groups.find((g) => g.agents.includes('*'));
  if (!group) return true;
  let best = null;
  for (const rule of group.rules) {
    if (!rule.pattern) continue; // empty Disallow = allow all
    const re = new RegExp(`^${rule.pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\\\$$/, '$').replace(/\*/g, '.*')}`);
    if (re.test(pathname) && (!best || rule.pattern.length > best.pattern.length || (rule.pattern.length === best.pattern.length && rule.allow))) {
      best = rule;
    }
  }
  return best ? best.allow : true;
}

const lastHit = new Map();
/** Waits so that requests to the same host are at least `gapMs` apart. */
export async function politeWait(host, gapMs = 3000) {
  const last = lastHit.get(host) ?? 0;
  const wait = last + gapMs - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastHit.set(host, Date.now());
}

export async function getText(url, { timeoutMs = 20_000, accept = 'text/html,application/json' } = {}) {
  const host = new URL(url).host;
  await politeWait(host);
  const res = await fetch(url, {
    headers: { 'user-agent': USER_AGENT, accept },
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  const body = await res.text();
  return { status: res.status, ok: res.ok, body, finalUrl: res.url };
}

/**
 * fetch() with a few retries for network errors and 5xx/429 (government hosts drop connections now and then).
 * 4xx other than 429 fail immediately: retrying a refusal is not polite and will not help.
 */
export async function fetchWithRetry(url, { timeoutMs = 60_000, attempts = 3, headers = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    if (i > 0) await wait(5_000 * 2 ** (i - 1));
    try {
      const res = await fetch(url, { headers: { 'user-agent': USER_AGENT, ...headers }, redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) return res;
      lastError = new Error(`HTTP ${res.status} for ${url}`);
      if (res.status < 500 && res.status !== 429) throw lastError;
    } catch (err) {
      if (err === lastError) throw err;
      lastError = new Error(`${err.message} for ${url}`);
    }
  }
  throw lastError;
}
