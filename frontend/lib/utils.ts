import { TicketStatus } from '@/types';

export const getStatusText = (status: TicketStatus): string => {
  const statusMap: Record<TicketStatus, string> = {
    'PENDING': 'รอดำเนินการ',
    'ACKNOWLEDGED': 'รับทราบแล้ว',
    'IN_PROGRESS': 'กำลังแก้ไข',
    'RESOLVED': 'เสร็จสิ้น',
    'REJECTED': 'ปฏิเสธ'
  };
  return statusMap[status] || status;
};

export const getStatusColor = (status: TicketStatus): string => {
  const colorMap: Record<TicketStatus, string> = {
    'PENDING': '#fbbf24',
    'ACKNOWLEDGED': '#60a5fa',
    'IN_PROGRESS': '#a78bfa',
    'RESOLVED': '#34d399',
    'REJECTED': '#f87171'
  };
  return colorMap[status] || '#9ca3af';
};

import { Clock, Eye, Wrench, CheckCircle2, XCircle, Ticket } from 'lucide-react';
import { LucideIcon } from 'lucide-react';

export const getStatusIcon = (status: TicketStatus): LucideIcon => {
  const iconMap: Record<TicketStatus, LucideIcon> = {
    'PENDING': Clock,
    'ACKNOWLEDGED': Eye,
    'IN_PROGRESS': Wrench,
    'RESOLVED': CheckCircle2,
    'REJECTED': XCircle
  };
  return iconMap[status] || Ticket;
};

export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
};
