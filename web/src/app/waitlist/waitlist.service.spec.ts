import { vi } from 'vitest';
import { WaitlistService } from './waitlist.service';

describe('WaitlistService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('posts JSON to the function and maps statuses', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);
    const svc = new WaitlistService();
    expect(await svc.join('a@b.co', '/products')).toBe('ok');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/.netlify/functions/waitlist');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ email: 'a@b.co', website: '', source: '/products' });

    fetchMock.mockResolvedValue({ ok: false, status: 400 });
    expect(await svc.join('x', '/products')).toBe('invalid');
    fetchMock.mockResolvedValue({ ok: false, status: 503 });
    expect(await svc.join('a@b.co', '/products')).toBe('full');
    fetchMock.mockResolvedValue({ ok: false, status: 502 });
    expect(await svc.join('a@b.co', '/products')).toBe('error');
    fetchMock.mockRejectedValue(new Error('offline'));
    expect(await svc.join('a@b.co', '/products')).toBe('error');
  });
});
