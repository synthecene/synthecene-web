import { Component } from '@angular/core';

@Component({
  selector: 'app-contact',
  template: `
    <div class="content">
      <h1 tabindex="-1">Contact</h1>
      <h2>General contact</h2>
      <p><a href="mailto:info&#64;synthecene.ai">info&#64;synthecene.ai</a></p>
    </div>
  `,
})
export class Contact {}
