import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { Booking, UserProfile } from '../types';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { Calendar, Clock, MapPin, AlertCircle, CheckCircle2, XCircle, Loader2, Phone } from 'lucide-react';
import { cn } from '../lib/utils';

interface MyBookingsProps {
  profile: UserProfile;
}

export default function MyBookings({ profile }: MyBookingsProps) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'bookings'),
      where('userId', '==', profile.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const bookingData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
      setBookings(bookingData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'bookings');
    });

    return () => unsubscribe();
  }, [profile.uid]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-xs font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-3 h-3" /> อนุมัติแล้ว
          </div>
        );
      case 'rejected':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-red-50 text-red-600 rounded-full text-xs font-bold uppercase tracking-wider">
            <XCircle className="w-3 h-3" /> ปฏิเสธ
          </div>
        );
      case 'review_buildings':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-xs font-bold uppercase tracking-wider">
            <AlertCircle className="w-3 h-3" /> ผ่านการกลั่นกรองขั้นที่ 1
          </div>
        );
      case 'review_media':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-xs font-bold uppercase tracking-wider">
            <AlertCircle className="w-3 h-3" /> รอการกลั่นกรองขั้นที่ 2
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-xs font-bold uppercase tracking-wider">
            <AlertCircle className="w-3 h-3" /> รอการกลั่นกรองขั้นที่ 1
          </div>
        );
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-ovec-red" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-serif font-bold text-slate-900 mb-2">การจองของฉัน</h1>
        <p className="text-ovec-red italic font-medium">ติดตามสถานะการขอใช้พื้นที่และห้องประชุมของคุณ</p>
      </div>

      {bookings.length === 0 ? (
        <div className="bg-white rounded-[32px] p-20 text-center border-2 border-dashed border-slate-200">
          <Calendar className="w-12 h-12 text-slate-200 mx-auto mb-4" />
          <p className="text-slate-400 font-serif italic text-lg">คุณยังไม่มีประวัติการจอง</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {bookings.map((booking) => (
            <div key={booking.id} className="bg-white rounded-[32px] p-6 shadow-xl shadow-black/5 border border-slate-100 flex flex-col md:flex-row md:items-center gap-6">
              <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center shrink-0 shadow-inner">
                <Calendar className="w-8 h-8 text-ovec-red" />
              </div>
              
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-serif font-bold text-slate-900">{booking.roomName}</h3>
                  {getStatusBadge(booking.status)}
                </div>
                
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-ovec-red" />
                    {format(new Date(booking.startDate), 'd MMM yyyy', { locale: th })}
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-ovec-red" />
                    {format(new Date(booking.startDate), 'HH:mm')} - {format(new Date(booking.endDate), 'HH:mm')} น.
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-ovec-red" />
                    {booking.department}
                  </div>
                </div>

                <div className="pt-2 space-y-2">
                  <div className="text-sm text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-ovec-red mr-2">ผู้จอง:</span>
                      {booking.bookerName}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-400">
                      <Phone className="w-3 h-3" /> {booking.phoneNumber}
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="font-bold text-ovec-red mr-2">วัตถุประสงค์:</span>
                    {booking.purpose}
                  </p>
                  
                  {booking.requestedAmenities && booking.requestedAmenities.length > 0 && (
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <p className="text-xs font-bold text-ovec-red uppercase tracking-wider mb-2">สิ่งอำนวยความสะดวกที่ขอเพิ่ม:</p>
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

                {booking.adminComment && (
                  <div className="pt-2">
                    <p className="text-sm text-red-600 bg-red-50 p-3 rounded-xl border border-red-100">
                      <span className="font-bold mr-2">หมายเหตุจากเจ้าหน้าที่:</span>
                      {booking.adminComment}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
