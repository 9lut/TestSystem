'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Ticket } from '@/types';
import { api } from '@/lib/api';
import { getStatusText, getStatusColor, getStatusIcon, formatDate } from '@/lib/utils';
import {
  ArrowLeft,
  User,
  UserCog,
  Calendar,
  MessageSquare,
  Send,
  Loader2,
  MapPin,
  Image as ImageIcon,
  Clock,
  Eye,
  Wrench,
  CheckCircle2,
  XCircle,
  Trash2,
  RefreshCw
} from 'lucide-react';

interface PageProps {
  params: {
    id: string;
  };
}

export default function TicketDetailPage({ params }: PageProps) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [messageText, setMessageText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    // รอให้ auth loading เสร็จก่อน
    if (authLoading) return;

    if (!user) {
      router.push('/login');
      return;
    }
    loadTicket();
  }, [params.id, user, authLoading]);

  const loadTicket = async () => {
    try {
      const data = await api.getTicket(Number(params.id));
      setTicket(data);
    } catch (error) {
      console.error('Error loading ticket:', error);
      alert('ไม่พบ Ticket นี้');
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!user || !ticket || user.role !== 'ADMIN' || !selectedStatus) return;

    const confirmMsg = `ต้องการเปลี่ยนสถานะเป็น "${getStatusText(selectedStatus as any)}" ใช่หรือไม่?`;
    if (!confirm(confirmMsg)) return;

    try {
      await api.updateTicketStatus(ticket.id, {
        status: selectedStatus as any,
        assigneeId: user.id,
      });
      await loadTicket();
      setSelectedStatus('');
      alert('✅ อัพเดทสถานะเรียบร้อย');
    } catch (error: any) {
      alert('❌ เกิดข้อผิดพลาด: ' + error.message);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !ticket || !messageText.trim() || user.role !== 'ADMIN') return;

    setSubmitting(true);
    try {
      await api.sendAdminMessage(ticket.id, {
        message: messageText,
        adminId: user.id,
      });
      setMessageText('');
      await loadTicket();
      alert('✅ ส่งข้อความถึงผู้แจ้งเรียบร้อย');
    } catch (error: any) {
      alert('เกิดข้อผิดพลาด: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard');
  };

  const handleDeleteTicket = async () => {
    if (!user || !ticket || user.role !== 'ADMIN') return;

    const confirmMsg = `⚠️ ต้องการย้าย Ticket "${ticket.title}" ไปถังขยะใช่หรือไม่?\n\n(สามารถกู้คืนได้ภายหลัง)`;
    if (!confirm(confirmMsg)) return;

    setDeleting(true);
    try {
      await api.deleteTicket(ticket.id, user.id);
      alert('✅ ย้าย Ticket ไปถังขยะเรียบร้อย');
      router.push('/dashboard');
    } catch (error: any) {
      alert('❌ เกิดข้อผิดพลาด: ' + error.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleRestoreTicket = async () => {
    if (!user || !ticket || user.role !== 'ADMIN') return;

    const confirmMsg = `♻️ ต้องการกู้คืน Ticket "${ticket.title}" ใช่หรือไม่?`;
    if (!confirm(confirmMsg)) return;

    setDeleting(true);
    try {
      await api.restoreTicket(ticket.id, user.id);
      await loadTicket(); // Reload to show restored state
      alert('✅ กู้คืน Ticket เรียบร้อย');
    } catch (error: any) {
      alert('❌ เกิดข้อผิดพลาด: ' + error.message);
    } finally {
      setDeleting(false);
    }
  };

  // แสดง loading screen ขณะรอ auth หรือรอโหลด ticket
  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col items-center justify-center p-6">
        <Loader2 size={48} className="text-primary-500 animate-spin mb-4" />
        <p className="text-gray-600">กำลังโหลด...</p>
      </div>
    );
  }

  // ถ้า auth เสร็จแล้วแต่ไม่มี user ให้ไป login (ไม่ควรถึงจุดนี้เพราะมี useEffect redirect แล้ว)
  if (!user) {
    return null;
  }

  if (!ticket) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-6">
        <div className="bg-white p-8 rounded-2xl shadow-lg text-center">
          <XCircle size={48} className="text-red-500 mx-auto mb-4" />
          <p className="text-gray-900 font-semibold">ไม่พบ Ticket</p>
        </div>
      </div>
    );
  }

  const canUpdateStatus = user?.role === 'ADMIN';
  const statusActions = {
    PENDING: ['ACKNOWLEDGED', 'REJECTED'],
    ACKNOWLEDGED: ['IN_PROGRESS', 'REJECTED'],
    IN_PROGRESS: ['RESOLVED'],
    RESOLVED: [],
    REJECTED: [],
  };

  const StatusIcon = getStatusIcon(ticket.status);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-gray-50 to-secondary-50">
      <div className="max-w-5xl mx-auto p-6">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 px-4 py-2 mb-6 text-gray-700 hover:text-primary-600 bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 group border-2 border-gray-100 hover:border-primary-300 hover:-translate-x-1"
          >
            <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
            <span className="font-semibold">กลับหน้าหลัก</span>
          </button>

          <div className="bg-white rounded-2xl shadow-xl p-6 border-2 border-gray-100">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-start gap-4 flex-1">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-600 flex items-center justify-center shadow-lg flex-shrink-0">
                  <StatusIcon size={28} className="text-white" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="text-sm font-bold text-gray-500 bg-gray-100 px-3 py-1 rounded-lg">
                      #{ticket.id}
                    </span>
                    {ticket.isDeleted && (
                      <span className="text-xs font-bold text-red-600 bg-red-100 px-3 py-1 rounded-lg border-2 border-red-300 flex items-center gap-1">
                        <Trash2 size={14} />
                        ถูกลบแล้ว
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">
                    {ticket.title}
                  </h1>
                </div>
              </div>
              <div className="flex flex-col gap-2 items-end">
                <span
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-white shadow-lg flex items-center gap-2 hover:scale-105 transition-transform"
                  style={{ backgroundColor: getStatusColor(ticket.status) }}
                >
                  <StatusIcon size={18} />
                  {getStatusText(ticket.status)}
                </span>
                
                {/* Admin Delete/Restore Button */}
                {user.role === 'ADMIN' && (
                  <div>
                    {ticket.isDeleted ? (
                      <button
                        onClick={handleRestoreTicket}
                        disabled={deleting}
                        className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold shadow-md hover:shadow-lg transition-all hover:scale-105 disabled:opacity-50 flex items-center gap-2 text-sm"
                      >
                        {deleting ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            กำลังกู้คืน...
                          </>
                        ) : (
                          <>
                            <RefreshCw size={16} />
                            กู้คืน
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        onClick={handleDeleteTicket}
                        disabled={deleting}
                        className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-bold shadow-md hover:shadow-lg transition-all hover:scale-105 disabled:opacity-50 flex items-center gap-2 text-sm"
                      >
                        {deleting ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            กำลังลบ...
                          </>
                        ) : (
                          <>
                            <Trash2 size={16} />
                            ลบ
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Ticket Info */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border-2 border-gray-100 hover:shadow-xl transition-shadow">
          <h2 className="text-xl font-bold text-gray-900 mb-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-md">
              <MessageSquare size={20} className="text-white" />
            </div>
            รายละเอียด
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border-2 border-gray-200 hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-400 to-gray-500 flex items-center justify-center flex-shrink-0">
                <User size={18} className="text-white" />
              </div>
              <div>
                <span className="text-xs text-gray-500 block font-medium">ผู้แจ้ง</span>
                <span className="text-gray-900 font-bold">{ticket.reporter.fullName}</span>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl border-2 border-purple-200 hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                <Calendar size={18} className="text-white" />
              </div>
              <div>
                <span className="text-xs text-purple-600 block font-medium">วันที่แจ้ง</span>
                <span className="text-gray-900 font-bold">{formatDate(ticket.createdAt)}</span>
              </div>
            </div>
            {ticket.assignee && (
              <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-primary-50 to-primary-100 rounded-xl border-2 border-primary-200 hover:shadow-md transition-shadow">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center flex-shrink-0">
                  <UserCog size={18} className="text-white" />
                </div>
                <div>
                  <span className="text-xs text-primary-600 block font-medium">ผู้รับผิดชอบ</span>
                  <span className="text-gray-900 font-bold">{ticket.assignee.fullName}</span>
                </div>
              </div>
            )}
            {ticket.location && (
              <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border-2 border-blue-200 hover:shadow-md transition-shadow">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center flex-shrink-0">
                  <MapPin size={18} className="text-white" />
                </div>
                <div>
                  <span className="text-xs text-blue-600 block font-medium">สถานที่</span>
                  <span className="text-gray-900 font-bold">{ticket.location}</span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <MessageSquare size={18} className="text-gray-600" />
              รายละเอียดปัญหา:
            </h3>
            <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-5 rounded-xl border-2 border-gray-200">
              <p className="text-gray-800 leading-relaxed whitespace-pre-wrap font-medium">{ticket.description}</p>
            </div>
          </div>

          {ticket.imageUrls && ticket.imageUrls.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <ImageIcon size={20} className="text-primary-500" />
                รูปภาพประกอบ ({ticket.imageUrls.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {ticket.imageUrls.map((imageUrl, index) => (
                  <div 
                    key={index} 
                    className="relative rounded-xl overflow-hidden shadow-lg border-2 border-gray-200 hover:shadow-2xl transition-all group"
                  >
                    <img
                      src={`http://localhost:3001${imageUrl}`}
                      alt={`Ticket image ${index + 1}`}
                      className="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-300"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    <div className="absolute bottom-2 left-2 bg-black/70 text-white px-3 py-1 rounded-lg text-sm font-bold">
                      {index + 1} / {ticket.imageUrls.length}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Admin Actions */}
        {canUpdateStatus && statusActions[ticket.status].length > 0 && (
          <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-lg p-6 mb-6 border-2 border-primary-200 hover:shadow-xl transition-shadow">
            <h2 className="text-xl font-bold text-gray-900 mb-5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-secondary-600 flex items-center justify-center shadow-md">
                <UserCog size={20} className="text-white" />
              </div>
              จัดการสถานะ
              <span className="text-sm font-normal text-white bg-gradient-to-r from-primary-500 to-primary-600 px-3 py-1 rounded-full">ADMIN</span>
            </h2>

            <div className="flex flex-col md:flex-row gap-4">
              {/* Dropdown สถานะ */}
              <div className="flex-1">
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  เลือกสถานะใหม่
                </label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full px-4 py-3 bg-white border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-4 focus:ring-primary-100 focus:border-primary-500 transition-all font-medium text-gray-900"
                >
                  <option value="">-- เลือกสถานะ --</option>
                  {statusActions[ticket.status].map((status) => {
                    const Icon = getStatusIcon(status as any);
                    return (
                      <option key={status} value={status}>
                        {getStatusText(status as any)}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* ปุ่มยืนยัน */}
              <div className="flex items-end">
                <button
                  onClick={handleUpdateStatus}
                  disabled={!selectedStatus}
                  className="px-8 py-3 bg-gradient-to-r from-primary-500 via-primary-600 to-secondary-600 text-white rounded-xl font-bold shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center gap-2 whitespace-nowrap"
                  style={{
                    backgroundColor: selectedStatus ? getStatusColor(selectedStatus as any) : undefined
                  }}
                >
                  <CheckCircle2 size={20} />
                  อัพเดทสถานะ
                </button>
              </div>
            </div>

            {selectedStatus && (
              <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl border-2 border-blue-200">
                <p className="text-sm text-gray-700">
                  💡 <strong>คุณกำลังจะเปลี่ยนสถานะเป็น:</strong>{' '}
                  <span
                    className="font-bold px-3 py-1 rounded-lg text-white"
                    style={{ backgroundColor: getStatusColor(selectedStatus as any) }}
                  >
                    {getStatusText(selectedStatus as any)}
                  </span>
                </p>
              </div>
            )}
          </div>
        )}

        {/* Admin Messages */}
        <div className="bg-white rounded-2xl shadow-lg p-6 animate-slide-up border-2 border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center shadow-md">
                <MessageSquare size={20} className="text-white" />
              </div>
              <span>ข้อความจาก Admin</span>
              <span className="text-sm font-normal text-gray-500">({ticket.adminMessages?.length || 0})</span>
            </h2>
          </div>

          <div className="space-y-4 mb-6">
            {ticket.adminMessages && ticket.adminMessages.length > 0 ? (
              ticket.adminMessages.map((message) => (
                <div
                  key={message.id}
                  className="bg-gradient-to-br from-blue-50 via-blue-50 to-purple-50 rounded-xl p-5 border-2 border-blue-100 hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
                >
                  <div className="flex items-start gap-4">
                    {/* Admin Avatar */}
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-secondary-600 flex items-center justify-center shadow-lg flex-shrink-0">
                      <UserCog size={24} className="text-white" />
                    </div>

                    <div className="flex-1">
                      {/* Header */}
                      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <strong className="text-gray-900 text-lg">{message.admin.fullName}</strong>
                          <span className="px-3 py-1 bg-gradient-to-r from-primary-500 to-primary-600 text-white text-xs font-bold rounded-full shadow-sm">
                            ADMIN
                          </span>
                        </div>
                        <span className="text-sm text-gray-600 flex items-center gap-1.5 bg-white px-3 py-1 rounded-lg shadow-sm">
                          <Clock size={16} />
                          {formatDate(message.createdAt)}
                        </span>
                      </div>

                      {/* Message Content */}
                      <div className="bg-white rounded-lg p-4 shadow-sm border border-blue-200">
                        <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">{message.message}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border-2 border-dashed border-gray-300">
                <MessageSquare size={48} className="text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">ยังไม่มีข้อความจาก Admin</p>
                <p className="text-sm text-gray-400 mt-1">Admin จะตอบกลับเมื่อมีการอัพเดท</p>
              </div>
            )}
          </div>

          {/* Admin Message Form (Admin Only) */}
          {user.role === 'ADMIN' && (
            <form onSubmit={handleSendMessage} className="space-y-4 pt-4 border-t-2 border-gray-200">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                  <Send size={16} className="text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">ส่งข้อความถึงผู้แจ้ง</h3>
              </div>

              <textarea
                placeholder="พิมพ์ข้อความที่ต้องการส่งถึงผู้แจ้ง... (เฉพาะ Admin)"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                rows={4}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-primary-100 focus:border-primary-500 transition-all resize-none"
                disabled={submitting}
                required
              />

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-primary-500 via-primary-600 to-secondary-600 text-white py-3.5 rounded-xl font-bold hover:shadow-2xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
                disabled={submitting || !messageText.trim()}
              >
                {submitting ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    กำลังส่งข้อความ...
                  </>
                ) : (
                  <>
                    <Send size={20} />
                    ส่งข้อความ
                  </>
                )}
              </button>

              <p className="text-xs text-gray-500 text-center">
                ผู้แจ้งจะได้รับการแจ้งเตือนทันที เมื่อคุณส่งข้อความ
              </p>
            </form>
          )}

          {user.role !== 'ADMIN' && (
            <div className="hidden text-center py-6 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border-2 border-gray-200">
              <UserCog size={32} className="text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600 font-medium">เฉพาะ Admin สามารถส่งข้อความได้</p>
              <p className="text-sm text-gray-500 mt-1">คุณจะได้รับการแจ้งเตือนเมื่อ Admin ตอบกลับ 🔔</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
