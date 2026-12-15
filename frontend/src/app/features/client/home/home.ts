import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { Product } from '../../../core/models/product.model';
import { CartService } from '../../../core/services/cart.service';
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink,],
  templateUrl: './home.html',
  styleUrl: './home.scss'
})
export class Home implements OnInit {
  private productService = inject(ProductService);
  private cdr = inject(ChangeDetectorRef);
private cartService = inject(CartService);

  allProducts: Product[] = [];
  filteredProducts: Product[] = [];
  pagedProducts: Product[] = [];

  searchTerm = '';
  currentPage = 1;
  pageSize = 8;
  totalPages = 1;

  ngOnInit(): void {
    this.productService.getProducts().subscribe({
      next: (data) => {
        this.allProducts = data;
        this.applyFilter();
        this.cdr.detectChanges(); // Báo Angular 22 Zoneless render lại UI
      },
      error: (err) => console.error('Lỗi tải sản phẩm:', err)
    });
  }

  applyFilter(): void {
    const kw = this.searchTerm.trim().toLowerCase();
    this.filteredProducts = this.allProducts.filter(p =>
      (p.name || '').toLowerCase().includes(kw) ||
      (p.category || '').toLowerCase().includes(kw) ||
      (p.brand?.name || '').toLowerCase().includes(kw)
    );
    this.currentPage = 1;
    this.updatePagination();
  }

  updatePagination(): void {
    this.totalPages = Math.max(1, Math.ceil(this.filteredProducts.length / this.pageSize));
    const start = (this.currentPage - 1) * this.pageSize;
    this.pagedProducts = this.filteredProducts.slice(start, start + this.pageSize);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.updatePagination();
  }
  addToCart(product: Product): void {
  this.cartService.addToCart(product, 1);
  alert(`Đã thêm "${product.name}" vào giỏ hàng!`);
}
}