import { Component, inject, OnDestroy } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="content">
      <h1 tabindex="-1">Page not found</h1>
      <p>There is nothing at this address.</p>
      <p><a routerLink="/">Go to the home page</a></p>
    </div>
  `,
})
export class NotFound implements OnDestroy {
  private readonly meta = inject(Meta);
  constructor() {
    // The host answers every unknown path with the app (status 200), so tell crawlers not to index it.
    this.meta.addTag({ name: 'robots', content: 'noindex' });
  }
  ngOnDestroy(): void {
    this.meta.removeTag("name='robots'");
  }
}
