import { Component, OnInit, inject } from '@angular/core';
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

  order?: Order;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.order = this.orderService.getOrderById(id);
    }
  }

  get vietQrUrl(): string {
    if (!this.order) return '';
    // Thay MB và 0123456789 bằng ngân hàng & STK của bạn
    return `https://img.vietqr.io/image/MB-0123456789-compact2.png?amount=${this.order.totalPrice}&addInfo=${this.order.id}`;
  }
}