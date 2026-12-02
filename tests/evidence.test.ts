import { describe, expect, it } from 'vitest';
import { Fact } from '../src/lib/evidence';
import { z } from 'astro/zod';

const TextFact = Fact(z.string());
const source = {
  url: 'https://example.com/source',
  title: 'Example source',
  accessed: '2026-12-02',
};

describe('Fact schema', () => {
  it.each(['verified', 'claim', 'community'] as const)('requires a source for %s evidence', (evidence) => {
    expect(TextFact.safeParse({ value: '內容', evidence, sources: [] }).success).toBe(false);
    expect(TextFact.safeParse({ value: '內容', evidence, sources: [source] }).success).toBe(true);
  });

  it('allows an unknown fact with a null value and no sources', () => {
    expect(TextFact.safeParse({ value: null, evidence: 'unknown', sources: [] }).success).toBe(true);
  });

  it('rejects invalid evidence levels and source URLs', () => {
    expect(TextFact.safeParse({ value: '內容', evidence: 'guess', sources: [source] }).success).toBe(false);
    expect(TextFact.safeParse({ value: '內容', evidence: 'verified', sources: [{ ...source, url: 'not-a-url' }] }).success).toBe(false);
  });

  it.each(['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>', 'ftp://example.com/x'])('rejects non-http source URL %s', (url) => {
    expect(TextFact.safeParse({ value: '內容', evidence: 'verified', sources: [{ ...source, url }] }).success).toBe(false);
  });
});
