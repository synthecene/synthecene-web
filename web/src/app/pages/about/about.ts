import { Component } from '@angular/core';

@Component({
  selector: 'app-about',
  template: `
    <div class="content">
      <h1 class="sr-only" tabindex="-1">About</h1>
      <table class="facts">
        <tbody>
          <tr>
            <th scope="row">What we are for</th>
            <td>
              We believe that AI has reached a point where it is capable of making a profound difference in the
              quality of life for humans and the health of our planet. The systems and tools we build at Synthecene
              are intended to accelerate research and development in the fields that will bring about a better world.
            </td>
          </tr>
          <tr>
            <th scope="row">The company</th>
            <td>Synthecene LLC was founded in 2026.</td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
})
export class About {}
