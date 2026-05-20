import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, doc, updateDoc, orderBy } from 'firebase/firestore';
import { UserProfile, UserRole } from '../types';
import { 
  Users, 
  Shield, 
  User as UserIcon, 
  Building2, 
  Monitor,
  CheckCircle2,
  Loader2,
  Search
} from 'lucide-react';
import { cn } from '../lib/utils';

export default function UserManagement() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const userData = snapshot.docs.map(doc => doc.data() as UserProfile);
      setUsers(userData);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleRoleUpdate = async (uid: string, newRole: UserRole) => {
    setUpdatingId(uid);
    try {
      await updateDoc(doc(db, 'users', uid), {
        role: newRole
      });
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการเปลี่ยนสิทธิ์');
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredUsers = users.filter(user => 
    user.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleIcon = (role: UserRole) => {
    switch (role) {
      case 'admin': return <Shield className="w-4 h-4 text-ovec-red" />;
      case 'head_buildings': return <Building2 className="w-4 h-4 text-blue-600" />;
      case 'head_media': return <Monitor className="w-4 h-4 text-purple-600" />;
      default: return <UserIcon className="w-4 h-4 text-slate-400" />;
    }
  };

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case 'admin': return 'ผู้ดูแลระบบ';
      case 'head_buildings': return 'หัวหน้างานอาคารสถานที่';
      case 'head_media': return 'หัวหน้างานสื่อการเรียนการสอน';
      case 'staff': return 'บุคลากร';
      default: return role;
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
        <h1 className="text-4xl font-serif font-bold text-slate-900 mb-2">จัดการผู้ใช้งาน</h1>
        <p className="text-ovec-red italic font-medium">กำหนดสิทธิ์และบทบาทให้กับบุคลากรในระบบ</p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="ค้นหาชื่อหรืออีเมล..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-white border border-slate-100 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
        />
      </div>

      <div className="bg-white rounded-[32px] overflow-hidden shadow-xl shadow-black/5 border border-slate-100">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">ผู้ใช้งาน</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">บทบาทปัจจุบัน</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">เปลี่ยนบทบาท</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredUsers.map((user) => (
                <tr key={user.uid} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <img 
                        src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
                        alt={user.displayName}
                        className="w-10 h-10 rounded-full border-2 border-white shadow-sm"
                      />
                      <div>
                        <p className="font-bold text-slate-900">{user.displayName}</p>
                        <p className="text-xs text-slate-400">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 rounded-full w-fit border border-slate-100">
                      {getRoleIcon(user.role)}
                      <span className="text-xs font-bold text-slate-600">{getRoleLabel(user.role)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-2">
                      {(['staff', 'head_buildings', 'head_media', 'admin'] as UserRole[]).map((role) => (
                        <button
                          key={role}
                          disabled={user.role === role || updatingId === user.uid}
                          onClick={() => handleRoleUpdate(user.uid, role)}
                          className={cn(
                            "px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all",
                            user.role === role 
                              ? "bg-emerald-50 text-emerald-600 border border-emerald-100" 
                              : "bg-white border border-slate-200 text-slate-400 hover:border-ovec-red hover:text-ovec-red"
                          )}
                        >
                          {updatingId === user.uid && user.role !== role ? (
                            <Loader2 className="w-3 h-3 animate-spin mx-auto" />
                          ) : (
                            getRoleLabel(role)
                          )}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
