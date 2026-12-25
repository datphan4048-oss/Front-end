import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
 private route = inject(ActivatedRoute);
  private router = inject(Router);
  
  allProducts: Product[] = [];
  filteredProducts: Product[] = [];
  pagedProducts: Product[] = [];

  searchTerm = '';
  selectedCategory = '';
  sortBy = 'default';
  currentPage = 1;
  pageSize = 8;
  totalPages = 1;

  categories = [
    { label: 'Tất cả', value: '', icon: 'fa-border-all' },
    { label: 'Balo Laptop', value: 'Balo laptop', icon: 'fa-laptop' },
    { label: 'Balo Du Lịch', value: 'Balo du lịch', icon: 'fa-plane-departure' },
    { label: 'Balo Học Sinh', value: 'Balo học sinh', icon: 'fa-graduation-cap' },
    { label: 'Balo Văn Phòng', value: 'Balo văn phòng', icon: 'fa-briefcase' },
    { label: 'Balo Thể Thao', value: 'Balo thể thao', icon: 'fa-dumbbell' },
  ];

  ngOnInit(): void {
    // 1. Lắng nghe thay đổi danh mục từ URL (?category=...)
    this.route.queryParams.subscribe((params) => {
      const categoryFromUrl = params['category'] || '';
      this.selectedCategory = categoryFromUrl;

      if (this.allProducts.length > 0) {
        this.applyFilter();
        this.cdr.detectChanges();
      }

      if (categoryFromUrl) {
        setTimeout(() => {
          document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    });

    // 2. Tải danh sách sản phẩm
    this.productService.getProducts().subscribe({
      next: (data) => {
        this.allProducts = data;
        this.applyFilter();
        this.cdr.detectChanges(); // Báo Angular 22 Zoneless render lại UI
      },
      error: (err) => console.error('Lỗi tải sản phẩm:', err)
    });
  }

   selectCategory(category: string): void {
    this.selectedCategory = category;
    // Đồng bộ queryParams lên URL
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: category ? { category } : {},
    });
    this.applyFilter();
    document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
  }
  applyFilter(): void {
    const kw = this.searchTerm.trim().toLowerCase();
    const cat = this.selectedCategory.trim().toLowerCase();

    let result = this.allProducts.filter((p) => {
      const matchCategory = !cat || (p.category || '').trim().toLowerCase() === cat;
      const matchSearch =
        !kw ||
        (p.name || '').toLowerCase().includes(kw) ||
        (p.category || '').toLowerCase().includes(kw) ||
        (p.brand?.name || '').toLowerCase().includes(kw);
      return matchCategory && matchSearch;
    });

    if (this.sortBy === 'price-asc') {
      result = [...result].sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (this.sortBy === 'price-desc') {
      result = [...result].sort((a, b) => (b.price || 0) - (a.price || 0));
    }

    this.filteredProducts = result;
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
}
}