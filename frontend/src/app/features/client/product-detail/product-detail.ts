import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute,Router, RouterLink } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { Product } from '../../../core/models/product.model';
import { CartService } from '../../../core/services/cart.service';
@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss'
})
export class ProductDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private productService = inject(ProductService);
  private cdr = inject(ChangeDetectorRef);
  private cartService = inject(CartService);
  private router = inject(Router);

  product?: Product;
  relatedProducts: Product[] = [];
  mainImage = '/img/balo.jpg';
  quantity = 1;

  ngOnInit(): void {
    // Lắng nghe paramMap để khi bấm sang Sản phẩm cùng danh mục trang tự load lại
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.productService.getProductById(id).subscribe({
          next: (res) => {
            this.product = res.product;
            this.relatedProducts = res.relatedProducts || [];
           this.mainImage = res.product.images?.length ? res.product.images[0] : '/img/balo.jpg';
            this.quantity = 1;
            this.cdr.detectChanges();
          },
          error: (err) => console.error('Lỗi tải chi tiết:', err)
        });
      }
    });
  }

  selectImage(img: string): void {
    this.mainImage = img;
  }

  decreaseQty(): void {
    if (this.quantity > 1) this.quantity--;
  }

  increaseQty(): void {
    const max = this.product?.stock || 99;
    if (this.quantity < max) this.quantity++;
  }

  onQtyInput(): void {
    const max = this.product?.stock || 99;
    if (this.quantity < 1) this.quantity = 1;
    if (this.quantity > max) {
      this.quantity = max;
      alert('Số lượng đã đạt giới hạn tồn kho!');
    }
  }

  addToCart(goToCart: boolean = false): void {
  if (!this.product) return;
  this.cartService.addToCart(this.product, this.quantity);
  if (goToCart) {
    this.router.navigate(['/cart']);
  } else {
    alert(`Đã thêm ${this.quantity} "${this.product.name}" vào giỏ hàng!`);
  }
}
}