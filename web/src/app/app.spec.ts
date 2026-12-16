import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { TitleStrategy } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { PageTitleStrategy } from './page-title.strategy';

async function setup() {
  await TestBed.configureTestingModule({
    imports: [App],
    providers: [provideRouter(routes), { provide: TitleStrategy, useClass: PageTitleStrategy }],
  }).compileComponents();
  const fixture = TestBed.createComponent(App);
  const router = TestBed.inject(Router);
  const go = async (url: string) => {
    await router.navigateByUrl(url);
    await fixture.whenStable();
    fixture.detectChanges();
  };
  return { fixture, router, go, el: fixture.nativeElement as HTMLElement };
}

describe('App navigation', () => {
  it('marks the current section with aria-current and the active class', async () => {
    const { go, el } = await setup();
    await go('/about');
    const current = el.querySelectorAll('nav a[aria-current="page"]');
    expect(current.length).toBe(1);
    expect(current[0].textContent?.trim()).toBe('About');
    expect(current[0].classList.contains('active')).toBe(true);
  });

  it('marks no section current on the home page', async () => {
    const { go, el } = await setup();
    await go('/');
    expect(el.querySelectorAll('nav a[aria-current="page"]').length).toBe(0);
  });

  it('shows the logo and name as a link home', async () => {
    const { go, el } = await setup();
    await go('/');
    const brand = el.querySelector('a.brand')!;
    expect(brand.getAttribute('href')).toBe('/');
    expect(brand.textContent).toContain('Synthecene');
    expect(brand.querySelector('img')?.getAttribute('alt')).toBe('');
  });

  it('moves focus to the new page heading after a route change', async () => {
    const { go } = await setup();
    await go('/');
    await go('/about');
    await new Promise((r) => setTimeout(r, 20));
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent).toBe('About');
  });

  it('leaves focus alone on the first navigation', async () => {
    const { go } = await setup();
    await go('/about');
    await new Promise((r) => setTimeout(r, 20));
    expect(document.activeElement?.tagName).not.toBe('H1');
  });

  it('leaves focus alone when only the query or the fragment changes', async () => {
    const { go, el } = await setup();
    await go('/about');
    const brand = el.querySelector<HTMLElement>('a.brand')!;
    brand.focus();
    await go('/about?x=1');
    await go('/about?x=1#top');
    await new Promise((r) => setTimeout(r, 20));
    expect(document.activeElement).toBe(brand);
  });

  it('does not move focus after the page is destroyed', async () => {
    const { go, fixture } = await setup();
    await go('/');
    await go('/about');
    const lookup = vi.spyOn(document, 'querySelector');
    try {
      fixture.destroy();
      await new Promise((r) => setTimeout(r, 20));
      expect(lookup).not.toHaveBeenCalledWith('main h1');
    } finally {
      lookup.mockRestore(); // also when the assertion fails, so the spy never reaches the next test
    }
  });
});

describe('page metadata', () => {
  it('gives every route a title and a description, and applies them', async () => {
    const { go } = await setup();
    const title = TestBed.inject(Title);
    const meta = TestBed.inject(Meta);
    const expected: Record<string, string> = {
      '/': 'Synthecene',
      '/about': 'About · Synthecene',
      '/products': 'Products · Synthecene',
      '/contact': 'Contact · Synthecene',
      '/nowhere': 'Page not found · Synthecene',
    };
    for (const [url, t] of Object.entries(expected)) {
      await go(url);
      expect(title.getTitle(), url).toBe(t);
      expect(meta.getTag('name="description"')?.content.length, url).toBeGreaterThan(10);
    }
  });

  it('marks the not-found view noindex and clears it when leaving', async () => {
    const { go } = await setup();
    const meta = TestBed.inject(Meta);
    await go('/nowhere');
    expect(meta.getTag('name="robots"')?.content).toBe('noindex');
    await go('/about');
    expect(meta.getTag('name="robots"')).toBeNull();
  });

  it('lets the pages render their content', async () => {
    const { go, el } = await setup();
    await go('/contact');
    expect(el.querySelector('table.facts th[scope="row"]')?.textContent).toBe('General contact');
    expect(el.querySelector('table.facts a[href="mailto:info@synthecene.ai"]')).not.toBeNull();
    expect(el.querySelector('h1')?.classList.contains('sr-only')).toBe(true);
    await go('/products');
    expect(el.querySelector('h1')?.textContent).toBe('Products');
    expect(el.querySelector('h1')?.classList.contains('sr-only')).toBe(true);
    expect(el.querySelector('main')?.textContent).toContain('Coming soon');
    expect(el.querySelector('app-waitlist-form')).not.toBeNull();
    await go('/products/synthdeck');
    expect(el.querySelector('h1')?.textContent).toBe('Page not found');
    await go('/');
    expect(el.querySelector('main a[href="/products"]')?.textContent).toContain('See our products');
  });
});
