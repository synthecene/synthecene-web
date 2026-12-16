import { TestBed, ComponentFixture } from '@angular/core/testing';
import { vi } from 'vitest';
import { WaitlistForm } from './waitlist-form';
import { WaitlistResult, WaitlistService } from './waitlist.service';

describe('WaitlistForm', () => {
  let join: ReturnType<typeof vi.fn<(email: string, source: string, website?: string) => Promise<WaitlistResult>>>;
  let fixture: ComponentFixture<WaitlistForm>;
  let el: HTMLElement;

  const input = () => el.querySelector<HTMLInputElement>('input[type=email]')!;
  const button = () => el.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const status = () => el.querySelector('[role=status]')!;
  async function type(value: string) {
    input().value = value;
    input().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }
  async function submit() {
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    join = vi.fn<(email: string, source: string, website?: string) => Promise<WaitlistResult>>();
    await TestBed.configureTestingModule({
      imports: [WaitlistForm],
      providers: [{ provide: WaitlistService, useValue: { join } }],
    }).compileComponents();
    fixture = TestBed.createComponent(WaitlistForm);
    fixture.componentRef.setInput('source', '/products');
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('has a visible label, autocomplete and the privacy line', () => {
    expect(el.querySelector('mat-label')?.textContent).toContain('Email');
    expect(input().getAttribute('autocomplete')).toBe('email');
    expect(el.textContent).toContain('We store your email, the time and the page you signed up from');
  });

  it('shows an invalid email as aria-invalid with a linked message and does not call the service', async () => {
    await type('not-an-email');
    await submit();
    expect(join).not.toHaveBeenCalled();
    expect(input().getAttribute('aria-invalid')).toBe('true');
    const ids = (input().getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids.some((id) => document.getElementById(id)?.textContent?.includes('valid email'))).toBe(true);
  });

  it('sends a normalized email, clears the field and announces success', async () => {
    join.mockResolvedValue('ok');
    await type('  Jane@Example.com ');
    await submit();
    expect(join).toHaveBeenCalledWith('jane@example.com', '/products', '');
    expect(input().value).toBe('');
    expect(status().textContent).toContain('Thanks, you are on the list.');
    expect(status().getAttribute('aria-live')).toBe('polite');
  });

  it('disables the button while sending', async () => {
    let finish!: (r: WaitlistResult) => void;
    join.mockReturnValue(new Promise<WaitlistResult>((r) => (finish = r)));
    await type('a@b.co');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(button().disabled).toBe(true);
    expect(button().textContent).toContain('Sending');
    finish('ok');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(button().disabled).toBe(false);
  });

  it('shows the retry text with the mail address when the service fails', async () => {
    join.mockResolvedValue('error');
    await type('a@b.co');
    await submit();
    expect(status().textContent).toContain('Something went wrong. Please try again');
    expect(status().querySelector('a')?.getAttribute('href')).toBe('mailto:info@synthecene.ai');
    expect(input().value).toBe('a@b.co');
  });

  it('shows the invalid message when the server refuses the email', async () => {
    join.mockResolvedValue('invalid');
    await type('a@b.co');
    await submit();
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('says the list is full, with the mail address, and keeps the typed email', async () => {
    join.mockResolvedValue('full');
    await type('a@b.co');
    await submit();
    expect(status().textContent).toContain('The waitlist is full for now');
    expect(status().textContent).not.toContain('Something went wrong');
    expect(status().querySelector('a')?.getAttribute('href')).toBe('mailto:info@synthecene.ai');
    expect(input().value).toBe('a@b.co');
  });
});
