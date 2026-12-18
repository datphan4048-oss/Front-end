import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';
import { OrderService } from '../../../core/services/order.service';
import { AuthService } from '../../../core/services/auth.service';
import { CartItem } from '../../../core/models/cart.model';
import { PaymentMethod } from '../../../core/models/order.model';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss'
})
export class CheckoutComponent implements OnInit {
  private cartService = inject(CartService);
  private orderService = inject(OrderService);
  private authService = inject(AuthService);
  private router = inject(Router);

  cartItems: CartItem[] = [];
  totalPrice = 0;

  customerName = '';
  phone = '';
  address = '';
  note = '';
  paymentMethod: PaymentMethod = 'COD';
  orderCode = 'BALO' + Date.now().toString().slice(-6);

  ngOnInit(): void {
    this.cartService.cartItems$.subscribe(items => {
      this.cartItems = items;
      this.totalPrice = this.cartService.getTotalPrice();
    });

    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.customerName = user.name || '';
      }
    });
  }

  get vietQrUrl(): string {
    // Thay MB và 0123456789 bằng ngân hàng & STK của bạn
    return `https://img.vietqr.io/image/MB-0123456789-compact2.png?amount=${this.totalPrice}&addInfo=${this.orderCode}`;
  }

  placeOrder(): void {
    if (!this.customerName.trim() || !this.phone.trim() || !this.address.trim()) {
      alert('Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ!');
      return;
    }
    if (this.cartItems.length === 0) {
      alert('Giỏ hàng đang trống!');
      return;
    }

    const user = this.authService.getCurrentUser();
   this.orderService.createOrder({
  customerName: this.customerName,
  phone: this.phone,
  address: this.address,
  note: this.note,
  paymentMethod: this.paymentMethod,
  items: this.cartItems,
  totalPrice: this.totalPrice
}).subscribe({
  next: (order) => {
    const orderId = order._id || order.id;
    this.cartService.clearCart();
    if (this.paymentMethod === 'VIETQR') {
      this.router.navigate(['/payment-qr', orderId]);
    } else {
      alert(`Đặt hàng thành công! Mã đơn của bạn: ${orderId}`);
      this.router.navigate(['/']);
    }
  },
  error: (err) => {
    console.error('Lỗi đặt hàng:', err);
    alert(err?.error?.message || 'Đặt hàng thất bại, vui lòng thử lại!');
  }
});
  }
}