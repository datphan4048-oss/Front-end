import { Component, inject,OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { CartService } from '../../../../core/services/cart.service';
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header implements OnInit {
  private authService = inject(AuthService);
  private cartService = inject(CartService);
  router = inject(Router);

  currentUser$ = this.authService.currentUser$;
  cartCount = 0;
  ngOnInit(): void { 
    this.cartService.cartItems$.subscribe(() => {
      this.cartCount = this.cartService.getTotalQuantity();
    });
  }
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