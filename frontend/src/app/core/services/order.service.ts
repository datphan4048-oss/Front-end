import { Injectable } from '@angular/core';
import { Order } from '../models/order.model';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private readonly STORAGE_KEY = 'balo_shop_orders';

  private loadOrders(): Order[] {
    const data = localStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  }

  private saveOrders(orders: Order[]): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(orders));
  }

  createOrder(orderData: Omit<Order, 'id' | 'status' | 'createdAt'>): Order {
    const orders = this.loadOrders();
    const newOrder: Order = {
      ...orderData,
      id: 'ORD' + Date.now().toString().slice(-6),
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    orders.unshift(newOrder);
    this.saveOrders(orders);
    return newOrder;
  }

  getOrdersByUser(userId: string): Order[] {
    return this.loadOrders().filter(o => o.userId === userId);
  }

  cancelOrder(orderId: string): void {
    const orders = this.loadOrders().map(o =>
      o.id === orderId && o.status === 'pending' ? { ...o, status: 'cancelled' as const } : o
    );
    this.saveOrders(orders);
  }
  getOrderById(orderId: string): Order | undefined {
  return this.loadOrders().find(o => o.id === orderId);
}
}