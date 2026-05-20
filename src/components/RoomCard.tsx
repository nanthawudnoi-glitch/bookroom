import React, { useState } from 'react';
import { Room, UserProfile } from '../types';
import { Users, Info, CalendarPlus } from 'lucide-react';
import BookingModal from './BookingModal';

interface RoomCardProps {
  room: Room;
  profile: UserProfile;
}

const RoomCard: React.FC<RoomCardProps> = ({ room, profile }) => {
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  return (
    <>
      <div className="bg-white rounded-[32px] overflow-hidden shadow-xl shadow-black/5 border border-stone-100 group hover:translate-y-[-4px] transition-all duration-300">
        <div className="relative h-56 overflow-hidden">
          <img 
            src={room.image || `https://picsum.photos/seed/${room.id}/800/600`} 
            alt={room.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            referrerPolicy="no-referrer"
          />
          <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-ovec-red flex items-center gap-1.5 shadow-sm">
            <Users className="w-3 h-3" />
            {room.capacity} ที่นั่ง
          </div>
        </div>
        
        <div className="p-6">
          <h3 className="text-xl font-serif font-bold text-slate-900 mb-2">{room.name}</h3>
          <p className="text-sm text-slate-500 line-clamp-2 mb-4 h-10">
            {room.description || 'ไม่มีคำอธิบายเพิ่มเติม'}
          </p>
          
          <div className="flex flex-wrap gap-2 mb-6">
            {room.facilities.slice(0, 3).map((facility, idx) => (
              <span key={idx} className="text-[10px] uppercase tracking-wider bg-slate-50 text-slate-400 px-2 py-1 rounded-md border border-slate-100">
                {facility}
              </span>
            ))}
            {room.facilities.length > 3 && (
              <span className="text-[10px] uppercase tracking-wider bg-slate-50 text-slate-400 px-2 py-1 rounded-md border border-slate-100">
                +{room.facilities.length - 3}
              </span>
            )}
          </div>

          <button
            onClick={() => setIsBookingOpen(true)}
            className="w-full flex items-center justify-center gap-2 bg-ovec-red hover:bg-red-900 text-white py-3 rounded-2xl transition-all duration-300 font-medium shadow-lg shadow-ovec-red/10"
          >
            <CalendarPlus className="w-4 h-4" />
            จองห้องนี้
          </button>
        </div>
      </div>

      {isBookingOpen && (
        <BookingModal 
          room={room} 
          profile={profile} 
          onClose={() => setIsBookingOpen(false)} 
        />
      )}
    </>
  );
};

export default RoomCard;
