import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchWithRetry } from '../../scripts/lib/http.mjs';

const noWait = async () => {};
afterEach(() => vi.unstubAllGlobals());

describe('fetchWithRetry', () => {
  it('retries network errors and 5xx, then succeeds', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(new Response('busy', { status: 503 }))
      .mockResolvedValueOnce(new Response('ok', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const res = await fetchWithRetry('https://example.gov.tw/a.csv', { wait: noWait });
    expect(await res.text()).toBe('ok');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('does not retry a refusal such as 403', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('no', { status: 403 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(fetchWithRetry('https://example.gov.tw/a.csv', { wait: noWait })).rejects.toThrow('HTTP 403');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('gives up after the last attempt with the URL in the message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    await expect(fetchWithRetry('https://example.gov.tw/b.csv', { wait: noWait, attempts: 2 })).rejects.toThrow('fetch failed for https://example.gov.tw/b.csv');
  });
});
