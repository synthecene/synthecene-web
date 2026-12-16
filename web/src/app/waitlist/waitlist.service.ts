import { Injectable } from '@angular/core';

export type WaitlistResult = 'ok' | 'invalid' | 'full' | 'error';

/** Posts a sign-up to the Netlify Function. The server decides what is valid; 400 means the email was refused and 503 that the list is full. */
@Injectable({ providedIn: 'root' })
export class WaitlistService {
  async join(email: string, source: string, website = ''): Promise<WaitlistResult> {
    try {
      const res = await fetch('/.netlify/functions/waitlist', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, website, source }),
      });
      if (res.ok) return 'ok';
      if (res.status === 400) return 'invalid';
      return res.status === 503 ? 'full' : 'error';
    } catch {
      return 'error';
    }
  }
}
