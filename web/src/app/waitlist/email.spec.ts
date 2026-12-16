import { isValidEmail, normalizeEmail } from './email';

describe('email', () => {
  it('accepts ordinary addresses and normalizes case and spaces', () => {
    expect(isValidEmail('a@b.co')).toBe(true);
    expect(isValidEmail('  Jane.Doe+news@Example.COM ')).toBe(true);
    expect(normalizeEmail('  Jane@Example.com ')).toBe('jane@example.com');
  });

  it('rejects malformed addresses', () => {
    for (const bad of ['', 'a@b', 'a@@b.co', 'a b@c.co', 'a@b.c', 'a@b.co\nbcc@x.co', 'a'.repeat(250) + '@b.co']) {
      expect(isValidEmail(bad), JSON.stringify(bad)).toBe(false);
    }
  });

  it('rejects a spreadsheet formula posing as an address', () => {
    expect(isValidEmail('=HYPERLINK("http://x")@evil.example')).toBe(false);
    expect(isValidEmail('+cmd@evil.example')).toBe(false);
  });
});
