import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { WaitlistForm } from '../../waitlist/waitlist-form';

@Component({
  selector: 'app-products',
  imports: [MatCardModule, RouterLink, WaitlistForm],
  template: `
    <div class="content">
      <p class="kicker">02 — Products</p>
      <h1 tabindex="-1">Products</h1>
      <div class="cards">
        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>synth</mat-card-title></mat-card-header>
          <mat-card-content>
            A coding harness that enables humans to bring their taste and expertise to swarms of SoTA agents.
          </mat-card-content>
        </mat-card>
        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>synthdeck</mat-card-title></mat-card-header>
          <mat-card-content>A human-centered portal for working with your agent swarms.</mat-card-content>
          <mat-card-actions><a routerLink="/products/synthdeck">Learn more</a></mat-card-actions>
        </mat-card>
        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>Synthecene services</mat-card-title></mat-card-header>
          <mat-card-content>
            A collection of services and tools that agents can use to build and collaborate at the speed of light
            while being safe and human centered by design.
          </mat-card-content>
        </mat-card>
      </div>
      <app-waitlist-form source="/products" />
    </div>
  `,
  styles: `
    .cards { display: grid; gap: 0; }
    mat-card { --mat-card-outlined-outline-color: transparent; --mat-card-outlined-container-shape: 0; border-top: 1px solid var(--text); background: transparent; }
    mat-card-actions { padding: 0 1rem 1rem; }
    mat-card-header { padding-top: 0.5rem; }
  `,
})
export class Products {}
