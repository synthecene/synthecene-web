import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly document = inject(DOCUMENT);

  constructor() {
    // After a route change, move focus to the new page's main heading (WCAG 2.4.3) so screen readers announce it.
    // Only when the path changed: a fragment, a query string or a click on the current link keeps focus where it is.
    const destroyRef = inject(DestroyRef);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastPath: string | undefined;
    destroyRef.onDestroy(() => clearTimeout(timer));
    inject(Router)
      .events.pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((e) => {
        const path = e.urlAfterRedirects.split(/[?#]/)[0];
        const first = lastPath === undefined;
        const changed = path !== lastPath;
        lastPath = path;
        if (first || !changed) return;
        clearTimeout(timer);
        timer = setTimeout(() => this.document.querySelector<HTMLElement>('main h1')?.focus(), 0);
      });
  }

  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.document.getElementById('main')?.focus();
  }
}
