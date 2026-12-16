import { Component } from '@angular/core';

@Component({
  selector: 'app-about',
  template: `
    <div class="content">
      <h1 tabindex="-1">About</h1>
      <h2>What we are for</h2>
      <p>
        We believe that AI has reached a point where it is capable of making a profound difference in the quality of
        life for humans and the health of our planet. The systems and tools we build at Synthecene are intended to
        accelerate research and development in the fields that will bring about a better world.
      </p>
      <h2>The company</h2>
      <p>Synthecene LLC was founded in 2026.</p>
    </div>
  `,
})
export class About {}
