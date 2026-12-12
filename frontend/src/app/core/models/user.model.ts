export type UserRole = 'user' | 'staff' | 'admin';

export interface User {
  _id: string;
  email: string;
  name: string;
  phone: string;
  address: string;
  role: UserRole;
}

export interface LoginResponse {
  token: string;
  user: User;
}