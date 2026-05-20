import React from 'react';
import { Room, UserProfile } from '../types';
import RoomCard from './RoomCard';

interface RoomListProps {
  rooms: Room[];
  profile: UserProfile;
}

export default function RoomList({ rooms, profile }: RoomListProps) {
  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-serif font-bold text-slate-900 mb-2">ห้องประชุมและพื้นที่</h1>
          <p className="text-ovec-red italic font-medium">เลือกห้องที่ต้องการเพื่อดูรายละเอียดและทำการจอง</p>
        </div>
        <div className="bg-white px-4 py-2 rounded-2xl border border-slate-100 shadow-sm text-sm text-slate-500">
          พบทั้งหมด <span className="font-bold text-ovec-red">{rooms.length}</span> รายการ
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
    </div>
  );
}
