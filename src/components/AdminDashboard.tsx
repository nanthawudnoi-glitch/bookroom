import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, onSnapshot, orderBy, doc, updateDoc } from 'firebase/firestore';
import { Booking, UserProfile, BookingStatus } from '../types';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  User, 
  FileText, 
  Calendar,
  MessageSquare,
  Loader2,
  ShieldCheck,
  Building2,
  Monitor,
  Phone
} from 'lucide-react';
import { cn } from '../lib/utils';

interface AdminDashboardProps {
  profile: UserProfile;
}

export default function AdminDashboard({ profile }: AdminDashboardProps) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'bookings'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const bookingData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
      setBookings(bookingData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'bookings');
    });
    return () => unsubscribe();
  }, []);

  const handleStatusUpdate = async (id: string, action: 'approve' | 'reject') => {
    const booking = bookings.find(b => b.id === id);
    if (!booking) return;

    let nextStatus: BookingStatus = 'rejected';
    let updateData: any = {};

    if (action === 'reject') {
      const comment = prompt('ระบุเหตุผลที่ปฏิเสธ (ถ้ามี):');
      if (comment === null) return;
      nextStatus = 'rejected';
      updateData = {
        status: nextStatus,
        adminComment: comment || '',
      };
    } else {
      // Approval logic based on role
      if (profile.role === 'head_buildings') {
        nextStatus = 'review_media';
        updateData = {
          status: nextStatus,
          buildingsReviewer: profile.displayName,
        };
      } else if (profile.role === 'head_media') {
        nextStatus = 'approved';
        updateData = {
          status: nextStatus,
          mediaReviewer: profile.displayName,
        };
      } else if (profile.role === 'admin') {
        // Admin can skip or complete steps
        if (booking.status === 'pending') {
          nextStatus = 'review_media';
          updateData = { status: nextStatus, buildingsReviewer: `Admin (${profile.displayName})` };
        } else if (booking.status === 'review_media') {
          nextStatus = 'approved';
          updateData = { status: nextStatus, mediaReviewer: `Admin (${profile.displayName})` };
        }
      }
    }

    setProcessingId(id);
    try {
      await updateDoc(doc(db, 'bookings', id), updateData);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${id}`);
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-ovec-red" />
      </div>
    );
  }

  // Filter bookings based on role
  const getPendingForRole = () => {
    if (profile.role === 'head_buildings') {
      return bookings.filter(b => b.status === 'pending');
    }
    if (profile.role === 'head_media') {
      return bookings.filter(b => b.status === 'review_media');
    }
    if (profile.role === 'admin') {
      return bookings.filter(b => b.status === 'pending' || b.status === 'review_media');
    }
    return [];
  };

  const pendingBookings = getPendingForRole();
  const historyBookings = bookings.filter(b => !pendingBookings.find(p => p.id === b.id));

  const getStatusLabel = (status: BookingStatus) => {
    switch (status) {
      case 'pending': return 'รอการกลั่นกรอง (อาคารสถานที่)';
      case 'review_media': return 'รอการกลั่นกรอง (สื่อการสอน)';
      case 'approved': return 'อนุมัติแล้ว';
      case 'rejected': return 'ปฏิเสธ';
      default: return status;
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif font-bold text-slate-900 mb-2">จัดการคำขอจอง</h1>
          <p className="text-ovec-red italic font-medium">
            {profile.role === 'head_buildings' && 'ขั้นตอนที่ 1: กลั่นกรองโดยหัวหน้างานอาคารสถานที่'}
            {profile.role === 'head_media' && 'ขั้นตอนที่ 2: กลั่นกรองโดยหัวหน้างานสื่อการเรียนการสอน'}
            {profile.role === 'admin' && 'ผู้ดูแลระบบ: ตรวจสอบและอนุมัติทุกขั้นตอน'}
          </p>
        </div>
        <div className="hidden md:flex items-center gap-2 bg-white px-4 py-2 rounded-2xl border border-slate-100 shadow-sm">
          <ShieldCheck className="w-4 h-4 text-ovec-red" />
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">{profile.role}</span>
        </div>
      </div>

      {/* Approval Chain Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600 font-bold text-xs">1</div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">ขั้นที่ 1</p>
            <p className="text-sm font-bold text-slate-700">หัวหน้างานอาคารสถานที่</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center text-purple-600 font-bold text-xs">2</div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">ขั้นที่ 2</p>
            <p className="text-sm font-bold text-slate-700">หัวหน้างานสื่อการเรียนการสอน</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600 font-bold text-xs">3</div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">ขั้นสุดท้าย</p>
            <p className="text-sm font-bold text-slate-700">ผู้อำนวยการ/ผู้ดูแลระบบ</p>
          </div>
        </div>
      </div>

      {/* Pending Requests */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <h2 className="text-2xl font-serif font-bold text-slate-900">คำขอที่รอการตรวจสอบ ({pendingBookings.length})</h2>
        </div>

        {pendingBookings.length === 0 ? (
          <div className="bg-white rounded-[32px] p-12 text-center border border-slate-100 shadow-sm">
            <p className="text-slate-400 italic">ไม่มีคำขอที่รอการตรวจสอบในขณะนี้</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {pendingBookings.map((booking) => (
              <div key={booking.id} className="bg-white rounded-[32px] p-8 shadow-xl shadow-black/5 border border-slate-100">
                <div className="flex flex-col lg:flex-row gap-8">
                  <div className="flex-1 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-2xl font-serif font-bold text-slate-900">{booking.roomName}</h3>
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-[10px] font-bold uppercase tracking-wider">
                          {booking.status === 'pending' ? 'Step 1' : 'Step 2'}
                        </span>
                        <span className="text-xs font-medium text-amber-600">{getStatusLabel(booking.status)}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-center gap-3 text-sm text-slate-500">
                        <User className="w-4 h-4 text-ovec-red" />
                        <div>
                          <p className="font-bold text-slate-700">{booking.bookerName}</p>
                          <div className="flex items-center gap-2 text-xs">
                            <span>{booking.department}</span>
                            <span className="text-slate-300">|</span>
                            <span className="flex items-center gap-1"><Phone className="w-2 h-2" /> {booking.phoneNumber}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-sm text-slate-500">
                        <Calendar className="w-4 h-4 text-ovec-red" />
                        <div>
                          <p className="font-bold text-slate-700">{format(new Date(booking.startDate), 'd MMM yyyy', { locale: th })}</p>
                          <p className="text-xs">{format(new Date(booking.startDate), 'HH:mm')} - {format(new Date(booking.endDate), 'HH:mm')} น.</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        <div className="flex items-center gap-2 text-xs font-bold text-ovec-red uppercase tracking-wider mb-2">
                          <FileText className="w-3 h-3" /> วัตถุประสงค์
                        </div>
                        <p className="text-sm text-slate-600">{booking.purpose}</p>
                      </div>

                      {booking.requestedAmenities && booking.requestedAmenities.length > 0 && (
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                          <div className="flex items-center gap-2 text-xs font-bold text-ovec-red uppercase tracking-wider mb-2">
                            <Monitor className="w-3 h-3" /> สิ่งอำนวยความสะดวกที่ขอเพิ่ม
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {booking.requestedAmenities.map((item, idx) => (
                              <span key={idx} className="bg-white px-2 py-1 rounded-lg text-xs border border-slate-200 text-slate-600">
                                {item.name}: <span className="font-bold text-ovec-red">{item.quantity}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {booking.buildingsReviewer && (
                      <div className="flex items-center gap-2 text-[10px] text-emerald-600 font-bold uppercase">
                        <Building2 className="w-3 h-3" /> ผ่านการกลั่นกรองโดย: {booking.buildingsReviewer}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-row lg:flex-col gap-3 justify-center lg:w-48">
                    <button
                      onClick={() => handleStatusUpdate(booking.id, 'approve')}
                      disabled={!!processingId}
                      className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-3 px-4 rounded-2xl font-medium transition-all shadow-lg shadow-emerald-600/10 disabled:opacity-50"
                    >
                      {processingId === booking.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      {booking.status === 'pending' ? 'ผ่านการกลั่นกรอง' : 'อนุมัติการจอง'}
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(booking.id, 'reject')}
                      disabled={!!processingId}
                      className="flex-1 flex items-center justify-center gap-2 bg-white border border-red-200 text-red-600 hover:bg-red-50 py-3 px-4 rounded-2xl font-medium transition-all disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      ปฏิเสธ
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* History */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-stone-100 rounded-lg flex items-center justify-center">
            <Calendar className="w-4 h-4 text-stone-600" />
          </div>
          <h2 className="text-2xl font-serif font-bold text-[#1a1a1a]">ประวัติการดำเนินการ</h2>
        </div>

        <div className="bg-white rounded-[32px] overflow-hidden shadow-xl shadow-black/5 border border-stone-100">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-100">
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400">ห้อง / ผู้จอง</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400">วัน / เวลา</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400">สถานะ</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-400">ผู้กลั่นกรอง</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-50">
                {historyBookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-stone-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-[#1a1a1a]">{booking.roomName}</p>
                      <p className="text-xs text-gray-400">{booking.bookerName}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-gray-600">{format(new Date(booking.startDate), 'd MMM yy', { locale: th })}</p>
                      <p className="text-xs text-gray-400">{format(new Date(booking.startDate), 'HH:mm')} - {format(new Date(booking.endDate), 'HH:mm')} น.</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider",
                        booking.status === 'approved' ? "bg-emerald-50 text-emerald-600" : 
                        booking.status === 'rejected' ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600"
                      )}>
                        {getStatusLabel(booking.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        {booking.buildingsReviewer && (
                          <p className="text-[9px] text-slate-500 flex items-center gap-1">
                            <Building2 className="w-2 h-2" /> อาคาร: {booking.buildingsReviewer}
                          </p>
                        )}
                        {booking.mediaReviewer && (
                          <p className="text-[9px] text-slate-500 flex items-center gap-1">
                            <Monitor className="w-2 h-2" /> สื่อ: {booking.mediaReviewer}
                          </p>
                        )}
                        {!booking.buildingsReviewer && !booking.mediaReviewer && <p className="text-[9px] text-gray-300">-</p>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
