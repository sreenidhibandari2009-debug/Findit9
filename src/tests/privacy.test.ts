import { describe, expect, it } from 'vitest';
import { generateAlias, maskContactInfo } from '../utils/privacy';

describe('Privacy Utilities', () => {
  it('masks email addresses and phone numbers in chat messages', () => {
    const input = 'Call me at +91 98490 11234 or email karthik.reddy@campus.edu right now.';
    const { masked, didMask } = maskContactInfo(input);
    expect(didMask).toBe(true);
    expect(masked).not.toContain('98490');
    expect(masked).not.toContain('karthik.reddy@campus.edu');
    expect(masked).toContain('[hidden for privacy]');
  });

  it('leaves non-PII messages untouched', () => {
    const input = 'I left the wallet at the Library Help Desk at 4pm.';
    const { masked, didMask } = maskContactInfo(input);
    expect(didMask).toBe(false);
    expect(masked).toBe(input);
  });

  it('generates deterministic anonymous aliases when seeded', () => {
    const a = generateAlias('Owner', 'user-123');
    const b = generateAlias('Owner', 'user-123');
    expect(a).toBe(b);
    expect(a).toMatch(/^Owner #[A-Z0-9]{4}$/);
  });
});
