export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export type PaymentMethod = 'COD' | 'VIETQR';
export type OrderStatus = 'pending' | 'confirmed' | 'shipping' | 'completed' | 'cancelled';

export interface Order {
  _id?: string;
  id?: string;
  userId: string;
  customerName: string;
  phone: string;
  address: string;
  note?: string;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  totalPrice: number;
  status: OrderStatus;
  createdAt: string;
}