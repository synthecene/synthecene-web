import { Component } from '@angular/core';

@Component({
  selector: 'app-contact',
  template: `
    <div class="content">
      <h1 class="sr-only" tabindex="-1">Contact</h1>
      <table class="facts">
        <tbody>
          <tr>
            <th scope="row">General contact</th>
            <td><a href="mailto:info&#64;synthecene.ai">info&#64;synthecene.ai</a></td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
})
export class Contact {}
