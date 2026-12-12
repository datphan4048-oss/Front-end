import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  private authService = inject(AuthService);
  router = inject(Router);

  currentUser$ = this.authService.currentUser$;

  // Kiểm tra nếu đang ở trang login, register hoặc forgot-password
  isAuthPage(): boolean {
    const url = this.router.url;
    return url.startsWith('/login') || url.startsWith('/register') || url.startsWith('/forgot-password');
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}