import { TestBed } from '@angular/core/testing';
import { About } from './about';

describe('About', () => {
  it('shows the two sections as a table with row headers', () => {
    const f = TestBed.createComponent(About);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const heads = [...el.querySelectorAll('tbody th[scope="row"]')].map((e) => e.textContent?.trim());
    expect(heads).toEqual(['What we are for', 'The company']);
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.querySelector('h1')?.classList.contains('sr-only')).toBe(true);
    expect(el.querySelector('td')?.textContent).toContain('We believe that AI');
    expect(el.textContent).toContain('Synthecene LLC was founded in 2026.');
  });
});
