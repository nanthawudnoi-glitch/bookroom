import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, deleteDoc, doc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { Amenity } from '../types';
import { Plus, Trash2, X, Loader2, Sofa, Monitor, Speaker, Table as TableIcon } from 'lucide-react';

export default function AmenityManagement() {
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'amenities'), orderBy('name'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAmenities(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Amenity)));
    });
    return () => unsubscribe();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setLoading(true);
    try {
      await addDoc(collection(db, 'amenities'), {
        name: newName.trim(),
      });
      setNewName('');
      setIsAdding(false);
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการเพิ่มข้อมูล');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลนี้?')) return;
    try {
      await deleteDoc(doc(db, 'amenities', id));
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการลบข้อมูล');
    }
  };

  const addDefaultAmenities = async () => {
    setLoading(true);
    const defaults = ['โต๊ะ', 'เก้าอี้', 'ผ้าคลุม', 'เครื่องเสียง', 'โปรเจคเตอร์', 'ไมโครโฟน'];
    try {
      for (const name of defaults) {
        if (!amenities.find(a => a.name === name)) {
          await addDoc(collection(db, 'amenities'), { name });
        }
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
          <h1 className="text-4xl font-serif font-bold text-slate-900 mb-2">จัดการสิ่งอำนวยความสะดวก</h1>
          <p className="text-ovec-red italic font-medium">จัดการฐานข้อมูลอุปกรณ์และสิ่งอำนวยความสะดวกส่วนกลาง</p>
        </div>
        <div className="flex gap-3">
          {amenities.length === 0 && (
            <button
              onClick={addDefaultAmenities}
              disabled={loading}
              className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-600 py-3 px-6 rounded-2xl font-medium transition-all"
            >
              เพิ่มข้อมูลเริ่มต้น
            </button>
          )}
          <button
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 bg-ovec-red hover:bg-red-900 text-white py-3 px-6 rounded-2xl font-medium transition-all shadow-lg shadow-red-900/20"
          >
            <Plus className="w-5 h-5" />
            เพิ่มรายการใหม่
          </button>
        </div>
      </div>

      {isAdding && (
        <div className="bg-white rounded-[32px] p-8 shadow-xl shadow-black/5 border border-ovec-red/10 animate-in slide-in-from-top duration-300">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-serif font-bold text-slate-900">เพิ่มรายการใหม่</h2>
            <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-slate-100 rounded-full">
              <X className="w-5 h-5 text-slate-400" />
            </button>
          </div>

          <form onSubmit={handleAdd} className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-ovec-red">ชื่อสิ่งอำนวยความสะดวก</label>
              <input
                required
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                placeholder="เช่น เครื่องปรับอากาศ, เครื่องเสียง"
              />
            </div>
            <div className="flex items-end gap-4">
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
                บันทึก
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {amenities.map((amenity) => (
          <div key={amenity.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center justify-between group hover:border-ovec-red/30 transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-ovec-red">
                {amenity.name.includes('เครื่องเสียง') ? <Speaker className="w-5 h-5" /> :
                 amenity.name.includes('โต๊ะ') ? <TableIcon className="w-5 h-5" /> :
                 amenity.name.includes('เก้าอี้') ? <Sofa className="w-5 h-5" /> :
                 <Monitor className="w-5 h-5" />}
              </div>
              <span className="font-bold text-slate-700">{amenity.name}</span>
            </div>
            <button 
              onClick={() => handleDelete(amenity.id)}
              className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}

        {amenities.length === 0 && !loading && (
          <div className="col-span-full py-12 text-center bg-slate-50 rounded-[32px] border border-dashed border-slate-200">
            <p className="text-slate-400 italic">ยังไม่มีข้อมูลสิ่งอำนวยความสะดวก</p>
          </div>
        )}
      </div>
    </div>
  );
}
