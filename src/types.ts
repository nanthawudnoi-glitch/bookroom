export type UserRole = 'admin' | 'staff' | 'head_buildings' | 'head_media';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  createdAt: string;
}

export interface Room {
  id: string;
  name: string;
  description: string;
  capacity: number;
  image: string;
  facilities: string[];
}

export interface Amenity {
  id: string;
  name: string;
  icon?: string;
}

export type BookingStatus = 'pending' | 'review_buildings' | 'review_media' | 'approved' | 'rejected';

export interface Booking {
  id: string;
  roomId: string;
  roomName: string;
  userId: string;
  userName: string;
  userEmail: string;
  bookerName: string;
  department: string;
  phoneNumber: string;
  purpose: string;
  startDate: string;
  endDate: string;
  status: BookingStatus;
  createdAt: string;
  requestedAmenities: { name: string; quantity: number }[];
  adminComment?: string;
  buildingsReviewer?: string;
  mediaReviewer?: string;
}
