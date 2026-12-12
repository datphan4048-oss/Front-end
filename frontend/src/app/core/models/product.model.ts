export interface MongoId {
  $oid: string;
}
export interface Product {
  _id: string;
  name: string;
  brand: { name: string };
  category: string;
  price: number;
  stock: number;
  color: string;
  material: string;
  description: string;
  images: string[];
  isActive: boolean;
  capacityL?: number;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  type: string;
  isActive: boolean;
}

export interface Brand {
  _id: string;
  name: string;
  country: string;
  logoUrl: string;
  isActive: boolean;
}
export interface ProductDetailResponse {
  product: Product;
  relatedProducts: Product[];
}