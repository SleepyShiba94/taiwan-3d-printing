import { describe, expect, it } from 'vitest';
import { href } from '../src/lib/url';

describe('href', () => {
  it('prefixes the configured base path without double slashes', () => {
    expect(href('/filaments/', '/taiwan-3d-printing/')).toBe('/taiwan-3d-printing/filaments/');
    expect(href('filaments/', '/taiwan-3d-printing')).toBe('/taiwan-3d-printing/filaments/');
  });

  it('does not prefix a path twice', () => {
    expect(href('/taiwan-3d-printing/about/', '/taiwan-3d-printing/')).toBe('/taiwan-3d-printing/about/');
  });

  it('returns the base for the site root', () => {
    expect(href('/', '/taiwan-3d-printing/')).toBe('/taiwan-3d-printing/');
    expect(href('/', '/')).toBe('/');
    expect(href('/reviews/', '/')).toBe('/reviews/');
  });

  it('leaves external URLs and fragments unchanged', () => {
    expect(href('https://example.com', '/taiwan-3d-printing/')).toBe('https://example.com');
    expect(href('#main', '/taiwan-3d-printing/')).toBe('#main');
  });
});
