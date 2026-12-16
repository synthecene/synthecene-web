import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const DEFAULT_DESCRIPTION =
  'AI accelerating good for the planet. Synthecene builds systems and tools that accelerate research and development.';

/** Sets the document title and meta description from each route's `title` and `data.description`. */
@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const t = this.buildTitle(snapshot);
    this.title.setTitle(!t || t === 'Synthecene' ? 'Synthecene' : `${t} · Synthecene`);
    let leaf = snapshot.root;
    while (leaf.firstChild) leaf = leaf.firstChild;
    const description = (leaf.data['description'] as string | undefined) ?? DEFAULT_DESCRIPTION;
    this.meta.updateTag({ name: 'description', content: description });
  }
}
