/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection } from 'firebase/firestore';
import { UserProfile, Room, Booking } from './types';
import Auth from './components/Auth';
import Layout from './components/Layout';
import RoomList from './components/RoomList';
import MyBookings from './components/MyBookings';
import BookingOverview from './components/BookingOverview';
import AdminDashboard from './components/AdminDashboard';
import RoomManagement from './components/RoomManagement';
import UserManagement from './components/UserManagement';
import AmenityManagement from './components/AmenityManagement';
import PrintDocuments from './components/PrintDocuments';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [rooms, setRooms] = useState<Room[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          
          if (userDoc.exists()) {
            setProfile(userDoc.data() as UserProfile);
          } else {
            // Create default profile
            const isDefaultAdmin = firebaseUser.email === 'nanthawudnoi@gmail.com';
            const newProfile: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || 'User',
              photoURL: firebaseUser.photoURL || '',
              role: isDefaultAdmin ? 'admin' : 'staff',
              createdAt: new Date().toISOString(),
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
            setProfile(newProfile);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(collection(db, 'rooms'), (snapshot) => {
      const roomData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));
      setRooms(roomData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'rooms');
    });
    return () => unsubscribe();
  }, [user]);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-ovec-red" />
      </div>
    );
  }

  if (!user || !profile) {
    return <Auth />;
  }

  return (
    <Layout profile={profile} activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'overview' && <BookingOverview profile={profile} />}
      {activeTab === 'rooms' && <RoomList rooms={rooms} profile={profile} />}
      {activeTab === 'my-bookings' && <MyBookings profile={profile} />}
      {activeTab === 'print' && <PrintDocuments profile={profile} />}
      {activeTab === 'admin' && (profile.role === 'admin' || profile.role === 'head_buildings' || profile.role === 'head_media') && <AdminDashboard profile={profile} />}
      {activeTab === 'manage-rooms' && profile.role === 'admin' && <RoomManagement rooms={rooms} />}
      {activeTab === 'manage-users' && profile.role === 'admin' && <UserManagement />}
      {activeTab === 'manage-amenities' && profile.role === 'admin' && <AmenityManagement />}
    </Layout>
  );
}
