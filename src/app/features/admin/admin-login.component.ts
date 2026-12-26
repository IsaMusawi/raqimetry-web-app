import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin-login.component.html',
})
export class AdminLoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  identifier = '';
  password = '';
  readonly submitting = signal(false);
  readonly errorMsg = signal('');

  submit(): void {
    this.errorMsg.set('');
    this.submitting.set(true);
    this.auth.login(this.identifier, this.password).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigate(['/admin']);
      },
      error: () => {
        this.submitting.set(false);
        this.errorMsg.set('Login gagal. Periksa kembali email/username dan password.');
      }
    });
  }
}