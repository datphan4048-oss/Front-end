import { Component, OnInit,ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderService } from '../../../core/services/order.service';
import { Order } from '../../../core/models/order.model';

@Component({
  selector: 'app-payment-qr',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './payment-qr.html',
  styleUrl: './payment-qr.scss'
})
export class PaymentQrComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private orderService = inject(OrderService);
  private cdr = inject(ChangeDetectorRef);

  order?: Order;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.orderService.getOrderById(id).subscribe({
        next: (order) => {
          this.order = order;
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Lỗi tải đơn hàng:', err)
      });
    }
  }

  get vietQrUrl(): string {
    if (!this.order) return '';
    const orderId = this.order._id || this.order.id || '';
    return `https://img.vietqr.io/image/MB-3312951579720-compact2.png?amount=${this.order.totalPrice}&addInfo=${encodeURIComponent(orderId)}&accountName=PHAN%20TAN%20DAT`;
  }
}