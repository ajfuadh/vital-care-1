import { Professional, MembershipPlan } from './types';

export const professionals: Professional[] = [
  {
    id: '1',
    name: 'Dr. Sarah Mitchell',
    role: 'Doctor',
    specialty: 'Cardiologist',
    experience: 12,
    rating: 4.9,
    reviewsCount: 128,
    pricePerVisit: 150,
    bio: 'Board-certified cardiologist with over 12 years of experience in managing chronic heart conditions and preventive care. Dedicated to providing personalized heart health management in the comfort of your home.',
    imageUrl: 'https://images.unsplash.com/photo-1559839734-2b71f153678f?auto=format&fit=crop&q=80&w=400',
    availability: ['Mon', 'Wed', 'Fri'],
    education: 'Harvard Medical School',
    languages: ['English', 'Spanish'],
    location: 'Downtown Medical Center, NY',
    verification: {
      certificateVerified: true,
      kycApproved: true,
      fingerprintingDone: true,
      faceSelfieVerified: true
    },
    reviews: [
      { id: 'r1', patientName: 'John Doe', rating: 5, comment: 'Excellent care and very professional.', createdAt: new Date() },
      { id: 'r2', patientName: 'Jane Smith', rating: 4, comment: 'Very knowledgeable and helpful.', createdAt: new Date() }
    ]
  },
  {
    id: '2',
    name: 'James Wilson',
    role: 'Physiotherapist',
    specialty: 'Sports Rehabilitation',
    experience: 8,
    rating: 4.8,
    reviewsCount: 95,
    pricePerVisit: 90,
    bio: 'Specializing in post-operative recovery and sports injury rehabilitation. I focus on evidence-based manual therapy and personalized exercise programs to restore mobility and strength.',
    imageUrl: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400',
    availability: ['Tue', 'Thu', 'Sat'],
    education: 'Stanford University',
    languages: ['English'],
    location: 'Westside Rehab Clinic, NY',
    verification: {
      certificateVerified: true,
      kycApproved: true,
      fingerprintingDone: true,
      faceSelfieVerified: false
    },
    reviews: [
      { id: 'r3', patientName: 'Mike Johnson', rating: 5, comment: 'Recovered much faster than expected!', createdAt: new Date() }
    ]
  },
  {
    id: '3',
    name: 'Elena Rodriguez',
    role: 'Nurse',
    specialty: 'Geriatric Care',
    experience: 10,
    rating: 4.9,
    reviewsCount: 210,
    pricePerVisit: 75,
    bio: 'Compassionate registered nurse with a decade of experience in elderly care. Expert in medication management, wound care, and providing emotional support to patients and their families.',
    imageUrl: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&q=80&w=400',
    availability: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    education: 'Johns Hopkins University',
    languages: ['English', 'Spanish', 'Portuguese'],
    location: 'Community Health Hub, NY',
    verification: {
      certificateVerified: true,
      kycApproved: true,
      fingerprintingDone: false,
      faceSelfieVerified: true
    },
    reviews: [
      { id: 'r4', patientName: 'Sarah Lee', rating: 5, comment: 'So kind and patient with my grandmother.', createdAt: new Date() }
    ]
  },
  {
    id: '4',
    name: 'Dr. Robert Chen',
    role: 'Doctor',
    specialty: 'General Practitioner',
    experience: 15,
    rating: 4.7,
    reviewsCount: 340,
    pricePerVisit: 120,
    bio: 'Experienced family physician focused on holistic health and preventive medicine. I believe in building long-term relationships with patients to ensure comprehensive health management.',
    imageUrl: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=400',
    availability: ['Mon', 'Tue', 'Thu'],
    education: 'Yale School of Medicine',
    languages: ['English', 'Mandarin'],
    location: 'Central Health Plaza, NY',
    verification: {
      certificateVerified: true,
      kycApproved: true,
      fingerprintingDone: true,
      faceSelfieVerified: true
    },
    reviews: []
  },
  {
    id: '5',
    name: 'Sophie Bennett',
    role: 'Physiotherapist',
    specialty: 'Neurological Rehab',
    experience: 6,
    rating: 4.9,
    reviewsCount: 64,
    pricePerVisit: 95,
    bio: 'Dedicated to helping patients with neurological conditions regain independence. Specialized in stroke recovery and Parkinson\'s disease management.',
    imageUrl: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&q=80&w=400',
    availability: ['Wed', 'Fri', 'Sun'],
    education: 'University of Toronto',
    languages: ['English', 'French'],
    location: 'Neuro Recovery Center, NY',
    verification: {
      certificateVerified: true,
      kycApproved: true,
      fingerprintingDone: true,
      faceSelfieVerified: true
    },
    reviews: []
  },
  {
    id: '6',
    name: 'Dr. Emily Vance',
    role: 'Doctor',
    specialty: 'Pediatrician',
    experience: 9,
    rating: 4.9,
    reviewsCount: 156,
    pricePerVisit: 130,
    bio: 'Passionate pediatrician providing comprehensive care for children from infancy through adolescence. Expert in developmental milestones and childhood immunizations.',
    imageUrl: 'https://images.unsplash.com/photo-1559839734-2b71f153678f?auto=format&fit=crop&q=80&w=400',
    availability: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    education: 'Columbia University',
    languages: ['English'],
    location: 'Kids Care Clinic, NY',
    verification: {
      certificateVerified: true,
      kycApproved: true,
      fingerprintingDone: true,
      faceSelfieVerified: true
    },
    reviews: []
  },
  {
    id: '7',
    name: 'Marcus Thorne',
    role: 'Nurse',
    specialty: 'Critical Care',
    experience: 11,
    rating: 4.8,
    reviewsCount: 89,
    pricePerVisit: 85,
    bio: 'Highly skilled critical care nurse providing specialized medical support for patients with acute health needs. Dedicated to patient safety and recovery.',
    imageUrl: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400',
    availability: ['Sat', 'Sun'],
    education: 'University of Pennsylvania',
    languages: ['English', 'German'],
    location: 'Acute Care Hospital, NY',
    verification: {
      certificateVerified: true,
      kycApproved: true,
      fingerprintingDone: true,
      faceSelfieVerified: true
    },
    reviews: []
  }
];

export const membershipPlans: MembershipPlan[] = [
  {
    id: 'basic',
    name: 'Basic Care',
    price: 49,
    features: [
      '1 Home Visit per month',
      '24/7 Chat Support',
      'Digital Health Records',
      '10% Discount on extra visits'
    ]
  },
  {
    id: 'standard',
    name: 'Vital Care Plus',
    price: 149,
    features: [
      'Weekly Home Visits (4/mo)',
      'Priority Booking',
      'Personal Health Coordinator',
      '20% Discount on extra visits',
      'Family Coverage (up to 2)'
    ],
    recommended: true
  },
  {
    id: 'premium',
    name: 'Elite Health',
    price: 299,
    features: [
      'Unlimited Video Consults',
      'Weekly Home Visits (4/mo)',
      'Advanced Health Analytics',
      'Family Coverage (up to 4)',
      'Emergency Priority Response'
    ]
  }
];
