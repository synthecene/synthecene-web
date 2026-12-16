import { Component } from '@angular/core';
import { WaitlistForm } from '../../waitlist/waitlist-form';

@Component({
  selector: 'app-synthdeck',
  imports: [WaitlistForm],
  template: `
    <div class="content">
      <p class="kicker">03 — synthdeck</p>
      <h1 tabindex="-1">synthdeck</h1>
      <p class="lead">A human-centered portal for working with your agent swarms.</p>
      <p>
        synthdeck is the web console where people drive swarms of synth sessions. Agents bring structured questions to
        you, and you decide: design interviews, side-by-side comparisons of alternatives, reviews of design documents,
        and approvals. When an agent needs something only a person can do, it hands you a task with clear steps.
      </p>
      <h2>What it does</h2>
      <ul>
        <li>Structured interaction with agents: interview questions, comparison reviews, decisions and approvals.</li>
        <li>Project management: roadmap planning, bug reporting and management, plans and lifecycles of agent sessions.</li>
        <li>Monitoring of every agent session, with chat with individual agents and review of the code they write.</li>
        <li>One place to follow trajectories, decision ledgers and the data that agents write.</li>
      </ul>
      <app-waitlist-form source="/products/synthdeck" />
    </div>
  `,
  styles: `
    .lead { font-size: 1.25rem; color: var(--text-secondary); }
    ul { padding-left: 1.25rem; }
    li { margin-bottom: 0.5rem; }
  `,
})
export class Synthdeck {}
