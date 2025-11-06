export type UserRole = 'USER' | 'ADMIN';

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  createdAt?: string;
}

export type TicketStatus = 
  | 'PENDING'        // แจ้งปัญหา
  | 'ACKNOWLEDGED'   // รับทราบปัญหา
  | 'IN_PROGRESS'    // กำลังดำเนินการ
  | 'RESOLVED'       // เสร็จสิ้น
  | 'REJECTED';      // ไม่รับแก้ปัญหา

export interface Ticket {
  id: number;
  title: string;
  description: string;
  imageUrls: string[];  // Multiple images
  location?: string;
  status: TicketStatus;
  isDeleted: boolean;
  deletedAt?: string;
  deletedBy?: number;
  createdAt: string;
  updatedAt: string;
  reporterId: number;
  reporter: {
    id: number;
    fullName: string;
    email: string;
  };
  assigneeId?: number;
  assignee?: {
    id: number;
    fullName: string;
    email: string;
  };
  adminMessages?: AdminMessage[];
}

export interface AdminMessage {
  id: number;
  message: string;
  createdAt: string;
  adminId: number;
  admin: {
    id: number;
    fullName: string;
    role: UserRole;
  };
  ticketId: number;
}

export interface CreateTicketDto {
  title: string;
  description: string;
  location?: string;
  imageUrls?: string[];  // Multiple images
  reporterId: number;
}

export interface UpdateTicketStatusDto {
  status: TicketStatus;
  assigneeId?: number;
}

export interface CreateAdminMessageDto {
  message: string;
  adminId: number;
}

export interface Notification {
  id: number;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  ticketId?: number;
  ticket?: {
    id: number;
    title: string;
  };
}
