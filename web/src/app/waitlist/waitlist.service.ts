import { Injectable } from '@angular/core';

export type WaitlistResult = 'ok' | 'invalid' | 'error';

/** Posts a sign-up to the Netlify Function. The server decides what is valid; 400 means the email was refused. */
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
      return res.status === 400 ? 'invalid' : 'error';
    } catch {
      return 'error';
    }
  }
}
