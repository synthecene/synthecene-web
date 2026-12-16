import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <section class="home">
      <img src="icon-512.png" width="280" height="280" alt="" />
      <h1 tabindex="-1">Synthecene</h1>
      <p class="tagline">AI accelerating good for the planet</p>
      <a class="btn" routerLink="/products">See our products</a>
    </section>
  `,
  styles: `
    .home {
      min-height: calc(100vh - var(--nav-height) - 1px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 1.5rem 1.25rem;
    }
    img { max-width: 60vw; height: auto; margin-bottom: 0.5rem; }
    h1 { font-size: 2.4rem; margin-bottom: 0.5rem; }
    .tagline { font-size: 1.25rem; color: var(--text-secondary); margin-bottom: 1.25rem; }
  `,
})
export class Home {}
