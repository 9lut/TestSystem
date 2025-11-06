'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Ticket } from '@/types';
import { api } from '@/lib/api';
import { getStatusText, getStatusColor, getStatusIcon, formatDate } from '@/lib/utils';
import { 
  Ticket as TicketIcon, 
  Plus, 
  LogOut, 
  User, 
  UserCog, 
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Wrench,
  MapPin,
  Image as ImageIcon,
  Calendar,
  Search,
  Filter,
  Trash2,
  Archive
} from 'lucide-react';
import NotificationBell from '@/components/NotificationBell';

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [allTickets, setAllTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchText, setSearchText] = useState<string>('');
  const [filterAssignee, setFilterAssignee] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [dateField, setDateField] = useState<'createdAt' | 'updatedAt'>('createdAt');
  const [showDeleted, setShowDeleted] = useState<boolean>(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      loadTickets();
    }
  }, [user, startDate, endDate, dateField, showDeleted]);

  useEffect(() => {
    // Client-side filtering
    applyFilters();
  }, [allTickets, filterStatus, searchText, filterAssignee]);

  const loadTickets = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const params: any = {};
      
      // User เห็นเฉพาะ ticket ของตัวเอง
      if (user.role === 'USER') {
        params.reporterId = user.id;
      }

      // Show deleted tickets (Admin only)
      if (showDeleted && user.role === 'ADMIN') {
        params.includeDeleted = true;
      }

      // Filter by date range (server-side)
      if (startDate) {
        params.startDate = startDate;
      }
      if (endDate) {
        params.endDate = endDate;
      }
      if (startDate || endDate) {
        params.dateField = dateField;
      }

      const data = await api.getTickets(params);
      setAllTickets(data);
      setTickets(data);
    } catch (error) {
      console.error('Error loading tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...allTickets];

    // Filter by status
    if (filterStatus !== 'ALL') {
      filtered = filtered.filter(t => t.status === filterStatus);
    }

    // Filter by search text (title or description)
    if (searchText.trim()) {
      const search = searchText.toLowerCase();
      filtered = filtered.filter(t => 
        t.title.toLowerCase().includes(search) || 
        t.description.toLowerCase().includes(search) ||
        t.location?.toLowerCase().includes(search)
      );
    }

    // Filter by assignee
    if (filterAssignee !== 'ALL') {
      if (filterAssignee === 'UNASSIGNED') {
        filtered = filtered.filter(t => !t.assigneeId);
      } else {
        filtered = filtered.filter(t => t.assigneeId === Number(filterAssignee));
      }
    }

    setTickets(filtered);
  };

  const handleClearDateFilter = () => {
    setStartDate('');
    setEndDate('');
  };

  const handleClearAllFilters = () => {
    setFilterStatus('ALL');
    setSearchText('');
    setFilterAssignee('ALL');
    setStartDate('');
    setEndDate('');
  };

  const getUniqueAssignees = () => {
    const assignees = allTickets
      .filter(t => t.assignee)
      .map(t => t.assignee!)
      .filter((assignee, index, self) => 
        index === self.findIndex(a => a.id === assignee.id)
      );
    return assignees;
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const handleViewTicket = (ticketId: number) => {
    router.push(`/tickets/${ticketId}`);
  };

  const handleCreateTicket = () => {
    router.push('/tickets/create');
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mb-4"></div>
        <p className="text-gray-600">กำลังโหลด...</p>
      </div>
    );
  }

  const statusCounts = {
    ALL: tickets.length,
    PENDING: tickets.filter(t => t.status === 'PENDING').length,
    ACKNOWLEDGED: tickets.filter(t => t.status === 'ACKNOWLEDGED').length,
    IN_PROGRESS: tickets.filter(t => t.status === 'IN_PROGRESS').length,
    RESOLVED: tickets.filter(t => t.status === 'RESOLVED').length,
    REJECTED: tickets.filter(t => t.status === 'REJECTED').length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200">
      {/* Header */}
      <header className="bg-white shadow-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-br from-primary-500 to-primary-600 p-3 rounded-xl shadow-lg">
                <TicketIcon size={32} className="text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">ระบบแจ้งปัญหา</h1>
                <p className="text-sm text-gray-600 flex items-center gap-2">
                  {user.role === 'ADMIN' ? (
                    <><UserCog size={16} className="text-primary-500" /> <span>Admin: {user.fullName}</span></>
                  ) : (
                    <><User size={16} className="text-gray-500" /> <span>User: {user.fullName}</span></>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <NotificationBell userId={user.id} />
              
              {/* Admin Trash Toggle */}
              {user.role === 'ADMIN' && (
                <button 
                  onClick={() => setShowDeleted(!showDeleted)}
                  className={`px-4 py-2 rounded-xl font-bold shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2 ${
                    showDeleted 
                      ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white' 
                      : 'bg-gradient-to-r from-gray-500 to-gray-600 text-white'
                  }`}
                >
                  {showDeleted ? <Archive size={18} /> : <Trash2 size={18} />}
                  <span>{showDeleted ? 'ดูปกติ' : 'ถังขยะ'}</span>
                  {showDeleted && tickets.length > 0 && (
                    <span className="bg-white text-red-600 px-2 py-0.5 rounded-full text-xs font-bold">
                      {tickets.length}
                    </span>
                  )}
                </button>
              )}

              {user.role === 'USER' && (
                <button 
                  onClick={handleCreateTicket} 
                  className="bg-gradient-to-r from-primary-500 to-primary-600 text-white px-4 py-2 rounded-lg font-medium hover:from-primary-600 hover:to-primary-700 transition-all duration-200 shadow-lg hover:shadow-xl flex items-center gap-2"
                >
                  <Plus size={18} />
                  <span>แจ้งปัญหาใหม่</span>
                </button>
              )}
              <button 
                onClick={handleLogout} 
                className="text-gray-600 hover:text-red-600 px-4 py-2 rounded-lg font-medium hover:bg-red-50 transition-colors flex items-center gap-2"
              >
                <LogOut size={18} />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div 
            className={`bg-white rounded-xl shadow-md p-4 cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-1 ${
              filterStatus === 'ALL' ? 'ring-2 ring-primary-500 shadow-xl' : ''
            }`}
            onClick={() => setFilterStatus('ALL')}
          >
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gray-100 rounded-lg">
                <TicketIcon size={24} className="text-gray-600" />
              </div>
              <div>
                <h3 className="text-sm text-gray-600 font-medium">ทั้งหมด</h3>
                <p className="text-2xl font-bold text-gray-900">{statusCounts.ALL}</p>
              </div>
            </div>
          </div>
          <div 
            className={`bg-white rounded-xl shadow-md p-4 cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-1 border-l-4 ${
              filterStatus === 'PENDING' ? 'ring-2 ring-yellow-500 shadow-xl' : ''
            }`}
            onClick={() => setFilterStatus('PENDING')}
            style={{ borderLeftColor: getStatusColor('PENDING') }}
          >
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg" style={{ backgroundColor: `${getStatusColor('PENDING')}20` }}>
                <Clock size={24} style={{ color: getStatusColor('PENDING') }} />
              </div>
              <div>
                <h3 className="text-sm text-gray-600 font-medium">รอดำเนินการ</h3>
                <p className="text-2xl font-bold text-gray-900">{statusCounts.PENDING}</p>
              </div>
            </div>
          </div>
          <div 
            className={`bg-white rounded-xl shadow-md p-4 cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-1 border-l-4 ${
              filterStatus === 'ACKNOWLEDGED' ? 'ring-2 ring-blue-500 shadow-xl' : ''
            }`}
            onClick={() => setFilterStatus('ACKNOWLEDGED')}
            style={{ borderLeftColor: getStatusColor('ACKNOWLEDGED') }}
          >
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg" style={{ backgroundColor: `${getStatusColor('ACKNOWLEDGED')}20` }}>
                <Eye size={24} style={{ color: getStatusColor('ACKNOWLEDGED') }} />
              </div>
              <div>
                <h3 className="text-sm text-gray-600 font-medium">รับทราบแล้ว</h3>
                <p className="text-2xl font-bold text-gray-900">{statusCounts.ACKNOWLEDGED}</p>
              </div>
            </div>
          </div>
          <div 
            className={`bg-white rounded-xl shadow-md p-4 cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-1 border-l-4 ${
              filterStatus === 'IN_PROGRESS' ? 'ring-2 ring-purple-500 shadow-xl' : ''
            }`}
            onClick={() => setFilterStatus('IN_PROGRESS')}
            style={{ borderLeftColor: getStatusColor('IN_PROGRESS') }}
          >
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg" style={{ backgroundColor: `${getStatusColor('IN_PROGRESS')}20` }}>
                <Wrench size={24} style={{ color: getStatusColor('IN_PROGRESS') }} />
              </div>
              <div>
                <h3 className="text-sm text-gray-600 font-medium">กำลังแก้ไข</h3>
                <p className="text-2xl font-bold text-gray-900">{statusCounts.IN_PROGRESS}</p>
              </div>
            </div>
          </div>
          <div 
            className={`bg-white rounded-xl shadow-md p-4 cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-1 border-l-4 ${
              filterStatus === 'RESOLVED' ? 'ring-2 ring-green-500 shadow-xl' : ''
            }`}
            onClick={() => setFilterStatus('RESOLVED')}
            style={{ borderLeftColor: getStatusColor('RESOLVED') }}
          >
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg" style={{ backgroundColor: `${getStatusColor('RESOLVED')}20` }}>
                <CheckCircle2 size={24} style={{ color: getStatusColor('RESOLVED') }} />
              </div>
              <div>
                <h3 className="text-sm text-gray-600 font-medium">เสร็จสิ้น</h3>
                <p className="text-2xl font-bold text-gray-900">{statusCounts.RESOLVED}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filter Section */}
        <div className="bg-gradient-to-r from-white to-gray-50 rounded-2xl shadow-lg border-2 border-gray-100 p-6 mt-6 hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-xl">
                <Calendar size={24} className="text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">🔍 ค้นหาและกรองข้อมูล</h3>
                <p className="text-xs text-gray-500">ค้นหาและเลือกเงื่อนไขที่ต้องการ</p>
              </div>
            </div>
            {(searchText || filterAssignee !== 'ALL' || startDate || endDate) && (
              <button
                onClick={handleClearAllFilters}
                className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-bold hover:shadow-lg hover:scale-105 transition-all text-sm"
              >
                ล้างทั้งหมด
              </button>
            )}
          </div>
          
          {/* Search Box */}
          <div className="mb-4">
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-1">
              <Search size={16} className="text-primary-500" />
              ค้นหา (ชื่อเรื่อง, รายละเอียด, สถานที่)
            </label>
            <div className="relative">
              <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="พิมพ์คำค้นหา..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-primary-100 focus:border-primary-500 transition-all font-medium"
              />
              {searchText && (
                <button
                  onClick={() => setSearchText('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <XCircle size={20} />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {/* Assignee Filter (Admin only) */}
            {user?.role === 'ADMIN' && (
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-1">
                  <UserCog size={16} className="text-primary-500" />
                  ผู้รับผิดชอบ
                </label>
                <select
                  value={filterAssignee}
                  onChange={(e) => setFilterAssignee(e.target.value)}
                  className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-primary-100 focus:border-primary-500 transition-all font-medium"
                >
                  <option value="ALL">👥 ทั้งหมด</option>
                  <option value="UNASSIGNED">❌ ยังไม่มีผู้รับผิดชอบ</option>
                  {getUniqueAssignees().map(assignee => (
                    <option key={assignee.id} value={assignee.id}>
                      👤 {assignee.fullName}
                    </option>
                  ))}
                </select>
              </div>
            )}
            
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-1">
                <Clock size={16} className="text-primary-500" />
                ประเภทวันที่
              </label>
              <select 
                value={dateField}
                onChange={(e) => setDateField(e.target.value as 'createdAt' | 'updatedAt')}
                className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-primary-100 focus:border-primary-500 transition-all font-medium"
              >
                <option value="createdAt">📅 วันที่สร้าง</option>
                <option value="updatedAt">🔄 วันที่อัพเดท</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                จากวันที่
              </label>
              <input 
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-primary-100 focus:border-primary-500 transition-all font-medium"
              />
            </div>
            
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                ถึงวันที่
              </label>
              <input 
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-primary-100 focus:border-primary-500 transition-all font-medium"
              />
            </div>

            <div className="flex items-end">
              <button
                onClick={handleClearDateFilter}
                disabled={!startDate && !endDate}
                className="w-full px-4 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-bold hover:shadow-lg hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all flex items-center justify-center gap-2"
              >
                <XCircle size={18} />
                <span>ล้างตัวกรอง</span>
              </button>
            </div>
          </div>

          {(startDate || endDate) && (
            <div className="mt-5 p-4 bg-gradient-to-r from-primary-50 to-secondary-50 rounded-xl border-2 border-primary-200 shadow-sm">
              <p className="text-sm text-primary-900 font-medium">
                <span className="font-bold">🔍 กรองด้วย:</span>{' '}
                <span className="text-primary-700">
                  {dateField === 'createdAt' ? '📅 วันที่สร้าง' : '🔄 วันที่อัพเดท'}
                </span>
                {startDate && (
                  <span className="text-gray-700"> จาก <span className="font-bold">{new Date(startDate).toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' })}</span></span>
                )}
                {endDate && (
                  <span className="text-gray-700"> ถึง <span className="font-bold">{new Date(endDate).toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' })}</span></span>
                )}
                {' '}({tickets.length} รายการ)
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Tickets List */}
      <div className="max-w-7xl mx-auto px-6 pb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          {filterStatus === 'ALL' ? 'รายการทั้งหมด' : getStatusText(filterStatus as any)}
        </h2>
        
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mb-4"></div>
            <p className="text-gray-600">กำลังโหลด...</p>
          </div>
        ) : tickets.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl shadow-lg">
            <TicketIcon size={64} className="mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500 text-lg">ไม่มีรายการ</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tickets.map((ticket) => {
              const StatusIcon = getStatusIcon(ticket.status);
              return (
              <div
                key={ticket.id}
                className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer overflow-hidden hover:-translate-y-2 border-2 border-gray-100 hover:border-primary-300"
                onClick={() => handleViewTicket(ticket.id)}
              >
                {/* Status Bar */}
                <div 
                  className="h-2 w-full"
                  style={{ backgroundColor: getStatusColor(ticket.status) }}
                ></div>
                
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-bold text-gray-400 bg-gray-100 px-3 py-1 rounded-lg">
                      #{ ticket.id}
                    </span>
                    <span
                      className="px-4 py-1.5 rounded-xl text-xs font-bold text-white flex items-center gap-2 shadow-md"
                      style={{ backgroundColor: getStatusColor(ticket.status) }}
                    >
                      <StatusIcon size={16} />
                      <span>{getStatusText(ticket.status)}</span>
                    </span>
                  </div>
                  
                  <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-primary-600 transition-colors">
                    {ticket.title}
                  </h3>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-3 leading-relaxed">
                    {ticket.description}
                  </p>
                  
                  {ticket.imageUrls && ticket.imageUrls.length > 0 && (
                    <div className="mb-5">
                      <div className="relative rounded-xl overflow-hidden bg-gray-100 shadow-inner">
                        <img 
                          src={`http://localhost:3001${ticket.imageUrls[0]}`} 
                          alt="Issue preview" 
                          className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                        {ticket.imageUrls.length > 1 && (
                          <div className="absolute top-2 right-2 bg-black/70 text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                            <ImageIcon size={14} />
                            {ticket.imageUrls.length}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  
                  <div className="flex flex-wrap gap-2 mb-5">
                    {ticket.location && (
                      <span className="flex items-center gap-1.5 bg-gradient-to-r from-blue-50 to-blue-100 text-blue-700 px-3 py-1.5 rounded-lg text-xs font-medium border border-blue-200">
                        <MapPin size={14} />
                        <span>{ticket.location}</span>
                      </span>
                    )}
                    <span className="flex items-center gap-1.5 bg-gradient-to-r from-purple-50 to-purple-100 text-purple-700 px-3 py-1.5 rounded-lg text-xs font-medium border border-purple-200">
                      <Calendar size={14} />
                      <span>{formatDate(ticket.createdAt)}</span>
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between pt-4 border-t-2 border-gray-100">
                    <div className="flex items-center gap-2 text-sm text-gray-700">
                      <div className="w-8 h-8 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center">
                        <User size={16} className="text-gray-600" />
                      </div>
                      <span className="font-medium">{ticket.reporter.fullName}</span>
                    </div>
                    {ticket.assignee && (
                      <div className="flex items-center gap-2 text-sm text-primary-700">
                        <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-primary-500 rounded-full flex items-center justify-center">
                          <UserCog size={16} className="text-white" />
                        </div>
                        <span className="font-bold">{ticket.assignee.fullName}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
