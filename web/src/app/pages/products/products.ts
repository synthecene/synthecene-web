import { Component } from '@angular/core';

@Component({
  selector: 'app-products',
  template: `
    <div class="content">
      <h1 tabindex="-1">Products</h1>
      <p class="soon">Coming soon</p>
    </div>
  `,
  styles: `
    .soon { font-size: 1.25rem; color: var(--text-secondary); }
  `,
})
export class Products {}
