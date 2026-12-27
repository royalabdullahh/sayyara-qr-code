import { describe, it, expect } from 'vitest';
import { isInternalPath } from './internal-path';

/**
 * The redirect target check.
 *
 * This is the one piece of the login flow that takes a value from the query
 * string and turns it into a navigation, so it is the piece an attacker
 * would use to bounce someone from our login screen to their own.
 */
describe('isInternalPath', () => {
  it('accepts a path on this site', () => {
    expect(isInternalPath('/ar/account')).toBe(true);
    expect(isInternalPath('/ar/account/tags/ABC123')).toBe(true);
    expect(isInternalPath('/en/shop?category=car')).toBe(true);
  });

  it('refuses an absolute URL', () => {
    expect(isInternalPath('https://evil.example/steal')).toBe(false);
    expect(isInternalPath('http://evil.example')).toBe(false);
  });

  it('refuses a protocol-relative URL', () => {
    // A browser treats //evil.example as absolute, which is exactly the
    // trick this check exists to stop.
    expect(isInternalPath('//evil.example/steal')).toBe(false);
  });

  it('refuses a backslash, which some parsers read as a slash', () => {
    expect(isInternalPath('/\\evil.example')).toBe(false);
    expect(isInternalPath('\\\\evil.example')).toBe(false);
  });

  it('refuses a scheme hidden after a leading slash', () => {
    expect(isInternalPath('/javascript:alert(1)')).toBe(false);
    expect(isInternalPath('/data:text/html,x')).toBe(false);
  });

  it('refuses anything that is not a path', () => {
    expect(isInternalPath('')).toBe(false);
    expect(isInternalPath('account')).toBe(false);
    expect(isInternalPath('javascript:alert(1)')).toBe(false);
  });
});
