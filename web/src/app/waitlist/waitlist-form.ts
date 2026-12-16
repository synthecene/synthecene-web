import { Component, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { isValidEmail, normalizeEmail } from './email';
import { WaitlistService } from './waitlist.service';

type State = 'idle' | 'sending' | 'success' | 'failure' | 'full';

function emailValidator(control: AbstractControl<string>): ValidationErrors | null {
  return isValidEmail(control.value ?? '') ? null : { email: true };
}

@Component({
  selector: 'app-waitlist-form',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  templateUrl: './waitlist-form.html',
  styleUrl: './waitlist-form.scss',
})
export class WaitlistForm {
  /** The route this form sits on, sent with the sign-up (for example "/products"). */
  readonly source = input<string>('/products');

  private readonly service = inject(WaitlistService);
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');

  protected readonly email = new FormControl('', { nonNullable: true, validators: [emailValidator] });
  protected readonly website = new FormControl('', { nonNullable: true });
  protected readonly form = new FormGroup({ email: this.email, website: this.website });
  protected readonly state = signal<State>('idle');

  protected async submit(): Promise<void> {
    if (this.state() === 'sending') return;
    this.email.markAsTouched();
    if (this.email.invalid) {
      this.field()?.nativeElement.focus();
      return;
    }
    this.state.set('sending');
    const result = await this.service.join(normalizeEmail(this.email.value), this.source(), this.website.value);
    if (result === 'ok') {
      this.email.reset('');
      this.state.set('success');
    } else if (result === 'invalid') {
      this.email.setErrors({ email: true });
      this.email.markAsTouched();
      this.state.set('idle');
      this.field()?.nativeElement.focus();
    } else if (result === 'full') {
      this.state.set('full');
    } else {
      this.state.set('failure');
    }
  }
}
