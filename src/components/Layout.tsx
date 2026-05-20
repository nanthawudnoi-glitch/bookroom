import React, { useState } from 'react';
import { UserProfile } from '../types';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { 
  LayoutDashboard, 
  CalendarDays, 
  Settings, 
  LogOut, 
  Menu, 
  X,
  ShieldCheck,
  Building2,
  Users,
  Sofa,
  Printer
} from 'lucide-react';
import { cn } from '../lib/utils';

interface LayoutProps {
  children: React.ReactNode;
  profile: UserProfile;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Layout({ children, profile, activeTab, setActiveTab }: LayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const menuItems = [
    { id: 'overview', label: 'ภาพรวมการจอง', icon: LayoutDashboard },
    { id: 'rooms', label: 'ห้องประชุมทั้งหมด', icon: Building2 },
    { id: 'my-bookings', label: 'การจองของฉัน', icon: CalendarDays },
    { id: 'print', label: 'พิมพ์เอกสาร', icon: Printer },
  ];

  if (profile.role === 'admin' || profile.role === 'head_buildings' || profile.role === 'head_media') {
    menuItems.push(
      { id: 'admin', label: 'จัดการคำขอจอง', icon: ShieldCheck }
    );
  }

  if (profile.role === 'admin') {
    menuItems.push(
      { id: 'manage-rooms', label: 'จัดการห้องประชุม', icon: Settings },
      { id: 'manage-users', label: 'จัดการผู้ใช้งาน', icon: Users },
      { id: 'manage-amenities', label: 'จัดการสิ่งอำนวยความสะดวก', icon: Sofa }
    );
  }

  const handleSignOut = () => {
    signOut(auth);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 w-72 bg-white z-50 transform transition-transform duration-300 lg:relative lg:translate-x-0 border-r border-slate-100",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="h-full flex flex-col p-6">
          <div className="flex items-center gap-3 mb-10 px-2">
            <div className="w-10 h-10 bg-ovec-red rounded-xl flex items-center justify-center shadow-md shadow-ovec-red/20">
              <Building2 className="w-6 h-6 text-ovec-gold-light" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-slate-900">TTC Booking</h2>
              <p className="text-[10px] uppercase tracking-widest text-ovec-red font-bold">Trang Technical</p>
            </div>
          </div>

          <nav className="flex-1 space-y-2">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsSidebarOpen(false);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-200 group",
                  activeTab === item.id 
                    ? "bg-ovec-red text-white shadow-lg shadow-ovec-red/20" 
                    : "text-slate-500 hover:bg-slate-50"
                )}
              >
                <item.icon className={cn(
                  "w-5 h-5",
                  activeTab === item.id ? "text-ovec-gold-light" : "text-slate-400 group-hover:text-ovec-red"
                )} />
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="mt-auto pt-6 border-t border-stone-100">
            <div className="flex items-center gap-3 px-2 mb-6">
              <img 
                src={profile.photoURL || `https://ui-avatars.com/api/?name=${profile.displayName}`} 
                alt={profile.displayName}
                className="w-10 h-10 rounded-full border-2 border-white shadow-sm"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-[#1a1a1a] truncate">{profile.displayName}</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider">{profile.role}</p>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-red-500 hover:bg-red-50 transition-all duration-200"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">ออกจากระบบ</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-md border-b border-stone-100 px-6 py-4 flex items-center justify-between lg:justify-end">
          <button 
            className="lg:hidden p-2 hover:bg-stone-100 rounded-xl"
            onClick={() => setIsSidebarOpen(true)}
          >
            <Menu className="w-6 h-6 text-gray-600" />
          </button>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <p className="text-xs text-gray-400">ยินดีต้อนรับ</p>
              <p className="text-sm font-bold text-[#1a1a1a]">{profile.displayName}</p>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-10">
          <div className="max-w-6xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
