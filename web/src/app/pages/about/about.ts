import { Component } from '@angular/core';

@Component({
  selector: 'app-about',
  template: `
    <div class="content">
      <h1 class="sr-only" tabindex="-1">About</h1>
      <table>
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
  styles: `
    table { border-collapse: collapse; border: 0; width: 100%; }
    th, td { border: 0; padding: 0.75rem 0; vertical-align: top; text-align: left; }
    th { width: 11rem; padding-right: 2rem; font-family: ui-serif, Georgia, 'Times New Roman', serif; font-weight: 500; font-size: 1.25rem; }
    @media (max-width: 600px) {
      th, td { display: block; width: auto; padding: 0.25rem 0; }
      td { padding-bottom: 1.25rem; }
    }
  `,
})
export class About {}
