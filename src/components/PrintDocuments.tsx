import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, orderBy, where } from 'firebase/firestore';
import { Booking, UserProfile } from '../types';
import { format, startOfWeek, endOfWeek, isWithinInterval, parseISO } from 'date-fns';
import { th } from 'date-fns/locale';
import { Printer, Search, FileText, Loader2, Calendar, Clock, User, Building2, ClipboardList } from 'lucide-react';

interface PrintDocumentsProps {
  profile: UserProfile;
}

export default function PrintDocuments({ profile }: PrintDocumentsProps) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const isAdmin = profile.role === 'admin' || profile.role === 'head_buildings' || profile.role === 'head_media';

  useEffect(() => {
    // If admin/head, show all bookings, otherwise only own bookings
    let q;
    if (profile.role === 'admin' || profile.role === 'head_buildings' || profile.role === 'head_media') {
      q = query(collection(db, 'bookings'), orderBy('createdAt', 'desc'));
    } else {
      q = query(
        collection(db, 'bookings'),
        where('userId', '==', profile.uid),
        orderBy('createdAt', 'desc')
      );
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const bookingData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
      setBookings(bookingData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [profile]);

  const filteredBookings = bookings.filter(b => 
    b.roomName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.bookerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handlePrint = (booking: Booking) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const amenitiesHtml = booking.requestedAmenities && booking.requestedAmenities.length > 0
      ? `<ul>${booking.requestedAmenities.map(a => `<li>${a.name}: ${a.quantity}</li>`).join('')}</ul>`
      : 'ไม่มี';

    printWindow.document.write(`
      <html>
        <head>
          <title>แบบฟอร์มขอใช้ห้องประชุม - ${booking.id}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700&display=swap');
            body { 
              font-family: 'Sarabun', sans-serif; 
              padding: 40px;
              line-height: 1.6;
              color: #333;
            }
            .header { text-align: center; margin-bottom: 40px; }
            .header h1 { margin: 0; font-size: 24px; }
            .header p { margin: 5px 0; }
            .section { margin-bottom: 20px; }
            .section-title { font-weight: bold; text-decoration: underline; margin-bottom: 10px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
            .footer { margin-top: 60px; display: grid; grid-template-columns: 1fr 1fr; text-align: center; }
            .signature { margin-top: 40px; border-top: 1px solid #000; display: inline-block; width: 200px; }
            @media print {
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>แบบฟอร์มขอใช้ห้องประชุมและพื้นที่</h1>
            <p>วิทยาลัยเทคนิคตรัง</p>
          </div>

          <div class="section">
            <div class="grid">
              <div><strong>วันที่ยื่นคำขอ:</strong> ${format(new Date(booking.createdAt), 'd MMMM yyyy', { locale: th })}</div>
              <div><strong>เลขที่ใบคำขอ:</strong> ${booking.id.substring(0, 8).toUpperCase()}</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">ข้อมูลผู้ขอใช้</div>
            <div class="grid">
              <div><strong>ชื่อ-นามสกุล:</strong> ${booking.bookerName}</div>
              <div><strong>หน่วยงาน/แผนก:</strong> ${booking.department}</div>
              <div><strong>เบอร์โทรศัพท์:</strong> ${booking.phoneNumber}</div>
              <div><strong>อีเมล:</strong> ${booking.userEmail}</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">รายละเอียดการจอง</div>
            <div><strong>ห้องประชุม/พื้นที่:</strong> ${booking.roomName}</div>
            <div><strong>วัตถุประสงค์:</strong> ${booking.purpose}</div>
            <div class="grid">
              <div><strong>เริ่มวันที่:</strong> ${format(new Date(booking.startDate), 'd MMMM yyyy HH:mm', { locale: th })} น.</div>
              <div><strong>ถึงวันที่:</strong> ${format(new Date(booking.endDate), 'd MMMM yyyy HH:mm', { locale: th })} น.</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">สิ่งอำนวยความสะดวกที่ต้องการเพิ่มเติม</div>
            <div>${amenitiesHtml}</div>
          </div>

          <div class="section">
            <div class="section-title">สถานะการอนุมัติ</div>
            <div><strong>สถานะปัจจุบัน:</strong> ${booking.status === 'approved' ? 'อนุมัติแล้ว' : booking.status === 'rejected' ? 'ปฏิเสธ' : 'อยู่ระหว่างการพิจารณา'}</div>
            ${booking.adminComment ? `<div><strong>หมายเหตุ:</strong> ${booking.adminComment}</div>` : ''}
          </div>

          <div class="footer">
            <div>
              <p>ลงชื่อ..........................................................</p>
              <p>(${booking.bookerName})</p>
              <p>ผู้ขอใช้</p>
            </div>
            <div>
              <p>ลงชื่อ..........................................................</p>
              <p>(..........................................................)</p>
              <p>ผู้อนุมัติ</p>
            </div>
          </div>

          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handlePrintWeeklySummary = () => {
    const now = new Date();
    const start = startOfWeek(now, { weekStartsOn: 1 }); // Monday
    const end = endOfWeek(now, { weekStartsOn: 1 });

    const weeklyBookings = bookings.filter(b => 
      b.status === 'approved' && 
      isWithinInterval(parseISO(b.startDate), { start, end })
    ).sort((a, b) => a.startDate.localeCompare(b.startDate));

    if (weeklyBookings.length === 0) {
      alert('ไม่มีรายการจองที่อนุมัติแล้วในสัปดาห์นี้');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const tableRows = weeklyBookings.map((b, index) => `
      <tr>
        <td style="text-align: center;">${index + 1}</td>
        <td>${format(parseISO(b.startDate), 'd MMM yy HH:mm', { locale: th })}</td>
        <td>${b.roomName}</td>
        <td>${b.bookerName}</td>
        <td>${b.department}</td>
        <td>${b.purpose}</td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>สรุปการอนุมัติใช้ห้องประชุมรายสัปดาห์</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700&display=swap');
            body { font-family: 'Sarabun', sans-serif; padding: 30px; }
            .header { text-align: center; margin-bottom: 30px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 14px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
            th { background-color: #f8f9fa; font-weight: bold; }
            .footer { margin-top: 50px; text-align: right; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>สรุปการอนุมัติใช้ห้องประชุมและพื้นที่รายสัปดาห์</h2>
            <p>ประจำวันที่ ${format(start, 'd MMMM yyyy', { locale: th })} - ${format(end, 'd MMMM yyyy', { locale: th })}</p>
            <p>วิทยาลัยเทคนิคตรัง</p>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width: 40px;">ลำดับ</th>
                <th style="width: 120px;">วัน-เวลา</th>
                <th>ห้องประชุม/พื้นที่</th>
                <th>ผู้ขอใช้</th>
                <th>หน่วยงาน</th>
                <th>วัตถุประสงค์</th>
              </tr>
            </thead>
            <tbody>
              ${tableRows}
            </tbody>
          </table>

          <div class="footer">
            <p>พิมพ์เมื่อวันที่: ${format(new Date(), 'd MMMM yyyy HH:mm', { locale: th })} น.</p>
          </div>

          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-serif font-bold text-slate-900 mb-2">พิมพ์เอกสาร</h1>
          <p className="text-ovec-red italic font-medium">พิมพ์ใบคำขอใช้ห้องประชุมและพื้นที่</p>
        </div>
        
        <div className="flex items-center gap-4">
          {isAdmin && (
            <button
              onClick={handlePrintWeeklySummary}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors font-bold text-sm shadow-lg shadow-emerald-600/20"
            >
              <ClipboardList className="w-4 h-4" />
              สรุปรายสัปดาห์
            </button>
          )}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหาการจอง..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-ovec-red/20 focus:border-ovec-red w-full md:w-64 transition-all"
            />
          </div>
        </div>
      </div>

      {filteredBookings.length === 0 ? (
        <div className="bg-white rounded-[32px] p-20 text-center border-2 border-dashed border-slate-200">
          <FileText className="w-12 h-12 text-slate-200 mx-auto mb-4" />
          <p className="text-slate-400 font-serif italic text-lg">ไม่พบข้อมูลการจองที่ต้องการพิมพ์</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredBookings.map((booking) => (
            <div key={booking.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:shadow-md transition-all">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center border border-slate-100">
                  <FileText className="w-6 h-6 text-ovec-red" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{booking.roomName}</h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mt-1">
                    <span className="flex items-center gap-1"><User className="w-3 h-3" /> {booking.bookerName}</span>
                    <span className="flex items-center gap-1"><Building2 className="w-3 h-3" /> {booking.department}</span>
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {format(new Date(booking.startDate), 'd MMM yyyy', { locale: th })}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => handlePrint(booking)}
                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors font-bold text-sm"
              >
                <Printer className="w-4 h-4" />
                พิมพ์ใบคำขอ
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
