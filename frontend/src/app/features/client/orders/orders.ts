import { Component, OnInit, inject ,ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { OrderService } from '../../../core/services/order.service';
import { AuthService } from '../../../core/services/auth.service';
import { Order, OrderStatus } from '../../../core/models/order.model';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './orders.html',
  styleUrl: './orders.scss'
})
export class OrdersComponent implements OnInit {
  private orderService = inject(OrderService);
  private authService = inject(AuthService);
 private cdr = inject(ChangeDetectorRef);
  orders: Order[] = [];
  selectedStatus: OrderStatus | 'all' = 'all';
  currentUserId = '';

  readonly statusTabs: { value: OrderStatus | 'all'; label: string }[] = [
    { value: 'all', label: 'Tất cả' },
    { value: 'pending', label: 'Chờ xác nhận' },
    { value: 'confirmed', label: 'Đã xác nhận' },
    { value: 'shipping', label: 'Đang giao' },
    { value: 'completed', label: 'Hoàn thành' },
    { value: 'cancelled', label: 'Đã hủy' }
  ];

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
     if (user?._id) {
  this.currentUserId = user._id;
  this.loadOrders();
}
    });
  }

  loadOrders(): void {
  this.orderService.getMyOrders().subscribe({
      next: (orders) => {
        this.orders = orders;
        this.cdr.detectChanges();
      },
    error: (err) => console.error('Lỗi tải đơn hàng:', err)
  });
}

  get filteredOrders(): Order[] {
    if (this.selectedStatus === 'all') {
      return this.orders;
    }
    return this.orders.filter(o => o.status === this.selectedStatus);
  }

  selectStatus(status: OrderStatus | 'all'): void {
    this.selectedStatus = status;
  }

  cancelOrder(orderId?: string): void {
    if (!orderId) return;
    if (!confirm('Bạn có chắc chắn muốn hủy đơn hàng này?')) return;

    this.orderService.cancelOrder(orderId).subscribe({
      next: () => this.loadOrders(),
      error: (err) => alert(err?.error?.message || 'Không thể hủy đơn hàng')
    });
  }
  getStatusLabel(status: OrderStatus): string {
    const labels: Record<OrderStatus, string> = {
      pending: 'Chờ xác nhận',
      confirmed: 'Đã xác nhận',
      shipping: 'Đang giao',
      completed: 'Hoàn thành',
      cancelled: 'Đã hủy'
    };
    return labels[status];
  }
}