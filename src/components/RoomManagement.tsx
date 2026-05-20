import React, { useState } from 'react';
import { db } from '../firebase';
import { collection, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Room } from '../types';
import { Plus, Trash2, Edit2, X, Image as ImageIcon, Users, CheckCircle2, Loader2 } from 'lucide-react';

interface RoomManagementProps {
  rooms: Room[];
}

export default function RoomManagement({ rooms }: RoomManagementProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    capacity: 20,
    image: '',
    facilities: '',
  });

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const newRoom: Omit<Room, 'id'> = {
        name: formData.name,
        description: formData.description,
        capacity: Number(formData.capacity),
        image: formData.image || `https://picsum.photos/seed/${Date.now()}/800/600`,
        facilities: formData.facilities.split(',').map(f => f.trim()).filter(f => f),
      };
      await addDoc(collection(db, 'rooms'), newRoom);
      setIsAdding(false);
      setFormData({ name: '', description: '', capacity: 20, image: '', facilities: '' });
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการเพิ่มห้อง');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRoom = async (id: string) => {
    if (!confirm('คุณแน่ใจหรือไม่ว่าต้องการลบห้องนี้?')) return;
    try {
      await deleteDoc(doc(db, 'rooms', id));
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการลบห้อง');
    }
  };

  const addSampleRooms = async () => {
    if (rooms.length > 0) return;
    setLoading(true);
    const samples = [
      { name: 'ห้องประชุมเฟื่องฟ้า', capacity: 50, description: 'ห้องประชุมขนาดกลาง พร้อมระบบเครื่องเสียงและโปรเจคเตอร์', facilities: ['Projector', 'Sound System', 'Wifi', 'Air Condition'] },
      { name: 'ห้องประชุมราชพฤกษ์', capacity: 100, description: 'ห้องประชุมขนาดใหญ่ เหมาะสำหรับการสัมมนาและอบรม', facilities: ['Large Screen', 'Sound System', 'Wifi', 'Air Condition', 'Coffee Break Area'] },
      { name: 'ห้องปฏิบัติการคอมพิวเตอร์ 1', capacity: 30, description: 'ห้องปฏิบัติการคอมพิวเตอร์ความเร็วสูง', facilities: ['Computers', 'Whiteboard', 'Air Condition'] },
      { name: 'หอประชุมวิทยาลัย', capacity: 500, description: 'หอประชุมอเนกประสงค์สำหรับกิจกรรมขนาดใหญ่', facilities: ['Stage', 'Full Sound System', 'Dressing Rooms'] },
    ];

    try {
      for (const sample of samples) {
        await addDoc(collection(db, 'rooms'), {
          ...sample,
          image: `https://picsum.photos/seed/${sample.name}/800/600`,
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-serif font-bold text-slate-900 mb-2">จัดการห้องประชุม</h1>
          <p className="text-ovec-red italic font-medium">เพิ่ม แก้ไข หรือลบข้อมูลห้องประชุมและพื้นที่</p>
        </div>
        <div className="flex gap-3">
          {rooms.length === 0 && (
            <button
              onClick={addSampleRooms}
              disabled={loading}
              className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-600 py-3 px-6 rounded-2xl font-medium transition-all"
            >
              เพิ่มข้อมูลตัวอย่าง
            </button>
          )}
          <button
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 bg-ovec-red hover:bg-red-900 text-white py-3 px-6 rounded-2xl font-medium transition-all shadow-lg shadow-red-900/20"
          >
            <Plus className="w-5 h-5" />
            เพิ่มห้องใหม่
          </button>
        </div>
      </div>

      {isAdding && (
        <div className="bg-white rounded-[32px] p-8 shadow-xl shadow-black/5 border border-ovec-red/10 animate-in slide-in-from-top duration-300">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-serif font-bold text-slate-900">เพิ่มห้องประชุมใหม่</h2>
            <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-slate-100 rounded-full">
              <X className="w-5 h-5 text-slate-400" />
            </button>
          </div>

          <form onSubmit={handleAddRoom} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-ovec-red">ชื่อห้อง</label>
              <input
                required
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                placeholder="เช่น ห้องประชุมเฟื่องฟ้า"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-ovec-red">ความจุ (คน)</label>
              <div className="relative">
                <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  required
                  type="number"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                  className="w-full pl-12 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                />
              </div>
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-ovec-red">คำอธิบาย</label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all resize-none"
                placeholder="ระบุรายละเอียดห้องประชุม..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-ovec-red">URL รูปภาพ (เว้นว่างไว้เพื่อใช้รูปสุ่ม)</label>
              <div className="relative">
                <ImageIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="url"
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  className="w-full pl-12 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                  placeholder="https://..."
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-ovec-red">สิ่งอำนวยความสะดวก (แยกด้วยเครื่องหมาย ,)</label>
              <input
                type="text"
                value={formData.facilities}
                onChange={(e) => setFormData({ ...formData, facilities: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                placeholder="Wifi, Projector, Air Condition"
              />
            </div>
            <div className="md:col-span-2 flex justify-end gap-4 pt-4">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-8 py-3 rounded-2xl border border-slate-200 text-slate-500 font-medium hover:bg-slate-50 transition-all"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-8 py-3 rounded-2xl bg-ovec-red text-white font-medium hover:bg-red-900 transition-all shadow-lg shadow-red-900/20 disabled:opacity-50 flex items-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                บันทึกข้อมูล
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {rooms.map((room) => (
          <div key={room.id} className="bg-white rounded-[32px] p-6 shadow-xl shadow-black/5 border border-slate-100 flex flex-col md:flex-row gap-6 items-center">
            <img 
              src={room.image} 
              alt={room.name} 
              className="w-full md:w-48 h-32 object-cover rounded-2xl"
              referrerPolicy="no-referrer"
            />
            <div className="flex-1 space-y-2 text-center md:text-left">
              <h3 className="text-xl font-serif font-bold text-slate-900">{room.name}</h3>
              <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm text-slate-500">
                <div className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-ovec-red" />
                  {room.capacity} ที่นั่ง
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-ovec-red" />
                  {room.facilities.length} สิ่งอำนวยความสะดวก
                </div>
              </div>
              <p className="text-sm text-slate-400 line-clamp-1 italic">{room.description}</p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => handleDeleteRoom(room.id)}
                className="p-3 bg-red-50 text-red-500 hover:bg-red-100 rounded-2xl transition-all"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
