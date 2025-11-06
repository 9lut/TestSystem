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
  imageUrl?: string;
  location?: string;
  status: TicketStatus;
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
  comments?: Comment[];
}

export interface Comment {
  id: number;
  content: string;
  createdAt: string;
  userId: number;
  user: {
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
  imageUrl?: string;
  reporterId: number;
}

export interface UpdateTicketStatusDto {
  status: TicketStatus;
  assigneeId?: number;
}

export interface CreateCommentDto {
  content: string;
  userId: number;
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
