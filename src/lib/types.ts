export type UserRole = 'admin' | 'employee';

export type OrderStatus = 'Pending' | 'Assigned' | 'InProgress' | 'Review' | 'Completed';

export type FileCategory = 'reference' | 'work' | 'final';

export interface FileAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  category: FileCategory;
  dataUrl?: string;
  uploadedAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  joinDate: string;
  active: boolean;
}

export interface Package {
  id: string;
  name: string;
  price: number;
  description: string;
}

export interface Order {
  id: string;
  clientName: string;
  platform: string;
  title: string;
  packageId: string;
  deadline: string;
  assignedEmployeeId: string | null;
  status: OrderStatus;
  notes: string;
  orderAmount: number;
  employeePayment: number;
  profit: number;
  files: FileAttachment[];
  createdAt: string;
}

export interface AppState {
  users: User[];
  packages: Package[];
  orders: Order[];
  messages: Message[];
  currentUser: User | null;
}
