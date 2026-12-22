import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { UserRole } from '../../core/auth/auth.models';
import { AuthService } from '../../core/auth/auth.service';

// Matches the backend RegisterRequest rule: min 8 chars, letters, mixed case, numbers.
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirmation = group.get('password_confirmation')?.value;
  return password && confirmation && password !== confirmation ? { passwordsMismatch: true } : null;
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="auth">
      <a class="brand" routerLink="/"><svg class="brand-mark" aria-hidden="true"><use href="#ps-logo"/></svg><span>PathSeeker</span></a>
      <section>
        <p class="eyebrow">Career Passport · Step {{ step() }} of 2</p>
        @if (step() === 1) {
          <h1>First, who are you?</h1>
          <p>Your account stays private and under your control. After sign-up you can take the Interest Quiz: 30 real-life questions, about 5 minutes.</p>
          <form [formGroup]="identity" (ngSubmit)="next()" novalidate>
            <label>Full name
              <input autocomplete="name" formControlName="name"
                [attr.aria-invalid]="showError('name') || null" aria-describedby="register-name-error">
              @if (showError('name')) {
                <small class="field-error" id="register-name-error" role="alert">Full name is required.</small>
              }
            </label>
            <label>Email
              <input type="email" autocomplete="email" formControlName="email"
                [attr.aria-invalid]="showError('email') || null" aria-describedby="register-email-error">
              @if (showError('email')) {
                <small class="field-error" id="register-email-error" role="alert">
                  {{ identity.controls.email.hasError('required') ? 'Email is required.' : 'Enter a valid email address.' }}
                </small>
              }
            </label>
            <label>Password
              <span class="password-field">
                <input [type]="showPassword() ? 'text' : 'password'" autocomplete="new-password" formControlName="password"
                  [attr.aria-invalid]="showError('password') || null" aria-describedby="register-password-hint register-password-error">
                <button type="button" class="password-toggle" (click)="showPassword.update(v => !v)"
                  [attr.aria-pressed]="showPassword()" [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'">
                  {{ showPassword() ? 'Hide' : 'Show' }}
                </button>
              </span>
              <small id="register-password-hint">At least 8 characters, with uppercase, lowercase and a number.</small>
              @if (showError('password')) {
                <small class="field-error" id="register-password-error" role="alert">
                  {{ identity.controls.password.hasError('required')
                    ? 'Password is required.'
                    : 'Use at least 8 characters, with uppercase, lowercase and a number.' }}
                </small>
              }
            </label>
            <label>Confirm password
              <span class="password-field">
                <input [type]="showConfirmation() ? 'text' : 'password'" autocomplete="new-password" formControlName="password_confirmation"
                  [attr.aria-invalid]="showConfirmationError() || null" aria-describedby="register-confirmation-error">
                <button type="button" class="password-toggle" (click)="showConfirmation.update(v => !v)"
                  [attr.aria-pressed]="showConfirmation()" [attr.aria-label]="showConfirmation() ? 'Hide password' : 'Show password'">
                  {{ showConfirmation() ? 'Hide' : 'Show' }}
                </button>
              </span>
              @if (showConfirmationError()) {
                <small class="field-error" id="register-confirmation-error" role="alert">
                  {{ identity.controls.password_confirmation.hasError('required')
                    ? 'Please confirm your password.'
                    : 'Passwords do not match.' }}
                </small>
              }
            </label>
            <button class="button button--primary">Choose career stage →</button>
          </form>
        } @else {
          <h1>Where are you now?</h1>
          <p>This changes the guidance you receive.</p>
          <div class="roles">
            @for (role of roles; track role.key) {
              <button type="button" [class.selected]="selectedRole() === role.key" (click)="selectedRole.set(role.key)">
                <b>{{ role.label }}</b><span>{{ role.copy }}</span>
              </button>
            }
          </div>
          @if (error()) { <div class="error" role="alert">{{ error() }}</div> }
          <div class="row">
            <button class="button" type="button" (click)="step.set(1)">Back</button>
            <button class="button button--primary" type="button" [disabled]="!selectedRole() || loading()" (click)="submit()">
              {{ loading() ? 'Creating passport…' : 'Create Career Passport' }}
            </button>
          </div>
        }
        <p class="switch">Already registered? <a routerLink="/auth/login">Sign in</a></p>
      </section>
    </main>
  `,
  styleUrl: './auth.scss',
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly step = signal(1);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);
  protected readonly showConfirmation = signal(false);
  protected readonly selectedRole = signal<Exclude<UserRole, 'admin'> | null>(null);
  protected readonly roles = [
    { key: 'student' as const, label: 'Student', copy: 'I’m studying and exploring what comes next.' },
    { key: 'graduate' as const, label: 'Graduate', copy: 'I’ve completed my education and want direction.' },
    { key: 'professional' as const, label: 'Professional', copy: 'I’m exploring growth or a transition.' },
  ];
  protected readonly identity = new FormGroup(
    {
      name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(PASSWORD_PATTERN)],
      }),
      password_confirmation: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    },
    { validators: [passwordsMatch] },
  );

  protected showError(field: 'name' | 'email' | 'password'): boolean {
    const control = this.identity.controls[field];
    return control.invalid && (control.touched || control.dirty);
  }

  protected showConfirmationError(): boolean {
    const control = this.identity.controls.password_confirmation;
    if (!control.touched && !control.dirty) return false;
    return control.invalid || this.identity.hasError('passwordsMismatch');
  }

  protected next(): void {
    if (this.identity.invalid) {
      this.identity.markAllAsTouched();
      return;
    }
    this.step.set(2);
  }

  protected submit(): void {
    const role = this.selectedRole();
    if (!role) return;
    this.loading.set(true);
    this.auth
      .register({ ...this.identity.getRawValue(), role })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/app/profile'),
        error: (e) => this.error.set(e.error?.message ?? 'We could not create your passport. Please review your details.'),
      });
  }
}
