'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import { Upload, X, FileText, MapPin, Image as ImageIcon, ArrowLeft, Check, Loader2 } from 'lucide-react';

export default function CreateTicketPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setError('');
    setLoading(true);

    try {
      // Upload images first if selected
      let imageUrls: string[] = [];
      if (selectedFiles.length > 0) {
        setUploading(true);
        try {
          const uploadResult = await api.uploadMultipleImages(selectedFiles);
          imageUrls = uploadResult.imageUrls;
        } catch (uploadError: any) {
          throw new Error('ไม่สามารถอัพโหลดรูปภาพได้: ' + uploadError.message);
        } finally {
          setUploading(false);
        }
      }

      // Create ticket
      await api.createTicket({
        title: form.title,
        description: form.description,
        location: form.location || undefined,
        imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
        reporterId: user.id,
      });
      
      alert('✅ แจ้งปัญหาเรียบร้อยแล้ว!');
      router.push('/dashboard');
    } catch (error: any) {
      setError(error.message || 'เกิดข้อผิดพลาดในการสร้าง Ticket');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    router.push('/dashboard');
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    // Check total count (max 5)
    if (selectedFiles.length + files.length > 5) {
      setError('สามารถอัปโหลดได้สูงสุด 5 ภาพ');
      return;
    }

    // Validate each file
    for (const file of files) {
      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError(`ไฟล์ ${file.name} มีขนาดเกิน 5MB`);
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        setError(`ไฟล์ ${file.name} ไม่ใช่รูปภาพ`);
        return;
      }
    }

    // Add new files
    const newFiles = [...selectedFiles, ...files];
    setSelectedFiles(newFiles);
    
    // Create previews
    const newPreviews = [...imagePreviews];
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        newPreviews.push(reader.result as string);
        setImagePreviews([...newPreviews]);
      };
      reader.readAsDataURL(file);
    });
    
    setError('');
  };

  const removeImage = (index: number) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    const newPreviews = imagePreviews.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    setImagePreviews(newPreviews);
  };

  // แสดง loading screen ขณะตรวจสอบ auth
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col items-center justify-center">
        <Loader2 size={48} className="text-primary-500 animate-spin mb-4" />
        <p className="text-gray-600">กำลังโหลด...</p>
      </div>
    );
  }

  // ถ้าไม่มี user ให้ redirect (ควรทำใน useEffect แต่เผื่อไว้)
  if (!user) {
    router.push('/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8 animate-slide-up">
          <div className="flex items-center gap-4 mb-6">
            <button 
              onClick={handleCancel} 
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50" 
              disabled={loading}
            >
              <ArrowLeft size={24} className="text-gray-600" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">แจ้งปัญหาใหม่</h1>
              <p className="text-gray-600">กรอกรายละเอียดปัญหาที่พบ</p>
            </div>
          </div>
          
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-lg flex items-center gap-3 animate-shake">
              <X size={20} className="text-red-500" />
              <span className="text-red-700">{error}</span>
            </div>
          )}
        
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                <FileText size={18} className="text-primary-500" />
                <span>หัวข้อปัญหา *</span>
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
                placeholder="เช่น คอมพิวเตอร์เปิดไม่ติด"
                required
                minLength={3}
                disabled={loading || uploading}
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                <FileText size={18} className="text-primary-500" />
                <span>รายละเอียดปัญหา *</span>
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all resize-none disabled:bg-gray-100 disabled:cursor-not-allowed"
                placeholder="อธิบายปัญหาที่พบโดยละเอียด..."
                required
                minLength={10}
                rows={5}
                disabled={loading || uploading}
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                <MapPin size={18} className="text-primary-500" />
                <span>สถานที่</span>
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
                placeholder="เช่น ห้อง 301, อาคาร A"
                disabled={loading || uploading}
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                <ImageIcon size={18} className="text-primary-500" />
                <span>แนบรูปภาพ (สูงสุด 5 ภาพ)</span>
                {selectedFiles.length > 0 && (
                  <span className="text-xs bg-primary-100 text-primary-700 px-2 py-1 rounded-full font-bold">
                    {selectedFiles.length}/5
                  </span>
                )}
              </label>
              
              {/* Image Previews Grid */}
              {imagePreviews.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                  {imagePreviews.map((preview, index) => (
                    <div key={index} className="relative group">
                      <img 
                        src={preview} 
                        alt={`Preview ${index + 1}`} 
                        className="w-full h-40 object-cover rounded-lg shadow-md border-2 border-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-lg hover:bg-red-600 transition-all opacity-0 group-hover:opacity-100 shadow-lg disabled:opacity-50"
                        disabled={loading || uploading}
                        title="ลบรูปนี้"
                      >
                        <X size={16} />
                      </button>
                      <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-bold">
                        {index + 1}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Upload Area */}
              {selectedFiles.length < 5 && (
                <label className="block cursor-pointer">
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                    onChange={handleImageChange}
                    multiple
                    className="hidden"
                    disabled={loading || uploading}
                  />
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-500 hover:bg-primary-50 transition-all">
                    <Upload size={40} className="mx-auto mb-3 text-gray-400" />
                    <p className="text-gray-700 font-medium mb-1">
                      คลิกเพื่ออัพโหลดรูปภาพ
                    </p>
                    <p className="text-sm text-gray-500">
                      PNG, JPG, GIF หรือ WebP • สูงสุด 5 ภาพ • แต่ละภาพไม่เกิน 5MB
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                      💡 คุณสามารถเลือกหลายไฟล์พร้อมกันได้
                    </p>
                  </div>
                </label>
              )}
              
              {selectedFiles.length >= 5 && (
                <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-4 text-center">
                  <p className="text-yellow-800 font-medium">
                    ✅ อัปโหลดครบ 5 ภาพแล้ว
                  </p>
                  <p className="text-sm text-yellow-600 mt-1">
                    ลบภาพบางภาพออกถ้าต้องการเปลี่ยน
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={handleCancel}
                className="flex-1 bg-gray-100 text-gray-700 px-6 py-3 rounded-lg font-semibold hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={loading || uploading}
              >
                <X size={18} />
                <span>ยกเลิก</span>
              </button>
              <button
                type="submit"
                className="flex-1 bg-gradient-to-r from-primary-500 to-primary-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-primary-600 hover:to-primary-700 transition-all duration-200 shadow-lg hover:shadow-xl flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={loading || uploading}
              >
                {uploading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>กำลังอัพโหลด...</span>
                  </>
                ) : loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>กำลังบันทึก...</span>
                  </>
                ) : (
                  <>
                    <Check size={18} />
                    <span>บันทึก</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
