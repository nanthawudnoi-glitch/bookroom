import React, { useState, useEffect } from 'react';
import { Room, UserProfile, Booking, Amenity } from '../types';
import { X, Calendar, Clock, FileText, CheckCircle2, User, Building, Plus, Minus, Sofa, Phone } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, onSnapshot, query, orderBy, getDocs, where } from 'firebase/firestore';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

interface BookingModalProps {
  room: Room;
  profile: UserProfile;
  onClose: () => void;
}

export default function BookingModal({ room, profile, onClose }: BookingModalProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [selectedAmenities, setSelectedAmenities] = useState<{ [key: string]: number }>({});
  
  const [formData, setFormData] = useState({
    startDate: '',
    startTime: '08:00',
    endDate: '',
    endTime: '16:30',
    purpose: '',
    bookerName: profile.displayName,
    department: '',
    phoneNumber: '',
  });

  useEffect(() => {
    const q = query(collection(db, 'amenities'), orderBy('name'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAmenities(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Amenity)));
    });
    return () => unsubscribe();
  }, []);

  const handleQuantityChange = (name: string, delta: number) => {
    setSelectedAmenities(prev => {
      const current = prev[name] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const { [name]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [name]: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`);
      const endDateTime = new Date(`${formData.endDate}T${formData.endTime}`);

      if (endDateTime <= startDateTime) {
        alert('เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่มต้น');
        setLoading(false);
        return;
      }

      // Check for overlapping bookings
      const bookingsQuery = query(
        collection(db, 'bookings'),
        where('roomId', '==', room.id)
      );
      
      const querySnapshot = await getDocs(bookingsQuery);
      const existingBookings = querySnapshot.docs.map(doc => doc.data() as Booking);
      
      const hasOverlap = existingBookings.some(existing => {
        // Skip rejected bookings
        if (existing.status === 'rejected') return false;
        
        const existingStart = new Date(existing.startDate);
        const existingEnd = new Date(existing.endDate);
        
        return (startDateTime < existingEnd && endDateTime > existingStart);
      });

      if (hasOverlap) {
        alert('ขออภัย ห้องประชุม/พื้นที่ไม่ว่างในช่วงเวลาที่เลือก กรุณาตรวจสอบตารางเวลาอีกครั้ง');
        setLoading(false);
        return;
      }

      const requestedAmenities = Object.entries(selectedAmenities).map(([name, quantity]) => ({
        name,
        quantity: quantity as number
      }));

      const booking: Omit<Booking, 'id'> = {
        roomId: room.id,
        roomName: room.name,
        userId: profile.uid,
        userName: profile.displayName,
        userEmail: profile.email,
        bookerName: formData.bookerName,
        department: formData.department,
        phoneNumber: formData.phoneNumber,
        purpose: formData.purpose,
        startDate: startDateTime.toISOString(),
        endDate: endDateTime.toISOString(),
        status: 'pending',
        createdAt: new Date().toISOString(),
        requestedAmenities,
      };

      await addDoc(collection(db, 'bookings'), booking);
      setSuccess(true);
      setTimeout(onClose, 2000);
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการจอง กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative bg-white w-full max-w-2xl rounded-[32px] overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300 max-h-[90vh] flex flex-col">
        {success ? (
          <div className="p-12 text-center">
            <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-emerald-600" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-[#1a1a1a] mb-2">ส่งคำขอจองเรียบร้อยแล้ว</h2>
            <p className="text-gray-500">กรุณารอการอนุมัติจากเจ้าหน้าที่</p>
          </div>
        ) : (
          <>
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-ovec-red rounded-xl flex items-center justify-center shadow-md shadow-ovec-red/20">
                  <Calendar className="w-5 h-5 text-ovec-gold-light" />
                </div>
                <div>
                  <h2 className="font-serif font-bold text-slate-900">จองห้องประชุม</h2>
                  <p className="text-xs text-ovec-red font-medium italic">{room.name}</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <User className="w-3 h-3" /> ชื่อผู้จอง
                  </label>
                  <input
                    required
                    type="text"
                    value={formData.bookerName}
                    onChange={(e) => setFormData({ ...formData, bookerName: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                    placeholder="ระบุชื่อ-นามสกุล"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Building className="w-3 h-3" /> หน่วยงาน/แผนก
                  </label>
                  <input
                    required
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                    placeholder="เช่น แผนกวิชาคอมพิวเตอร์ธุรกิจ"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Phone className="w-3 h-3" /> เบอร์โทรศัพท์
                  </label>
                  <input
                    required
                    type="tel"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                    placeholder="ระบุเบอร์โทรศัพท์ที่ติดต่อได้"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Calendar className="w-3 h-3" /> วันที่เริ่มต้น
                  </label>
                  <input
                    required
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value, endDate: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Clock className="w-3 h-3" /> เวลาเริ่มต้น
                  </label>
                  <input
                    required
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Calendar className="w-3 h-3" /> วันที่สิ้นสุด
                  </label>
                  <input
                    required
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Clock className="w-3 h-3" /> เวลาสิ้นสุด
                  </label>
                  <input
                    required
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <FileText className="w-3 h-3" /> วัตถุประสงค์การใช้
                </label>
                <textarea
                  required
                  rows={2}
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  placeholder="ระบุรายละเอียดกิจกรรมหรือโครงการ..."
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all resize-none"
                />
              </div>

              <div className="space-y-4">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <Sofa className="w-3 h-3" /> สิ่งอำนวยความสะดวกเพิ่มเติม
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {amenities.map((amenity) => (
                    <div key={amenity.id} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <span className="text-sm font-medium text-slate-700">{amenity.name}</span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(amenity.name, -1)}
                          className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 hover:text-ovec-red transition-colors"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-6 text-center font-bold text-slate-900">
                          {selectedAmenities[amenity.name] || 0}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(amenity.name, 1)}
                          className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 hover:text-ovec-red transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 flex gap-4 flex-shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-4 px-6 rounded-2xl border border-slate-200 text-slate-500 font-medium hover:bg-slate-50 transition-all"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-[2] bg-ovec-red hover:bg-red-900 text-white py-4 px-6 rounded-2xl font-medium shadow-lg shadow-ovec-red/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  ยืนยันการจอง
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
