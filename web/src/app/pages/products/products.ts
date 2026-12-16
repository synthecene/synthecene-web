import { Component } from '@angular/core';
import { WaitlistForm } from '../../waitlist/waitlist-form';

@Component({
  selector: 'app-products',
  imports: [WaitlistForm],
  template: `
    <div class="content">
      <h1 class="sr-only" tabindex="-1">Products</h1>
      <p class="soon">Coming soon</p>
      <app-waitlist-form source="/products" />
    </div>
  `,
  styles: `
    .soon { font-size: 1.5rem; color: var(--text-secondary); text-align: center; padding: 7rem 0; margin: 0; }
  `,
})
export class Products {}
