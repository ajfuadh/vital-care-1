export type ProfessionalRole = 'Doctor' | 'Nurse' | 'Physiotherapist' | 'Specialist';
export type UserRole = 'patient' | 'professional' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: any;
  avatar?: string;
  bio?: string;
  membershipPlanId?: string;
  membershipStatus?: 'active' | 'inactive';
}

export interface Review {
  id: string;
  patientName: string;
  rating: number;
  comment: string;
  createdAt: any;
}

export interface Professional {
  id: string;
  name: string;
  role: ProfessionalRole;
  specialty: string;
  experience: number;
  rating: number;
  reviewsCount: number;
  pricePerVisit: number;
  bio: string;
  imageUrl: string;
  availability: string[];
  education: string;
  languages: string[];
  location: string;
  verification: {
    certificateVerified: boolean;
    kycApproved: boolean;
    fingerprintingDone: boolean;
    faceSelfieVerified: boolean;
  };
  reviews: Review[];
}

export interface MedicalRecord {
  id: string;
  patientUid: string;
  title: string;
  type: 'prescription' | 'lab_report' | 'other';
  fileUrl: string;
  uploadedAt: any;
  sharedWith?: string[]; // Array of professional UIDs
}

export interface AccessRequest {
  id: string;
  professionalUid: string;
  professionalName: string;
  patientUid: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: any;
}

export interface Booking {
  id: string;
  professionalId: string;
  professionalName: string;
  patientUid: string;
  patientName: string;
  date: string;
  time: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  type: 'home_visit' | 'video_consult' | 'clinic_visit';
  details: string;
  createdAt: any;
}

export interface MembershipPlan {
  id: string;
  name: string;
  price: number;
  features: string[];
  recommended?: boolean;
}
