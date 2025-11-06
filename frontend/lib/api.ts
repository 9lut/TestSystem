import { User, Ticket, AdminMessage, CreateTicketDto, UpdateTicketStatusDto, CreateAdminMessageDto } from '@/types';
import { API_URL } from '@/config';

const API_BASE = API_URL;

class ApiClient {
  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Network error' }));
      throw new Error(error.error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Auth
  async login(email: string, password: string): Promise<{ user: User }> {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(data: { email: string; password: string; fullName: string; role?: 'USER' | 'ADMIN' }): Promise<{ user: User }> {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Tickets
  async getTickets(params?: {
    status?: string;
    reporterId?: number;
    assigneeId?: number;
    startDate?: string;
    endDate?: string;
    dateField?: string;
    includeDeleted?: boolean;
  }): Promise<Ticket[]> {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);
    if (params?.reporterId) queryParams.append('reporterId', params.reporterId.toString());
    if (params?.assigneeId) queryParams.append('assigneeId', params.assigneeId.toString());
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);
    if (params?.dateField) queryParams.append('dateField', params.dateField);
    if (params?.includeDeleted) queryParams.append('includeDeleted', 'true');

    const query = queryParams.toString();
    return this.request(`/tickets${query ? `?${query}` : ''}`);
  }

  async getTicket(id: number): Promise<Ticket> {
    return this.request(`/tickets/${id}`);
  }

  async createTicket(data: CreateTicketDto): Promise<Ticket> {
    return this.request('/tickets', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async assignTicket(id: number, adminId: number): Promise<Ticket> {
    return this.request(`/tickets/${id}/assign`, {
      method: 'POST',
      body: JSON.stringify({ adminId }),
    });
  }

  async updateTicketStatus(id: number, data: UpdateTicketStatusDto): Promise<Ticket> {
    return this.request(`/tickets/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // Upload Single Image
  async uploadImage(file: File): Promise<{ imageUrl: string }> {
    const formData = new FormData();
    formData.append('image', file);
    
    const response = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(error.error || `Upload error! status: ${response.status}`);
    }

    return response.json();
  }

  // Upload Multiple Images (max 5, 5MB each)
  async uploadMultipleImages(files: File[]): Promise<{ imageUrls: string[]; count: number }> {
    if (files.length > 5) {
      throw new Error('สามารถอัปโหลดได้สูงสุด 5 ภาพ');
    }

    // Check file sizes
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        throw new Error(`ไฟล์ ${file.name} มีขนาดเกิน 5MB`);
      }
    }

    const formData = new FormData();
    files.forEach(file => {
      formData.append('images', file);
    });
    
    const response = await fetch(`${API_BASE}/upload-multiple`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(error.error || `Upload error! status: ${response.status}`);
    }

    return response.json();
  }

  // Notifications
  async getNotifications(userId: number): Promise<any[]> {
    return this.request(`/notifications/${userId}`);
  }

  async markNotificationAsRead(id: number): Promise<any> {
    return this.request(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
  }

  async markAllNotificationsAsRead(userId: number): Promise<any> {
    return this.request(`/notifications/user/${userId}/read-all`, {
      method: 'PATCH',
    });
  }

  // Admin Messages
  async sendAdminMessage(ticketId: number, data: CreateAdminMessageDto): Promise<AdminMessage> {
    return this.request(`/tickets/${ticketId}/admin-message`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Users
  async getUsers(role?: 'USER' | 'ADMIN'): Promise<User[]> {
    const query = role ? `?role=${role}` : '';
    return this.request(`/users${query}`);
  }

  // Soft Delete & Restore
  async deleteTicket(id: number, adminId: number): Promise<any> {
    return this.request(`/tickets/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ adminId }),
    });
  }

  async restoreTicket(id: number, adminId: number): Promise<any> {
    return this.request(`/tickets/${id}/restore`, {
      method: 'PATCH',
      body: JSON.stringify({ adminId }),
    });
  }

  async permanentDeleteTicket(id: number, adminId: number): Promise<any> {
    return this.request(`/tickets/${id}/permanent`, {
      method: 'DELETE',
      body: JSON.stringify({ adminId }),
    });
  }

  // Seed
  async seed(): Promise<any> {
    return this.request('/seed', { method: 'POST' });
  }
}

export const api = new ApiClient();
