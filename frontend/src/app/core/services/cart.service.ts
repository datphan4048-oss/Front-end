import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { CartItem } from '../models/cart.model';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly STORAGE_KEY = 'balo_shop_cart';
  private cartItemsSubject = new BehaviorSubject<CartItem[]>(this.loadFromStorage());
  
  cartItems$ = this.cartItemsSubject.asObservable();

  private loadFromStorage(): CartItem[] {
    const data = localStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  }

  private saveToStorage(items: CartItem[]): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
    this.cartItemsSubject.next(items);
  }

  getItems(): CartItem[] {
    return this.cartItemsSubject.getValue();
  }

  // Thêm sản phẩm vào giỏ
  addToCart(product: any, quantity: number = 1): void {
    const items = [...this.getItems()];
    const productId = product._id?.$oid || product._id || product.id;
    const existingIndex = items.findIndex(item => item.productId === productId);

    if (existingIndex > -1) {
      items[existingIndex].quantity += quantity;
    } else {
      items.push({
        productId: productId,
        name: product.name,
        price: product.price,
        image: product.image || (product.images && product.images[0]) || 'img/balo.jpg',
        quantity: quantity
      });
    }
    this.saveToStorage(items);
  }

  // Cập nhật số lượng (+ hoặc -)
  updateQuantity(productId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(productId);
      return;
    }
    const items = this.getItems().map(item =>
      item.productId === productId ? { ...item, quantity } : item
    );
    this.saveToStorage(items);
  }

  // Xóa 1 sản phẩm
  removeItem(productId: string): void {
    const items = this.getItems().filter(item => item.productId !== productId);
    this.saveToStorage(items);
  }

  // Xóa toàn bộ giỏ (dùng sau khi đặt hàng thành công)
  clearCart(): void {
    this.saveToStorage([]);
  }

  // Tổng số lượng sản phẩm (để hiển thị lên badge ở Header)
  getTotalQuantity(): number {
    return this.getItems().reduce((sum, item) => sum + item.quantity, 0);
  }

  // Tổng tiền
  getTotalPrice(): number {
    return this.getItems().reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }
}