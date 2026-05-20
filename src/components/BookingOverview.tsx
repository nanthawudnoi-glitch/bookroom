import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, onSnapshot, orderBy } from 'firebase/firestore';
import { Booking, Room, UserProfile } from '../types';
import { format, isAfter, parseISO, isSameMonth, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns';
import { th } from 'date-fns/locale';
import RoomCard from './RoomCard';
import { GoogleGenAI } from "@google/genai";
import { 
  BarChart3, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Building2,
  LayoutGrid,
  Sparkles,
  Quote,
  Phone,
  ListChecks,
  User,
  Briefcase,
  ClipboardList,
  XCircle
} from 'lucide-react';
import { cn } from '../lib/utils';

interface BookingOverviewProps {
  profile: UserProfile;
}

export default function BookingOverview({ profile }: BookingOverviewProps) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<string>('');
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'bookings'), orderBy('startDate', 'desc'));
    const unsubscribeBookings = onSnapshot(q, (snapshot) => {
      const bookingData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
      setBookings(bookingData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'bookings');
    });

    const unsubscribeRooms = onSnapshot(collection(db, 'rooms'), (snapshot) => {
      const roomData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));
      setRooms(roomData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'rooms');
    });

    return () => {
      unsubscribeBookings();
      unsubscribeRooms();
    };
  }, []);

  useEffect(() => {
    if (bookings.length > 0 && !summary && !isGeneratingSummary) {
      generateSummary();
    }
  }, [bookings]);

  const generateSummary = async () => {
    setIsGeneratingSummary(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const statsText = `
        Total Bookings: ${bookings.length}
        Pending: ${bookings.filter(b => b.status === 'pending').length}
        Approved: ${bookings.filter(b => b.status === 'approved').length}
        Rooms: ${rooms.length}
        Recent Bookings: ${bookings.slice(0, 5).map(b => `${b.roomName} by ${b.bookerName} for ${b.purpose}`).join(', ')}
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `คุณเป็นผู้ช่วยวิเคราะห์ข้อมูลระดับบริหารของวิทยาลัยเทคนิคตรัง 
        จากข้อมูลการจองห้องประชุมต่อไปนี้: ${statsText}
        จงเขียน "บทสรุปผู้บริหาร" สั้นๆ (ไม่เกิน 3-4 ประโยค) ที่สรุปสถานะปัจจุบันและข้อเสนอแนะ 
        ใช้ภาษาที่เป็นทางการแต่กระชับ และน่าเชื่อถือ`,
      });

      setSummary(response.text || 'ไม่สามารถสร้างบทสรุปได้ในขณะนี้');
    } catch (error) {
      console.error('Error generating summary:', error);
      setSummary('ขออภัย ระบบไม่สามารถสรุปข้อมูลได้ในขณะนี้');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const stats = {
    total: bookings.length,
    pending: bookings.filter(b => b.status === 'pending' || b.status === 'review_buildings' || b.status === 'review_media').length,
    approved: bookings.filter(b => b.status === 'approved').length,
    rooms: rooms.length
  };

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const weeklyBookings = bookings.filter(b => 
    isWithinInterval(parseISO(b.createdAt), { start: weekStart, end: weekEnd })
  );

  const weeklyStats = {
    total: weeklyBookings.length,
    approved: weeklyBookings.filter(b => b.status === 'approved').length,
    pending: weeklyBookings.filter(b => b.status === 'pending' || b.status === 'review_buildings' || b.status === 'review_media').length,
    rejected: weeklyBookings.filter(b => b.status === 'rejected').length,
  };

  const currentMonthBookings = bookings
    .filter(b => b.status === 'approved' && isSameMonth(parseISO(b.startDate), new Date()))
    .sort((a, b) => parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime());

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Clock className="w-8 h-8 animate-spin text-ovec-red" />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-4xl font-serif font-bold text-slate-900 mb-2">ภาพรวมการใช้ห้องประชุม</h1>
        <p className="text-ovec-red italic font-medium">สรุปข้อมูลการจองและสถานะการขอใช้พื้นที่ทั้งหมด</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          label="การจองทั้งหมด" 
          value={stats.total} 
          icon={BarChart3} 
          color="bg-blue-50 text-blue-600" 
        />
        <StatCard 
          label="รอการตรวจสอบ" 
          value={stats.pending} 
          icon={Clock} 
          color="bg-amber-50 text-amber-600" 
        />
        <StatCard 
          label="อนุมัติแล้ว" 
          value={stats.approved} 
          icon={CheckCircle2} 
          color="bg-emerald-50 text-emerald-600" 
        />
        <StatCard 
          label="ห้องประชุมทั้งหมด" 
          value={stats.rooms} 
          icon={Building2} 
          color="bg-purple-50 text-purple-600" 
        />
      </div>

      {/* Weekly Summary Section */}
      <section className="bg-white rounded-[40px] border border-slate-100 shadow-sm p-8 lg:p-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-ovec-red/10 rounded-2xl flex items-center justify-center">
              <ClipboardList className="w-6 h-6 text-ovec-red" />
            </div>
            <div>
              <h2 className="text-2xl font-serif font-bold text-slate-900">สรุปคำร้องขอใช้รายสัปดาห์</h2>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">
                ประจำวันที่ {format(weekStart, 'd MMM', { locale: th })} - {format(weekEnd, 'd MMM yyyy', { locale: th })}
              </p>
            </div>
          </div>
          <div className="px-4 py-2 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">คำร้องใหม่สัปดาห์นี้: </span>
            <span className="text-lg font-bold text-ovec-red">{weeklyStats.total}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl bg-emerald-50/50 border border-emerald-100 flex flex-col items-center text-center">
            <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center mb-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-emerald-700">{weeklyStats.approved}</p>
            <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">อนุมัติแล้ว</p>
          </div>
          
          <div className="p-6 rounded-3xl bg-amber-50/50 border border-amber-100 flex flex-col items-center text-center">
            <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center mb-3">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-amber-700">{weeklyStats.pending}</p>
            <p className="text-xs font-bold text-amber-600 uppercase tracking-wider">รอการตรวจสอบ</p>
          </div>

          <div className="p-6 rounded-3xl bg-red-50/50 border border-red-100 flex flex-col items-center text-center">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center mb-3">
              <XCircle className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-2xl font-bold text-red-700">{weeklyStats.rejected}</p>
            <p className="text-xs font-bold text-red-600 uppercase tracking-wider">ปฏิเสธ</p>
          </div>
        </div>

        {/* Detailed Weekly List */}
        {weeklyBookings.length > 0 && (
          <div className="mt-10 pt-10 border-t border-slate-50">
            <h3 className="text-lg font-serif font-bold text-slate-900 mb-6 flex items-center gap-2">
              <ListChecks className="w-5 h-5 text-ovec-red" />
              รายละเอียดคำร้องสัปดาห์นี้
            </h3>
            <div className="overflow-x-auto -mx-8 lg:-mx-10 px-8 lg:px-10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="pb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">วัน-เวลา</th>
                    <th className="pb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">ห้องประชุม/พื้นที่</th>
                    <th className="pb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">ผู้ขอใช้</th>
                    <th className="pb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">วัตถุประสงค์</th>
                    <th className="pb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">สถานะ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {weeklyBookings.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((booking) => (
                    <tr key={booking.id} className="group hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 pr-4">
                        <p className="text-xs font-bold text-slate-900">{format(parseISO(booking.startDate), 'd MMM', { locale: th })}</p>
                        <p className="text-[10px] text-slate-400">{format(parseISO(booking.startDate), 'HH:mm')} น.</p>
                      </td>
                      <td className="py-4 pr-4">
                        <p className="text-xs font-bold text-slate-900">{booking.roomName}</p>
                        <p className="text-[10px] text-slate-400">{booking.department}</p>
                      </td>
                      <td className="py-4 pr-4">
                        <p className="text-xs font-medium text-slate-700">{booking.bookerName}</p>
                      </td>
                      <td className="py-4 pr-4">
                        <p className="text-xs text-slate-500 line-clamp-1 max-w-[200px]">{booking.purpose}</p>
                      </td>
                      <td className="py-4 text-right">
                        <span className={cn(
                          "text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-md inline-block",
                          booking.status === 'approved' ? "bg-emerald-50 text-emerald-600" :
                          booking.status === 'rejected' ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600"
                        )}>
                          {booking.status === 'approved' ? 'อนุมัติ' : 
                           booking.status === 'rejected' ? 'ปฏิเสธ' : 'รอตรวจสอบ'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <div className="space-y-10">
        {/* Monthly Approved Bookings */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
              <Calendar className="w-4 h-4 text-emerald-600" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-slate-900">การจองที่อนุมัติแล้วในเดือนนี้</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {currentMonthBookings.length === 0 ? (
              <div className="col-span-full bg-white rounded-[32px] p-10 text-center border border-slate-100 shadow-sm">
                <p className="text-slate-400 italic">ไม่มีการจองที่อนุมัติแล้วในเดือนนี้</p>
              </div>
            ) : (
              currentMonthBookings.map((booking) => (
                <div key={booking.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col gap-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-50 rounded-xl flex flex-col items-center justify-center shrink-0 border border-slate-100">
                      <span className="text-[10px] font-bold text-ovec-red uppercase">{format(parseISO(booking.startDate), 'MMM', { locale: th })}</span>
                      <span className="text-lg font-bold text-slate-900 leading-none">{format(parseISO(booking.startDate), 'd')}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-slate-900 truncate">{booking.roomName}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {format(parseISO(booking.startDate), 'HH:mm')} - {format(parseISO(booking.endDate), 'HH:mm')} น.
                      </p>
                    </div>
                  </div>
                  
                  <div className="pt-3 border-t border-slate-50 grid grid-cols-2 gap-y-2 gap-x-4 text-[11px]">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <User className="w-3 h-3 text-ovec-red" />
                      <span className="font-medium truncate">{booking.bookerName}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <Briefcase className="w-3 h-3 text-ovec-red" />
                      <span className="truncate">{booking.department}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <Phone className="w-3 h-3 text-ovec-red" />
                      <span>{booking.phoneNumber || 'ไม่ระบุเบอร์โทร'}</span>
                    </div>
                    {booking.requestedAmenities && booking.requestedAmenities.length > 0 && (
                      <div className="flex items-center gap-1.5 text-slate-600 col-span-2">
                        <ListChecks className="w-3 h-3 text-ovec-red" />
                        <span className="truncate">
                          {booking.requestedAmenities.map(a => `${a.name} (${a.quantity})`).join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Rooms Section */}
      <section className="space-y-6 pt-10 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
              <LayoutGrid className="w-4 h-4 text-purple-600" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-slate-900">ห้องประชุมและพื้นที่</h2>
          </div>
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            พบทั้งหมด {rooms.length} รายการ
          </div>
        </div>

        {rooms.length === 0 ? (
          <div className="bg-white rounded-[32px] p-20 text-center border-2 border-dashed border-stone-200">
            <p className="text-gray-400 font-serif italic text-lg">ยังไม่มีข้อมูลห้องประชุมในขณะนี้</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} profile={profile} />
            ))}
          </div>
        )}
      </section>

      {/* Executive Summary Section */}
      <div className="relative overflow-hidden bg-white rounded-[40px] border border-slate-100 shadow-sm p-8 lg:p-12 mt-10">
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <Quote className="w-32 h-32 text-ovec-red" />
        </div>
        
        <div className="relative z-10 space-y-6">
          <div className="flex items-center gap-2 text-ovec-red">
            <Sparkles className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-[0.2em]">Executive Summary</span>
          </div>
          
          <div className="max-w-3xl">
            {isGeneratingSummary ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-4 bg-slate-100 rounded-full w-full" />
                <div className="h-4 bg-slate-100 rounded-full w-5/6" />
                <div className="h-4 bg-slate-100 rounded-full w-4/6" />
              </div>
            ) : (
              <p className="text-2xl font-serif text-slate-800 leading-relaxed italic">
                "{summary || 'กำลังวิเคราะห์ข้อมูลการจองเพื่อสร้างบทสรุป...'}"
              </p>
            )}
          </div>
          
          <div className="flex items-center gap-4 pt-4">
            <div className="h-[1px] flex-1 bg-slate-100" />
            <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
              AI Generated Analysis • {format(new Date(), 'd MMM yyyy', { locale: th })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: { label: string, value: number, icon: any, color: string }) {
  return (
    <div className="bg-white p-6 rounded-[32px] shadow-sm border border-slate-100 flex items-center gap-4">
      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0", color)}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}
