/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as React from 'react';
import { useState, useEffect, useRef, Component, ErrorInfo, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Calendar, 
  ShieldCheck, 
  MapPin, 
  Star, 
  Clock, 
  User, 
  Activity, 
  Phone, 
  Menu, 
  X,
  ChevronRight,
  CheckCircle2,
  ArrowRight,
  LogOut,
  LogIn,
  FileText,
  UserPlus,
  Zap,
  Bell,
  Settings,
  LayoutDashboard,
  Briefcase,
  Shield,
  MessageSquare,
  Send,
  Plus,
  Upload,
  File,
  Loader2,
  Camera
} from 'lucide-react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc,
  serverTimestamp,
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot
} from 'firebase/firestore';
import { 
  ref, 
  uploadBytes, 
  getDownloadURL 
} from 'firebase/storage';
import { auth, db, storage, handleFirestoreError, OperationType, testConnection } from './firebase';
import { cn } from './lib/utils';
import { professionals, membershipPlans } from './data';
import { 
  UserProfile, 
  UserRole, 
  Professional, 
  ProfessionalRole, 
  Booking, 
  MedicalRecord, 
  AccessRequest,
  MembershipPlan
} from './types';

import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// --- Error Boundary ---

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends (React.Component as any) {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Neural link established, but data corruption detected.";
      try {
        const parsedError = JSON.parse(this.state.error?.message || "");
        if (parsedError.error) errorMessage = parsedError.error;
      } catch (e) {
        errorMessage = this.state.error?.message || errorMessage;
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-black">
          <div className="glass-neon p-12 rounded-[3rem] border border-neon-pink/30 shadow-[0_0_50px_rgba(255,0,255,0.1)] max-w-md text-center">
            <div className="w-24 h-24 bg-neon-pink/10 text-neon-pink rounded-full flex items-center justify-center mx-auto mb-8 neon-glow-pink">
              <Shield size={48} />
            </div>
            <h2 className="text-3xl font-display font-bold text-white mb-4 tracking-tighter">System Error</h2>
            <p className="text-white/40 mb-10 leading-relaxed font-medium">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full bg-neon-pink text-white py-5 rounded-2xl font-bold hover:shadow-[0_0_30px_rgba(255,0,255,0.4)] transition-all active:scale-95"
            >
              Reboot Terminal
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const AlertCircle = ({ size }: { size: number }) => <X size={size} />; // Fallback icon

// --- Components ---

const Navbar = ({ 
  userProfile, 
  onLogin, 
  onLogout, 
  activeTab, 
  setActiveTab 
}: { 
  userProfile: UserProfile | null, 
  onLogin: () => void, 
  onLogout: () => void,
  activeTab: string,
  setActiveTab: (tab: any) => void
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={cn(
      "fixed top-0 left-0 right-0 z-50 transition-all duration-500 px-6",
      isScrolled ? "py-3" : "py-6"
    )}>
      <div className={cn(
        "max-w-7xl mx-auto flex items-center justify-between px-6 py-3 rounded-2xl transition-all duration-500",
        isScrolled ? "glass-neon shadow-[0_0_30px_rgba(0,245,255,0.1)] border border-white/10" : "bg-transparent"
      )}>
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setActiveTab('landing')}>
          <div className="w-10 h-10 bg-neon-cyan rounded-xl flex items-center justify-center text-black shadow-[0_0_20px_rgba(0,245,255,0.5)] transition-transform group-hover:scale-110 group-hover:rotate-12">
            <Activity size={24} />
          </div>
          <span className="text-xl font-display font-bold tracking-tighter neon-text-cyan">VITAL CARE</span>
        </div>

        <div className="hidden md:flex items-center gap-8">
          <button 
            onClick={() => setActiveTab('landing')}
            className={cn("text-[10px] font-bold uppercase tracking-widest transition-all hover:neon-text-cyan", activeTab === 'landing' ? "neon-text-cyan" : "text-white/40")}
          >
            Explore
          </button>
          {userProfile && (
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={cn("text-[10px] font-bold uppercase tracking-widest transition-all hover:neon-text-cyan", activeTab === 'dashboard' ? "neon-text-cyan" : "text-white/40")}
            >
              Dashboard
            </button>
          )}
          
          <div className="w-px h-5 bg-white/10 mx-1" />

          {userProfile ? (
            <div className="flex items-center gap-5">
              <div className="flex items-center gap-3 glass-neon px-3 py-1.5 rounded-xl border border-white/10">
                <div className="w-8 h-8 bg-neon-purple rounded-lg flex items-center justify-center font-bold text-xs shadow-[0_0_15px_rgba(138,43,226,0.4)]">
                  {userProfile.displayName?.[0] || 'U'}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-white leading-none">{userProfile.displayName}</span>
                  <span className="text-[9px] text-neon-cyan font-bold uppercase tracking-[0.2em] mt-1">{userProfile.role}</span>
                </div>
              </div>
              <button 
                onClick={onLogout}
                className="text-white/20 hover:text-neon-pink transition-all hover:scale-110"
                title="Logout"
              >
                <LogOut size={20} />
              </button>
            </div>
          ) : (
            <button 
              onClick={onLogin}
              className="bg-white text-black px-6 py-2.5 rounded-xl text-xs font-bold hover:bg-neon-cyan transition-all active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.2)]"
            >
              Initialize Link
            </button>
          )}
        </div>

        <button className="md:hidden text-white/60" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <X size={32} /> : <Menu size={32} />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden absolute top-full left-6 right-6 mt-4 glass-neon rounded-3xl border border-white/10 p-8 shadow-2xl"
          >
            <div className="flex flex-col gap-8">
              <button 
                onClick={() => { setActiveTab('landing'); setIsMobileMenuOpen(false); }}
                className="text-lg font-bold text-white/60 hover:text-neon-cyan text-left"
              >
                Explore
              </button>
              {userProfile && (
                <button 
                  onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }}
                  className="text-lg font-bold text-white/60 hover:text-neon-cyan text-left"
                >
                  Dashboard
                </button>
              )}
              <div className="h-px bg-white/10" />
              {userProfile ? (
                <button 
                  onClick={() => { onLogout(); setIsMobileMenuOpen(false); }}
                  className="text-lg font-bold text-neon-pink text-left flex items-center gap-3"
                >
                  <LogOut size={20} /> Logout
                </button>
              ) : (
                <button 
                  onClick={() => { onLogin(); setIsMobileMenuOpen(false); }}
                  className="bg-white text-black py-5 rounded-2xl font-bold text-center"
                >
                  Initialize Link
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

// ... (ProfessionalCard and Modal components remain the same) ...

const ProfessionalCard = ({ professional, onClick }: { professional: Professional, onClick: () => void, key?: string | number }) => (
  <motion.div 
    layout
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ 
      y: -12, 
      scale: 1.02,
      boxShadow: "0 0 40px rgba(0, 245, 255, 0.15)"
    }}
    transition={{ type: "spring", stiffness: 300, damping: 20 }}
    className="glass-neon rounded-[2rem] overflow-hidden group cursor-pointer border border-white/5 hover:border-neon-cyan/50 transition-all duration-500"
    onClick={onClick}
  >
    <div className="relative h-48 overflow-hidden">
      <img 
        src={professional.imageUrl} 
        alt={professional.name} 
        className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110 opacity-80 group-hover:opacity-100"
        referrerPolicy="no-referrer"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
      
      <div className="absolute top-3 right-3 glass-neon px-2 py-1 rounded-lg flex items-center gap-1.5 shadow-xl border border-neon-cyan/20">
        <Star size={10} className="text-neon-cyan fill-neon-cyan" />
        <span className="text-[10px] font-bold text-white">{professional.rating}</span>
      </div>

      <div className="absolute bottom-3 left-3 flex gap-1">
        {professional.verification.certificateVerified && <ShieldCheck size={14} className="text-neon-cyan drop-shadow-[0_0_5px_rgba(0,245,255,0.5)]" />}
        {professional.verification.kycApproved && <CheckCircle2 size={14} className="text-neon-purple drop-shadow-[0_0_5px_rgba(191,0,255,0.5)]" />}
      </div>
      
      <div className="absolute bottom-3 right-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
        <button className="bg-neon-cyan text-black px-4 py-2 rounded-lg font-bold text-[9px] uppercase tracking-widest shadow-[0_0_20px_rgba(0,245,255,0.4)]">
          View Details
        </button>
      </div>
    </div>
    <div className="p-6">
      <div className="flex justify-between items-start mb-2">
        <div>
          <span className="text-neon-cyan text-[8px] font-bold uppercase tracking-[0.3em] mb-1 block">
            {professional.role} • {professional.specialty}
          </span>
          <h3 className="text-lg font-display font-bold text-white tracking-tight group-hover:neon-text-cyan transition-all">{professional.name}</h3>
        </div>
        <span className="text-base font-bold text-neon-purple">₹{professional.pricePerVisit}<span className="text-[9px] text-white/40">/visit</span></span>
      </div>
      
      <div className="flex items-center gap-1.5 text-white/40 mb-3">
        <MapPin size={10} />
        <span className="text-[9px] font-bold uppercase tracking-widest truncate">{professional.location}</span>
      </div>

      <p className="text-xs text-white/60 mb-4 font-medium leading-relaxed line-clamp-2">{professional.bio}</p>
      
      <div className="flex items-center gap-4 pt-4 border-t border-white/5">
        <div className="flex items-center gap-1.5 text-white/40">
          <Clock size={12} />
          <span className="text-[9px] font-bold uppercase tracking-widest">{professional.experience}Y Exp</span>
        </div>
        <div className="flex items-center gap-1.5 text-white/40">
          <MessageSquare size={12} className="text-neon-cyan" />
          <span className="text-[9px] font-bold uppercase tracking-widest">{professional.reviewsCount} Reviews</span>
        </div>
      </div>
    </div>
  </motion.div>
);

const ProfessionalDetailsModal = ({ 
  isOpen, 
  onClose, 
  professional, 
  onBook,
  onChat
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  professional: Professional | null,
  onBook: () => void,
  onChat: () => void
}) => {
  if (!professional) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-8 max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex flex-col md:flex-row gap-8 mb-8">
          <div className="w-full md:w-48 h-48 rounded-3xl overflow-hidden border border-white/10 shrink-0">
            <img 
              src={professional.imageUrl} 
              alt={professional.name} 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex-1">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="neon-text-cyan font-bold text-[10px] uppercase tracking-[0.3em] mb-2">{professional.role} • {professional.specialty}</p>
                <h2 className="text-3xl font-display font-bold text-white tracking-tighter">{professional.name}</h2>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1.5 justify-end mb-1">
                  <Star size={16} className="text-neon-cyan fill-neon-cyan" />
                  <span className="text-xl font-display font-bold text-white">{professional.rating}</span>
                </div>
                <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest">{professional.reviewsCount} Reviews</p>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-3 mb-6">
              {[
                { label: 'Certificates', verified: professional.verification.certificateVerified, icon: <ShieldCheck size={14} /> },
                { label: 'KYC Approved', verified: professional.verification.kycApproved, icon: <CheckCircle2 size={14} /> },
                { label: 'Fingerprinting', verified: professional.verification.fingerprintingDone, icon: <Activity size={14} /> },
                { label: 'Face ID', verified: professional.verification.faceSelfieVerified, icon: <User size={14} /> },
              ].map((badge, i) => (
                <div 
                  key={i} 
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-full text-[9px] font-bold uppercase tracking-widest border transition-all",
                    badge.verified 
                      ? "border-neon-cyan/50 bg-neon-cyan/10 text-neon-cyan shadow-[0_0_10px_rgba(0,245,255,0.2)]" 
                      : "border-white/5 bg-white/5 text-white/20"
                  )}
                >
                  {badge.icon}
                  {badge.label}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="glass-neon p-4 rounded-2xl border border-white/5">
                <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Location</p>
                <div className="flex items-center gap-2 text-white text-xs font-medium">
                  <MapPin size={12} className="text-neon-cyan" />
                  {professional.location}
                </div>
              </div>
              <div className="glass-neon p-4 rounded-2xl border border-white/5">
                <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Experience</p>
                <div className="flex items-center gap-2 text-white text-xs font-medium">
                  <Clock size={12} className="text-neon-purple" />
                  {professional.experience} Years Professional
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8 mb-8">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-3">Professional Bio</h3>
            <p className="text-white/60 text-sm leading-relaxed font-medium">{professional.bio}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-3">Education</h3>
              <p className="text-white/60 text-sm font-medium">{professional.education}</p>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-3">Languages</h3>
              <div className="flex flex-wrap gap-2">
                {professional.languages.map((lang, i) => (
                  <span key={i} className="px-3 py-1 bg-white/5 rounded-lg text-[10px] font-bold text-white/60 uppercase tracking-widest">{lang}</span>
                ))}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-4">Patient Reviews</h3>
            <div className="space-y-4">
              {professional.reviews.length > 0 ? professional.reviews.map((review) => (
                <div key={review.id} className="glass-neon p-5 rounded-2xl border border-white/5">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-white/5 rounded-lg flex items-center justify-center text-neon-cyan font-bold text-xs">
                        {review.patientName[0]}
                      </div>
                      <span className="text-sm font-bold text-white">{review.patientName}</span>
                    </div>
                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={10} className={cn(i < review.rating ? "text-neon-cyan fill-neon-cyan" : "text-white/10")} />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-white/60 font-medium leading-relaxed">{review.comment}</p>
                </div>
              )) : (
                <div className="text-center py-8 glass-neon rounded-2xl border border-dashed border-white/10">
                  <p className="text-white/40 text-xs">No reviews yet for this professional.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <button 
            onClick={onChat}
            className="flex-1 glass-neon text-white border border-white/10 py-4 rounded-xl font-bold text-sm hover:bg-white/5 transition-all active:scale-95 flex items-center justify-center gap-3"
          >
            <MessageSquare size={18} className="text-neon-cyan" /> Private Chat
          </button>
          <button 
            onClick={onBook}
            className="flex-[2] bg-neon-cyan text-black py-4 rounded-xl font-bold text-sm shadow-[0_0_30px_rgba(0,245,255,0.3)] hover:shadow-[0_0_50px_rgba(0,245,255,0.5)] transition-all active:scale-95"
          >
            Initialize Booking
          </button>
        </div>
      </div>
    </Modal>
  );
};

const AIChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([
    { role: 'ai', text: 'Hello! I am your Vital Care AI assistant. How can I help you with your booking or medical queries today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          { role: 'user', parts: [{ text: `You are an AI assistant for "Vital Care", a futuristic healthcare platform. Answer user queries about booking, medical professionals, or general health doubts. User says: ${userMsg}` }] }
        ],
        config: {
          systemInstruction: "You are a helpful, professional, and concise AI assistant for Vital Care. You help users with booking details, explaining professional roles, and answering common health doubts. Always maintain a futuristic, caring tone."
        }
      });

      setMessages(prev => [...prev, { role: 'ai', text: response.text || "I'm sorry, I couldn't process that request." }]);
    } catch (error) {
      console.error('AI Chat Error:', error);
      setMessages(prev => [...prev, { role: 'ai', text: "Neural link interrupted. Please try again later." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-8 right-8 z-[100]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="absolute bottom-20 right-0 w-80 md:w-96 glass-neon rounded-3xl border border-white/10 shadow-2xl overflow-hidden flex flex-col h-[500px]"
          >
            <div className="p-5 border-b border-white/10 flex justify-between items-center bg-white/5">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-neon-cyan rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(0,245,255,0.4)]">
                  <Zap size={18} className="text-black" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Vital AI</h4>
                  <p className="text-[9px] text-neon-cyan font-bold uppercase tracking-widest">Active Assistant</p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-white/40 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
              {messages.map((msg, i) => (
                <div key={i} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                  <div className={cn(
                    "max-w-[80%] p-3 rounded-2xl text-xs font-medium leading-relaxed",
                    msg.role === 'user' 
                      ? "bg-neon-cyan text-black rounded-tr-none" 
                      : "glass-neon border border-white/5 text-white/80 rounded-tl-none"
                  )}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="glass-neon border border-white/5 p-3 rounded-2xl rounded-tl-none">
                    <Loader2 size={16} className="animate-spin text-neon-cyan" />
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-white/10 bg-black/40">
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Ask about booking..."
                  className="w-full glass-neon border border-white/10 h-12 pl-4 pr-12 rounded-xl focus:outline-none focus:border-neon-cyan/50 text-xs text-white"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                />
                <button 
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-neon-cyan text-black rounded-lg flex items-center justify-center hover:shadow-[0_0_10px_rgba(0,245,255,0.4)] transition-all disabled:opacity-50"
                >
                  <Send size={14} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1, rotate: 5 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-neon-cyan text-black rounded-2xl flex items-center justify-center shadow-[0_0_30px_rgba(0,245,255,0.4)] hover:shadow-[0_0_50px_rgba(0,245,255,0.6)] transition-all"
      >
        {isOpen ? <X size={24} /> : <Zap size={24} />}
      </motion.button>
    </div>
  );
};

const LoginPage = ({ onLogin, onBack }: { onLogin: (email: string, pass: string, isSignUp: boolean, name?: string, role?: UserRole) => void, onBack: () => void }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('patient');
  const [name, setName] = useState('');

  return (
    <div className="fixed inset-0 z-[200] bg-black flex items-center justify-center p-6 overflow-y-auto">
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-0 left-0 w-[800px] h-[800px] bg-neon-cyan/5 rounded-full blur-[150px] -ml-64 -mt-64" />
        <div className="absolute bottom-0 right-0 w-[800px] h-[800px] bg-neon-purple/5 rounded-full blur-[150px] -mr-64 -mb-64" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md glass-neon p-12 rounded-[3rem] border border-white/10 shadow-2xl relative"
      >
        <button 
          onClick={onBack}
          className="absolute top-8 left-8 text-white/40 hover:text-white transition-colors flex items-center gap-2 text-xs font-bold uppercase tracking-widest"
        >
          <ArrowRight size={16} className="rotate-180" /> Back
        </button>

        <div className="text-center mb-10 pt-4">
          <div className="w-16 h-16 bg-neon-cyan rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(0,245,255,0.4)]">
            <Activity size={32} className="text-black" />
          </div>
          <h2 className="text-4xl font-display font-bold text-white mb-2 tracking-tighter">
            {isSignUp ? 'Create Identity' : 'Neural Link'}
          </h2>
          <p className="text-white/40 text-sm font-medium">Access the Vital Care network.</p>
        </div>

        <div className="space-y-6">
          {isSignUp && (
            <>
              <div>
                <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Full Name</label>
                <input 
                  type="text" 
                  placeholder="Enter your name"
                  className="w-full glass-neon border border-white/10 h-14 px-5 rounded-xl focus:outline-none focus:border-neon-cyan/50 text-white text-sm font-medium"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Grid Role</label>
                <div className="grid grid-cols-2 gap-3">
                  {(['patient', 'professional'] as const).map((r) => (
                    <button
                      key={r}
                      onClick={() => setRole(r)}
                      className={cn(
                        "py-3 rounded-lg font-bold text-[9px] uppercase tracking-widest border transition-all",
                        role === r 
                          ? "bg-neon-cyan/20 border-neon-cyan text-neon-cyan shadow-[0_0_15px_rgba(0,245,255,0.2)]" 
                          : "glass-neon border-white/5 text-white/40 hover:border-white/20"
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Email Address</label>
            <input 
              type="email" 
              placeholder="name@example.com"
              className="w-full glass-neon border border-white/10 h-14 px-5 rounded-xl focus:outline-none focus:border-neon-cyan/50 text-white text-sm font-medium"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Access Key</label>
            <input 
              type="password" 
              placeholder="••••••••"
              className="w-full glass-neon border border-white/10 h-14 px-5 rounded-xl focus:outline-none focus:border-neon-cyan/50 text-white text-sm font-medium"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button 
            onClick={() => onLogin(email, password, isSignUp, name, role)}
            className="w-full bg-white text-black py-4 rounded-xl font-bold text-base hover:bg-neon-cyan transition-all active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.2)]"
          >
            {isSignUp ? 'Initialize Identity' : 'Establish Link'}
          </button>

          <div className="text-center pt-4">
            <button 
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-white/40 hover:text-neon-cyan transition-colors text-xs font-bold uppercase tracking-widest"
            >
              {isSignUp ? 'Already have a link? Sign In' : 'Need an identity? Sign Up'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

const Modal = ({ isOpen, onClose, children }: { isOpen: boolean, onClose: () => void, children: React.ReactNode }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-md"
        />
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative glass-neon w-full max-w-2xl rounded-[3rem] overflow-hidden shadow-2xl border border-white/10"
        >
          {children}
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

// --- Dashboard Components ---

const PatientDashboard = ({ userProfile, setIsProfileEditOpen }: { userProfile: UserProfile, setIsProfileEditOpen: (open: boolean) => void }) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMedicalRecordsOpen, setIsMedicalRecordsOpen] = useState(false);
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  useEffect(() => {
    const qBookings = query(
      collection(db, 'bookings'),
      where('patientUid', '==', userProfile.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribeBookings = onSnapshot(qBookings, (snapshot) => {
      setBookings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking)));
      setLoading(false);
    });

    const qRecords = query(
      collection(db, 'medical_records'),
      where('patientUid', '==', userProfile.uid),
      orderBy('uploadedAt', 'desc')
    );
    const unsubscribeRecords = onSnapshot(qRecords, (snapshot) => {
      setMedicalRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MedicalRecord)));
    });

    return () => {
      unsubscribeBookings();
      unsubscribeRecords();
    };
  }, [userProfile]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-24">
      <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <motion.div 
          initial={{ opacity: 0, x: -20 }} 
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-6"
        >
          <div className="w-20 h-20 rounded-3xl glass-neon border border-white/10 overflow-hidden relative group">
            {userProfile.avatar ? (
              <img src={userProfile.avatar} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-white/5">
                <User className="text-white/20" size={32} />
              </div>
            )}
            <button 
              onClick={() => setIsProfileEditOpen(true)}
              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
            >
              <Settings size={20} className="text-white" />
            </button>
          </div>
          <div>
            <p className="neon-text-cyan font-bold text-[10px] uppercase tracking-[0.3em] mb-3">Patient Terminal</p>
            <h1 className="text-4xl md:text-5xl font-display font-bold text-white tracking-tighter">
              Vital Link Active, <br />
              <span className="text-white/40">{userProfile.displayName}</span>
            </h1>
            {userProfile.bio && (
              <p className="text-white/40 text-xs mt-2 max-w-md line-clamp-2 font-medium italic">"{userProfile.bio}"</p>
            )}
          </div>
        </motion.div>
        <div className="flex gap-3">
          <button className="glass-neon p-3 rounded-xl neon-text-cyan hover:bg-neon-cyan/10 transition-all">
            <Bell size={20} />
          </button>
          <button 
            onClick={() => setIsProfileEditOpen(true)}
            className="glass-neon p-3 rounded-xl text-white/60 hover:bg-white/5 transition-all"
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Stats */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: 'Upcoming Visits', value: bookings.filter(b => b.status === 'confirmed').length, icon: <Calendar size={18} />, color: 'neon-text-cyan', onClick: () => {} },
              { label: 'Health Records', value: medicalRecords.length, icon: <FileText size={18} />, color: 'neon-text-purple', onClick: () => setIsMedicalRecordsOpen(true) },
              { label: 'Membership', value: userProfile.membershipPlanId || 'Basic', icon: <ShieldCheck size={18} />, color: 'neon-text-pink', onClick: () => {} },
            ].map((stat, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                onClick={stat.onClick}
                className={cn(
                  "glass-neon p-6 rounded-2xl border border-white/5 relative overflow-hidden group",
                  stat.onClick !== (() => {}) && "cursor-pointer hover:border-white/20"
                )}
              >
                <div className="absolute top-0 right-0 w-20 h-20 bg-white/5 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-150" />
                <div className={cn("mb-3", stat.color)}>
                  {stat.icon}
                </div>
                <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">{stat.label}</p>
                <p className="text-2xl font-display font-bold text-white">{stat.value}</p>
              </motion.div>
            ))}
          </section>

          {/* Active Bookings */}
          <section>
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-display font-bold text-white tracking-tight">Upcoming Visits</h2>
              <button className="text-[10px] font-bold neon-text-cyan uppercase tracking-widest">View All</button>
            </div>
            
            {loading ? (
              <div className="flex justify-center py-20">
                <div className="w-10 h-10 border-4 border-white/10 border-t-neon-cyan rounded-full animate-spin" />
              </div>
            ) : bookings.length > 0 ? (
              <div className="space-y-4">
                {bookings.map((req, i) => (
                  <motion.div 
                    key={req.id} 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="glass-neon p-6 rounded-3xl border border-white/5 flex items-center justify-between group hover:border-neon-cyan/30 transition-all"
                  >
                    <div className="flex items-center gap-6">
                      <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center text-neon-cyan group-hover:neon-glow-cyan transition-all">
                        <Activity size={24} />
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-lg">{req.professionalName}</h4>
                        <p className="text-xs text-white/40 font-medium tracking-wide">{req.date} @ {req.time}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <span className={cn(
                        "px-4 py-1.5 rounded-full text-[9px] font-bold uppercase tracking-widest border",
                        req.status === 'confirmed' ? "border-neon-cyan text-neon-cyan bg-neon-cyan/10" : 
                        req.status === 'pending' ? "border-neon-purple text-neon-purple bg-neon-purple/10" :
                        "border-white/20 text-white/40"
                      )}>
                        {req.status}
                      </span>
                      <ChevronRight size={20} className="text-white/20 group-hover:text-neon-cyan transition-colors" />
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="glass-neon rounded-[3rem] p-20 text-center border border-dashed border-white/10">
                <p className="text-white/40 font-medium">No upcoming visits scheduled in the grid.</p>
              </div>
            )}
          </section>
        </div>

        <div className="space-y-8">
          {/* Quick Connect */}
          <section className="bg-gradient-to-br from-neon-purple/20 to-neon-pink/20 p-10 rounded-[3rem] border border-white/10 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-48 h-48 bg-neon-cyan/10 rounded-full blur-[60px] -mr-24 -mt-24" />
            <div className="relative z-10">
              <div className="w-14 h-14 glass-neon rounded-2xl flex items-center justify-center mb-8 neon-glow-cyan">
                <Phone size={28} className="text-neon-cyan" />
              </div>
              <h3 className="text-2xl font-display font-bold text-white mb-3 tracking-tight">Emergency Support</h3>
              <p className="text-white/60 text-sm mb-10 leading-relaxed font-medium">Connect with our neural healthcare support network for instant assistance.</p>
              <button 
                onClick={() => setIsEmergencyModalOpen(true)}
                className="w-full bg-white text-black py-5 rounded-2xl font-bold text-sm hover:bg-neon-cyan transition-all active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.2)]"
              >
                Initialize Emergency Link
              </button>
            </div>
          </section>

          {/* Modals */}
          <Modal isOpen={isMedicalRecordsOpen} onClose={() => setIsMedicalRecordsOpen(false)}>
            <div className="p-10">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-4xl font-display font-bold text-white tracking-tighter">Medical Records</h2>
                <button 
                  onClick={() => setIsUploadModalOpen(true)}
                  className="bg-neon-purple text-white px-6 py-2 rounded-xl font-bold text-xs flex items-center gap-2 hover:shadow-[0_0_15px_rgba(191,0,255,0.4)] transition-all"
                >
                  <Upload size={14} /> Upload New
                </button>
              </div>
              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-4 custom-scrollbar">
                {medicalRecords.length > 0 ? medicalRecords.map((record, i) => (
                  <div key={record.id} className="glass-neon p-6 rounded-2xl border border-white/5 flex items-center justify-between group hover:border-neon-purple/30 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-neon-purple/10 text-neon-purple rounded-xl flex items-center justify-center">
                        <FileText size={20} />
                      </div>
                      <div>
                        <h4 className="font-bold text-white">{record.title}</h4>
                        <p className="text-[10px] text-white/40 uppercase tracking-widest">
                          {record.type.replace('_', ' ')} • {record.uploadedAt?.toDate ? record.uploadedAt.toDate().toLocaleDateString() : 'Just now'}
                        </p>
                      </div>
                    </div>
                    <a 
                      href={record.fileUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-neon-purple hover:underline text-[10px] font-bold uppercase tracking-widest"
                    >
                      View
                    </a>
                  </div>
                )) : (
                  <div className="text-center py-10 text-white/20">
                    <p>No medical records found.</p>
                  </div>
                )}
              </div>
            </div>
          </Modal>

          <UploadModal 
            isOpen={isUploadModalOpen} 
            onClose={() => setIsUploadModalOpen(false)} 
            userProfile={userProfile} 
          />

          <Modal isOpen={isEmergencyModalOpen} onClose={() => setIsEmergencyModalOpen(false)}>
            <div className="p-10 text-center">
              <div className="w-20 h-20 bg-neon-pink/10 text-neon-pink rounded-full flex items-center justify-center mx-auto mb-8 border border-neon-pink/30 shadow-[0_0_20px_rgba(255,0,255,0.2)]">
                <Phone size={40} />
              </div>
              <h2 className="text-4xl font-display font-bold text-white mb-4 tracking-tighter">Emergency Link</h2>
              <p className="text-white/40 mb-10 font-medium">Immediate assistance is being synchronized. Choose your priority channel.</p>
              
              <div className="space-y-4">
                <button className="w-full bg-neon-pink text-white py-5 rounded-2xl font-bold text-lg shadow-[0_0_30px_rgba(255,0,255,0.3)] hover:shadow-[0_0_50px_rgba(255,0,255,0.5)] transition-all active:scale-95 flex items-center justify-center gap-3">
                  <Activity size={20} /> Call Emergency Services (911)
                </button>
                <button className="w-full glass-neon text-white py-5 rounded-2xl font-bold text-lg border border-white/10 hover:bg-white/5 transition-all active:scale-95 flex items-center justify-center gap-3">
                  <MessageSquare size={20} /> Chat with On-Call Doctor
                </button>
              </div>
            </div>
          </Modal>

          {/* Grid Status */}
          <section className="glass-neon p-8 rounded-3xl border border-white/5">
            <h3 className="text-lg font-display font-bold text-white mb-6 tracking-tight">Vital Status</h3>
            <div className="space-y-5">
              {[
                { label: 'Heart Rate', status: '72 BPM', color: 'text-neon-cyan' },
                { label: 'Blood Oxygen', status: '98%', color: 'text-neon-purple' },
                { label: 'Sleep Quality', status: 'Optimal', color: 'text-neon-pink' },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white/40 uppercase tracking-widest">{item.label}</span>
                  <span className={cn("text-xs font-bold uppercase tracking-widest", item.color)}>{item.status}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

const ProviderDashboard = ({ userProfile, setIsProfileEditOpen }: { userProfile: UserProfile, setIsProfileEditOpen: (open: boolean) => void }) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'bookings'),
      where('professionalId', '==', userProfile.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setBookings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking)));
      setLoading(false);
    });
    return () => unsubscribe();
  }, [userProfile]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-24">
      <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <motion.div 
          initial={{ opacity: 0, x: -20 }} 
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-6"
        >
          <div className="w-20 h-20 rounded-3xl glass-neon border border-white/10 overflow-hidden relative group">
            {userProfile.avatar ? (
              <img src={userProfile.avatar} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-white/5">
                <User className="text-white/20" size={32} />
              </div>
            )}
            <button 
              onClick={() => setIsProfileEditOpen(true)}
              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
            >
              <Settings size={20} className="text-white" />
            </button>
          </div>
          <div>
            <p className="neon-text-purple font-bold text-[10px] uppercase tracking-[0.3em] mb-3">Professional Terminal</p>
            <h1 className="text-4xl md:text-5xl font-display font-bold text-white tracking-tighter">
              Grid Access Granted, <br />
              <span className="text-white/40">{userProfile.displayName}</span>
            </h1>
            {userProfile.bio && (
              <p className="text-white/40 text-xs mt-2 max-w-md line-clamp-2 font-medium italic">"{userProfile.bio}"</p>
            )}
          </div>
        </motion.div>
        <div className="flex gap-3">
          <button className="glass-neon p-3 rounded-xl neon-text-purple hover:bg-neon-purple/10 transition-all">
            <Bell size={20} />
          </button>
          <button 
            onClick={() => setIsProfileEditOpen(true)}
            className="glass-neon p-3 rounded-xl text-white/60 hover:bg-white/5 transition-all"
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: 'Pending Visits', value: bookings.filter(b => b.status === 'pending').length, icon: <Clock size={18} />, color: 'neon-text-purple' },
              { label: 'Active Jobs', value: bookings.filter(b => b.status === 'confirmed').length, icon: <Zap size={18} />, color: 'neon-text-cyan' },
              { label: 'Total Earnings', value: '₹4,850', icon: <Activity size={18} />, color: 'neon-text-pink' },
            ].map((stat, i) => (
              <div key={i} className="glass-neon p-6 rounded-2xl border border-white/5">
                <div className={cn("mb-3", stat.color)}>{stat.icon}</div>
                <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">{stat.label}</p>
                <p className="text-2xl font-display font-bold text-white">{stat.value}</p>
              </div>
            ))}
          </section>

          <section>
            <h2 className="text-xl font-display font-bold text-white mb-6 tracking-tight">Incoming Requests</h2>
            <div className="space-y-3">
              {bookings.map((req) => (
                <div key={req.id} className="glass-neon p-5 rounded-2xl border border-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white/5 rounded-lg flex items-center justify-center text-neon-purple">
                      <User size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-sm">{req.patientName}</h4>
                      <p className="text-[10px] text-white/40">{req.type.replace('_', ' ').toUpperCase()} • {req.date}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {req.status === 'pending' ? (
                      <>
                        <button 
                          onClick={async () => {
                            try {
                              await setDoc(doc(db, 'bookings', req.id), { status: 'confirmed' }, { merge: true });
                            } catch (error) {
                              console.error('Accept error:', error);
                            }
                          }}
                          className="px-5 py-1.5 bg-neon-cyan text-black rounded-lg font-bold text-[10px] hover:shadow-[0_0_15px_rgba(0,245,255,0.4)] transition-all"
                        >
                          Accept
                        </button>
                        <button 
                          onClick={async () => {
                            try {
                              await setDoc(doc(db, 'bookings', req.id), { status: 'cancelled' }, { merge: true });
                            } catch (error) {
                              console.error('Decline error:', error);
                            }
                          }}
                          className="px-5 py-1.5 glass-neon text-white/40 rounded-lg font-bold text-[10px] hover:text-neon-pink transition-all"
                        >
                          Decline
                        </button>
                      </>
                    ) : (
                      <span className={cn(
                        "px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-widest border",
                        req.status === 'confirmed' ? "border-neon-cyan text-neon-cyan bg-neon-cyan/10" : "border-white/20 text-white/40"
                      )}>
                        {req.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {bookings.length === 0 && (
                <div className="text-center py-16 glass-neon rounded-2xl border border-dashed border-white/10">
                  <p className="text-white/40 text-xs">No incoming requests at this moment.</p>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="glass-neon p-8 rounded-3xl border border-white/5">
            <h3 className="text-lg font-display font-bold text-white mb-6 tracking-tight">Provider Stats</h3>
            <div className="space-y-5">
              <div className="p-5 bg-white/5 rounded-xl">
                <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1.5">Success Rate</p>
                <div className="flex items-end gap-2">
                  <span className="text-2xl font-display font-bold text-neon-cyan">98%</span>
                  <span className="text-[9px] text-white/20 mb-1 font-bold">OPTIMAL</span>
                </div>
              </div>
              <div className="p-5 bg-white/5 rounded-xl">
                <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1.5">Patient Rating</p>
                <div className="flex items-end gap-2">
                  <span className="text-2xl font-display font-bold text-neon-purple">4.9</span>
                  <div className="flex gap-1 mb-1">
                    {[1,2,3,4,5].map(s => <Star key={s} size={8} className="text-neon-purple fill-neon-purple" />)}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

const AdminPanel = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile)));
    });
    const unsubscribeBookings = onSnapshot(collection(db, 'bookings'), (snapshot) => {
      setBookings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking)));
      setLoading(false);
    });
    return () => {
      unsubscribeUsers();
      unsubscribeBookings();
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-6 py-24">
      <header className="mb-12">
        <p className="neon-text-pink font-bold text-[10px] uppercase tracking-[0.3em] mb-3">Admin Overlord</p>
        <h1 className="text-4xl md:text-5xl font-display font-bold text-white tracking-tighter">
          Grid Control <br />
          <span className="text-white/40">Master Console</span>
        </h1>
      </header>

      <div className="grid lg:grid-cols-4 gap-6 mb-10">
        {[
          { label: 'Total Patients', value: users.filter(u => u.role === 'patient').length, icon: <User size={18} />, color: 'neon-text-cyan' },
          { label: 'Total Providers', value: users.filter(u => u.role === 'professional').length, icon: <Briefcase size={18} />, color: 'neon-text-purple' },
          { label: 'Total Bookings', value: bookings.length, icon: <Zap size={18} />, color: 'neon-text-pink' },
          { label: 'Revenue', value: '₹42,900', icon: <Activity size={18} />, color: 'text-white' },
        ].map((stat, i) => (
          <div key={i} className="glass-neon p-6 rounded-2xl border border-white/5">
            <div className={cn("mb-3", stat.color)}>{stat.icon}</div>
            <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">{stat.label}</p>
            <p className="text-2xl font-display font-bold text-white">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <section className="glass-neon p-8 rounded-3xl border border-white/5">
          <h3 className="text-lg font-display font-bold text-white mb-6 tracking-tight">Recent Users</h3>
          <div className="space-y-3">
            {users.slice(0, 5).map(u => (
              <div key={u.uid} className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-neon-purple rounded-lg flex items-center justify-center font-bold text-[10px]">
                    {u.displayName?.[0]}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">{u.displayName}</p>
                    <p className="text-[9px] text-white/40 uppercase tracking-widest">{u.role}</p>
                  </div>
                </div>
                <button className="text-neon-cyan hover:underline text-[10px] font-bold">Manage</button>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-neon p-8 rounded-3xl border border-white/5">
          <h3 className="text-lg font-display font-bold text-white mb-6 tracking-tight">System Logs</h3>
          <div className="space-y-3 font-mono text-[9px]">
            {[
              { time: '12:45:01', msg: 'New patient registered: health_seeker', type: 'info' },
              { time: '12:42:15', msg: 'Booking #452 confirmed', type: 'success' },
              { time: '12:38:59', msg: 'Admin login detected from IP 192.168.1.1', type: 'warning' },
              { time: '12:35:22', msg: 'Health data sync completed', type: 'info' },
            ].map((log, i) => (
              <div key={i} className="flex gap-3 p-2 border-b border-white/5">
                <span className="text-white/20">{log.time}</span>
                <span className={cn(
                  log.type === 'info' ? 'text-neon-cyan' :
                  log.type === 'success' ? 'text-neon-purple' :
                  'text-neon-pink'
                )}>{log.msg}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

// --- Main App ---

const PrivateChat = ({ isOpen, onClose, professional, userProfile }: { 
  isOpen: boolean; 
  onClose: () => void; 
  professional: Professional;
  userProfile: UserProfile | null;
}) => {
  const [messages, setMessages] = useState<{ id: string, senderId: string, text: string, createdAt: any }[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen || !userProfile || !professional) return;

    const chatId = [userProfile.uid, professional.id].sort().join('_');
    const q = query(
      collection(db, 'messages'),
      where('chatId', '==', chatId),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any)));
    });

    return () => unsubscribe();
  }, [isOpen, userProfile, professional]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !userProfile || !professional) return;

    const chatId = [userProfile.uid, professional.id].sort().join('_');
    const text = input;
    setInput('');

    try {
      await addDoc(collection(db, 'messages'), {
        chatId,
        senderId: userProfile.uid,
        text,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Chat send error:', error);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="flex flex-col h-[600px]">
        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl overflow-hidden border border-white/10">
              <img src={professional.imageUrl} alt={professional.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <div>
              <h3 className="text-lg font-display font-bold text-white tracking-tight">{professional.name}</h3>
              <p className="text-[10px] text-neon-cyan font-bold uppercase tracking-widest">Secure Neural Link</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
          {messages.length > 0 ? messages.map((msg) => (
            <div key={msg.id} className={cn("flex", msg.senderId === userProfile?.uid ? "justify-end" : "justify-start")}>
              <div className={cn(
                "max-w-[75%] p-4 rounded-2xl text-sm font-medium leading-relaxed",
                msg.senderId === userProfile?.uid 
                  ? "bg-neon-purple text-white rounded-tr-none shadow-[0_0_20px_rgba(138,43,226,0.2)]" 
                  : "glass-neon border border-white/5 text-white/80 rounded-tl-none"
              )}>
                {msg.text}
              </div>
            </div>
          )) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-10">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 text-white/20">
                <MessageSquare size={32} />
              </div>
              <p className="text-white/40 text-sm font-medium">Start a secure conversation with {professional.name}.</p>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-white/10 bg-black/40">
          <div className="relative">
            <input 
              type="text" 
              placeholder="Type your message..."
              className="w-full glass-neon border border-white/10 h-14 pl-6 pr-16 rounded-2xl focus:outline-none focus:border-neon-purple/50 text-sm text-white"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            />
            <button 
              onClick={handleSend}
              disabled={!input.trim()}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-neon-purple text-white rounded-xl flex items-center justify-center hover:shadow-[0_0_20px_rgba(138,43,226,0.4)] transition-all disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<'landing' | 'dashboard'>('landing');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isLoginPageOpen, setIsLoginPageOpen] = useState(false);
  const [selectedProfessional, setSelectedProfessional] = useState<Professional | null>(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isProfileEditOpen, setIsProfileEditOpen] = useState(false);

  useEffect(() => {
    testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const profileDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (profileDoc.exists()) {
          setUserProfile(profileDoc.data() as UserProfile);
          setIsLoginPageOpen(false);
        } else {
          // If user exists in Auth but not in Firestore, they might be mid-signup
          // We'll let the AuthModal handle profile creation if needed
          setIsAuthModalOpen(true);
        }
      } else {
        setUserProfile(null);
        setActiveTab('landing');
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      const unsubscribe = onSnapshot(doc(db, 'users', user.uid), (snapshot) => {
        if (snapshot.exists()) {
          setUserProfile(snapshot.data() as UserProfile);
        }
      });
      return () => unsubscribe();
    }
  }, [user]);

  const handleEmailLogin = async (email: string, pass: string, isSignUp: boolean, name?: string, role?: UserRole) => {
    try {
      if (isSignUp) {
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          email: cred.user.email,
          displayName: name || 'User',
          role: role || 'patient',
          createdAt: serverTimestamp(),
        });
        setIsLoginPageOpen(false);
      } else {
        await signInWithEmailAndPassword(auth, email, pass);
        setIsLoginPageOpen(false);
      }
    } catch (error: any) {
      console.error('Email Auth Error:', error);
      alert(error.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setActiveTab('landing');
  };

  const filteredProfessionals = professionals.filter(p => {
    const matchesCategory = selectedCategory === 'All' || p.role === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         p.specialty.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categories = ['All', 'Doctor', 'Nurse', 'Physiotherapist'];

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neon-bg">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-12 h-12 border-4 border-white/10 border-t-neon-cyan rounded-full shadow-[0_0_20px_rgba(0,245,255,0.3)]"
        />
      </div>
    );
  }

  const renderDashboard = () => {
    if (!userProfile) return null;
    switch (userProfile.role) {
      case 'admin': return <AdminPanel />;
      case 'professional': return <ProviderDashboard userProfile={userProfile} setIsProfileEditOpen={setIsProfileEditOpen} />;
      default: return <PatientDashboard userProfile={userProfile} setIsProfileEditOpen={setIsProfileEditOpen} />;
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen pb-20">
        <Navbar 
          userProfile={userProfile} 
          onLogin={() => setIsLoginPageOpen(true)} 
          onLogout={handleLogout}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />

        <AnimatePresence mode="wait">
          {activeTab === 'landing' ? (
            <motion.div
              key="landing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {/* Hero Section */}
              <section className="relative pt-48 pb-32 px-6 overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -z-10 w-full h-full max-w-7xl">
                  <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-neon-cyan/10 rounded-full blur-[140px] -mr-64 -mt-64 animate-pulse-neon" />
                  <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-neon-purple/10 rounded-full blur-[120px] -ml-32 -mb-32" />
                </div>
                
                <div className="max-w-6xl mx-auto text-center">
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1, ease: "easeOut" }}
                  >
                    <div className="inline-flex items-center gap-2 glass-neon px-5 py-2 rounded-full text-[10px] font-bold uppercase tracking-[0.3em] mb-10 border border-neon-cyan/30 neon-glow-cyan">
                      <Zap size={14} className="text-neon-cyan" />
                      Next-Gen Service Ecosystem
                    </div>
                    <h1 className="text-6xl md:text-8xl font-display font-bold text-white leading-[0.85] mb-10 tracking-tighter text-balance">
                      Connect to the <br />
                      <span className="neon-text-cyan">Vital Care.</span>
                    </h1>
                    <p className="text-lg md:text-xl text-white/60 mb-12 max-w-3xl mx-auto leading-relaxed font-medium">
                      The ultimate platform connecting elite healthcare professionals with patients in a futuristic digital landscape. Fast, secure, and decentralized.
                    </p>
                    
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                      <button 
                        onClick={() => {
                          const el = document.getElementById('search-section');
                          el?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="w-full sm:w-auto bg-neon-cyan text-black px-10 py-5 rounded-xl text-base font-bold shadow-[0_0_30px_rgba(0,245,255,0.4)] hover:shadow-[0_0_50px_rgba(0,245,255,0.6)] transition-all active:scale-95"
                      >
                        Explore Professionals
                      </button>
                      <button className="w-full sm:w-auto glass-neon text-white border border-white/10 px-10 py-5 rounded-xl text-base font-bold hover:bg-white/5 transition-all active:scale-95">
                        Join as Provider
                      </button>
                    </div>
                  </motion.div>
                </div>
              </section>

              {/* Stats Section */}
              <section className="px-6 pb-32">
                <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
                  {[
                    { label: 'Active Patients', value: '12k+' },
                    { label: 'Elite Providers', value: '450+' },
                    { label: 'Health Sectors', value: '24' },
                    { label: 'Uptime Rating', value: '99.9%' },
                  ].map((stat, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="text-center"
                    >
                      <p className="text-4xl font-display font-bold text-white mb-2 tracking-tighter">{stat.value}</p>
                      <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em]">{stat.label}</p>
                    </motion.div>
                  ))}
                </div>
              </section>

              {/* Search & Filter Section */}
              <section id="search-section" className="px-6 py-32 relative">
                <div className="absolute inset-0 bg-white/[0.02] -z-10" />
                <div className="max-w-7xl mx-auto">
                  <div className="flex flex-col lg:flex-row justify-between items-end mb-20 gap-12">
                    <div className="max-w-2xl">
                      <p className="neon-text-cyan font-bold text-[10px] uppercase tracking-[0.3em] mb-4">Medical Directory</p>
                      <h2 className="text-5xl md:text-6xl font-display font-bold text-white mb-6 tracking-tighter">Available Professionals</h2>
                      <p className="text-white/40 text-lg font-medium">Select from our curated network of elite healthcare providers ready to initialize your care.</p>
                    </div>
                    <div className="flex glass-neon p-2 rounded-2xl border border-white/10">
                      {categories.map(cat => (
                        <button
                          key={cat}
                          onClick={() => setSelectedCategory(cat)}
                          className={cn(
                            "px-6 py-3 rounded-xl text-[11px] font-bold uppercase tracking-widest transition-all whitespace-nowrap",
                            selectedCategory === cat 
                              ? "bg-neon-cyan text-black shadow-[0_0_20px_rgba(0,245,255,0.3)]" 
                              : "text-white/40 hover:text-white"
                          )}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="relative mb-20 group">
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-neon-cyan transition-colors" size={20} />
                    <input 
                      type="text" 
                      placeholder="Search vital care for professionals..."
                      className="w-full glass-neon border border-white/10 h-20 pl-16 pr-8 rounded-3xl focus:outline-none focus:border-neon-cyan/50 transition-all text-lg font-medium text-white placeholder:text-white/20"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <motion.div 
                    layout
                    className="grid md:grid-cols-2 lg:grid-cols-4 gap-6"
                  >
                    <AnimatePresence mode="popLayout">
                      {filteredProfessionals.map(professional => (
                        <ProfessionalCard 
                          key={professional.id} 
                          professional={professional} 
                          onClick={() => {
                            setSelectedProfessional(professional);
                            setIsDetailsModalOpen(true);
                          }}
                        />
                      ))}
                    </AnimatePresence>
                  </motion.div>
                </div>
              </section>

              {/* Membership Plans Section */}
              <section className="px-6 py-24 bg-black/40 relative overflow-hidden">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 w-full h-full max-w-7xl">
                  <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-neon-purple/5 rounded-full blur-[120px] -ml-32 -mt-32" />
                </div>
                
                <div className="max-w-7xl mx-auto">
                  <div className="text-center mb-16">
                    <p className="neon-text-purple font-bold text-[10px] uppercase tracking-[0.3em] mb-4">Subscription Models</p>
                    <h2 className="text-4xl md:text-5xl font-display font-bold text-white mb-6 tracking-tighter">Choose Your Vital Link</h2>
                    <p className="text-white/40 text-base font-medium max-w-2xl mx-auto">Unlock premium healthcare features and priority access to our elite network.</p>
                  </div>

                  <div className="grid md:grid-cols-3 gap-8">
                    {membershipPlans.map((plan, i) => (
                      <motion.div
                        key={plan.id}
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className={cn(
                          "glass-neon p-8 rounded-[2rem] border relative group transition-all duration-500",
                          plan.recommended ? "border-neon-purple shadow-[0_0_40px_rgba(138,43,226,0.15)] scale-105 z-10" : "border-white/5 hover:border-white/20"
                        )}
                      >
                        {plan.recommended && (
                          <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-neon-purple text-white px-6 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-[0_0_20px_rgba(138,43,226,0.5)]">
                            Recommended
                          </div>
                        )}
                        <div className="mb-8">
                          <h3 className="text-xl font-display font-bold text-white mb-2">{plan.name}</h3>
                          <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-display font-bold text-white">₹{plan.price}</span>
                            <span className="text-white/40 text-[10px] font-bold uppercase tracking-widest">/month</span>
                          </div>
                        </div>
                        <ul className="space-y-4 mb-8">
                          {plan.features.map((feature, idx) => (
                            <li key={idx} className="flex items-center gap-3 text-xs text-white/60 font-medium">
                              <CheckCircle2 size={16} className="text-neon-cyan shrink-0" />
                              {feature}
                            </li>
                          ))}
                        </ul>
                        <button className={cn(
                          "w-full py-4 rounded-xl font-bold text-xs transition-all active:scale-95",
                          plan.recommended 
                            ? "bg-neon-purple text-white shadow-[0_0_30px_rgba(138,43,226,0.4)] hover:shadow-[0_0_50px_rgba(138,43,226,0.6)]" 
                            : "glass-neon text-white border border-white/10 hover:bg-white/5"
                        )}>
                          Initialize Plan
                        </button>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </section>
            </motion.div>
          ) : (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="pt-24"
            >
              {renderDashboard()}
            </motion.div>
          )}
        </AnimatePresence>

        <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
        
        {isLoginPageOpen && (
          <LoginPage 
            onLogin={handleEmailLogin} 
            onBack={() => setIsLoginPageOpen(false)} 
          />
        )}

        <ProfileEditModal 
          isOpen={isProfileEditOpen} 
          onClose={() => setIsProfileEditOpen(false)} 
          userProfile={userProfile} 
        />

        {selectedProfessional && (
          <ProfessionalDetailsModal
            isOpen={isDetailsModalOpen}
            onClose={() => {
              setIsDetailsModalOpen(false);
              setSelectedProfessional(null);
            }}
            professional={selectedProfessional}
            onBook={() => {
              setIsDetailsModalOpen(false);
              setIsBookingModalOpen(true);
            }}
            onChat={() => {
              setIsDetailsModalOpen(false);
              setIsChatOpen(true);
            }}
          />
        )}

        {selectedProfessional && (
          <BookingModal 
            isOpen={isBookingModalOpen} 
            onClose={() => {
              setIsBookingModalOpen(false);
              setSelectedProfessional(null);
            }}
            professional={selectedProfessional}
            userProfile={userProfile}
          />
        )}

        {selectedProfessional && (
          <PrivateChat
            isOpen={isChatOpen}
            onClose={() => {
              setIsChatOpen(false);
              setSelectedProfessional(null);
            }}
            professional={selectedProfessional}
            userProfile={userProfile}
          />
        )}

        <AIChatbot />
        <Footer />
      </div>
    </ErrorBoundary>
  );
}

const AuthModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [role, setRole] = useState<'patient' | 'professional'>('patient');

  const handleAuth = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          role: role,
          createdAt: serverTimestamp(),
        });
      }
      onClose();
    } catch (error) {
      console.error('Auth error:', error);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-8 text-center">
        <div className="w-16 h-16 bg-neon-cyan/10 text-neon-cyan rounded-full flex items-center justify-center mx-auto mb-6 border border-neon-cyan/30 shadow-[0_0_20px_rgba(0,245,255,0.2)]">
          <UserPlus size={32} />
        </div>
        <h2 className="text-3xl font-display font-bold text-white mb-3 tracking-tighter">Initialize Identity</h2>
        <p className="text-white/40 mb-8 text-sm font-medium">Select your grid role to synchronize with the platform.</p>
        
        <div className="grid grid-cols-2 gap-4 mb-8">
          <button 
            onClick={() => setRole('patient')}
            className={cn(
              "p-6 glass-neon rounded-2xl border-2 transition-all group",
              role === 'patient' ? "border-neon-cyan bg-neon-cyan/5" : "border-white/10 hover:border-white/30"
            )}
          >
            <div className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3 transition-all",
              role === 'patient' ? "bg-neon-cyan text-black" : "bg-white/5 text-white/40"
            )}>
              <User size={24} />
            </div>
            <span className={cn("font-bold uppercase tracking-widest text-[10px]", role === 'patient' ? "text-neon-cyan" : "text-white/40")}>Patient Node</span>
          </button>
          <button 
            onClick={() => setRole('professional')}
            className={cn(
              "p-6 glass-neon rounded-2xl border-2 transition-all group",
              role === 'professional' ? "border-neon-purple bg-neon-purple/5" : "border-white/10 hover:border-white/30"
            )}
          >
            <div className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3 transition-all",
              role === 'professional' ? "bg-neon-purple text-white" : "bg-white/5 text-white/40"
            )}>
              <Activity size={24} />
            </div>
            <span className={cn("font-bold uppercase tracking-widest text-[10px]", role === 'professional' ? "text-neon-purple" : "text-white/40")}>Provider Node</span>
          </button>
        </div>

        <button 
          onClick={handleAuth}
          className="w-full bg-white text-black py-4 rounded-xl font-bold text-base hover:bg-neon-cyan transition-all active:scale-95 flex items-center justify-center gap-3"
        >
          <LogIn size={18} /> Synchronize with Google
        </button>
      </div>
    </Modal>
  );
};

const UploadModal = ({ isOpen, onClose, userProfile }: { 
  isOpen: boolean; 
  onClose: () => void; 
  userProfile: UserProfile | null;
}) => {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'prescription' | 'lab_report' | 'other'>('prescription');
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleUpload = async () => {
    if (!userProfile || !file || !title) return;
    
    setIsUploading(true);
    try {
      const storageRef = ref(storage, `medical_records/${userProfile.uid}/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);

      await addDoc(collection(db, 'medical_records'), {
        patientUid: userProfile.uid,
        title,
        type,
        fileUrl: downloadURL,
        uploadedAt: serverTimestamp(),
      });

      setTitle('');
      setType('prescription');
      setFile(null);
      onClose();
    } catch (error) {
      console.error('Upload error:', error);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-8">
        <h2 className="text-3xl font-display font-bold text-white mb-2 tracking-tighter">Upload Document</h2>
        <p className="text-white/40 mb-8 text-sm font-medium">Add a new medical record to your secure grid.</p>
        
        <div className="space-y-6">
          <div>
            <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Document Title</label>
            <input 
              type="text" 
              placeholder="e.g. Blood Test Results - March 2026"
              className="w-full glass-neon border border-white/10 h-14 px-5 rounded-xl focus:outline-none focus:border-neon-purple/50 text-white text-sm font-medium"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Document Type</label>
            <div className="grid grid-cols-3 gap-3">
              {(['prescription', 'lab_report', 'other'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={cn(
                    "py-3 rounded-lg font-bold text-[9px] uppercase tracking-widest border transition-all",
                    type === t 
                      ? "bg-neon-purple/20 border-neon-purple text-neon-purple shadow-[0_0_15px_rgba(191,0,255,0.2)]" 
                      : "glass-neon border-white/5 text-white/40 hover:border-white/20"
                  )}
                >
                  {t.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">File Selection</label>
            <input 
              type="file" 
              ref={fileInputRef}
              className="hidden" 
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              accept=".pdf,.jpg,.jpeg,.png"
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full glass-neon border border-dashed border-white/10 p-6 rounded-xl flex flex-col items-center justify-center gap-2 group hover:border-neon-purple/50 transition-all"
            >
              {file ? (
                <>
                  <File className="text-neon-purple" size={24} />
                  <span className="text-white text-sm font-medium">{file.name}</span>
                  <span className="text-white/20 text-[9px] uppercase tracking-widest">Click to change file</span>
                </>
              ) : (
                <>
                  <Upload className="text-white/20 group-hover:text-neon-purple transition-colors" size={24} />
                  <span className="text-white/40 text-sm font-medium group-hover:text-white transition-colors">Select PDF or Image</span>
                </>
              )}
            </button>
          </div>

          <button 
            onClick={handleUpload}
            disabled={!title || !file || isUploading}
            className="w-full bg-neon-purple text-white py-4 rounded-xl font-bold text-base shadow-[0_0_30px_rgba(191,0,255,0.2)] hover:shadow-[0_0_50px_rgba(191,0,255,0.4)] transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-3"
          >
            {isUploading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Uploading to Grid...
              </>
            ) : (
              <>
                <Shield size={18} /> Secure Upload
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const ProfileEditModal = ({ isOpen, onClose, userProfile }: { isOpen: boolean; onClose: () => void; userProfile: UserProfile | null }) => {
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [bio, setBio] = useState(userProfile?.bio || '');
  const [isUpdating, setIsUpdating] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setBio(userProfile.bio || '');
    }
  }, [userProfile, isOpen]);

  const handleUpdate = async () => {
    if (!userProfile) return;
    setIsUpdating(true);
    try {
      let avatarUrl = userProfile.avatar || '';
      if (file) {
        const storageRef = ref(storage, `avatars/${userProfile.uid}/${file.name}`);
        await uploadBytes(storageRef, file);
        avatarUrl = await getDownloadURL(storageRef);
      }

      await updateDoc(doc(db, 'users', userProfile.uid), {
        displayName,
        bio,
        avatar: avatarUrl
      });
      onClose();
    } catch (error) {
      console.error('Update error:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-12">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-display font-bold text-white mb-2 tracking-tighter">Edit Identity</h2>
          <p className="text-white/40 text-sm font-medium uppercase tracking-widest">Update your grid profile</p>
        </div>

        <div className="space-y-8">
          <div className="flex flex-col items-center gap-4">
            <div className="w-24 h-24 rounded-3xl glass-neon border border-white/10 overflow-hidden relative group">
              {file ? (
                <img src={URL.createObjectURL(file)} className="w-full h-full object-cover" />
              ) : userProfile?.avatar ? (
                <img src={userProfile.avatar} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-white/5">
                  <User className="text-white/20" size={32} />
                </div>
              )}
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
              >
                <Camera className="text-white" size={24} />
              </button>
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Profile Picture</span>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Display Name</label>
            <input 
              type="text" 
              className="w-full glass-neon border border-white/10 h-14 px-5 rounded-xl focus:outline-none focus:border-neon-cyan/50 text-white text-sm font-medium"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Professional Bio</label>
            <textarea 
              className="w-full glass-neon border border-white/10 p-5 rounded-xl focus:outline-none focus:border-neon-cyan/50 text-white text-sm font-medium min-h-[120px] resize-none"
              placeholder="Tell us about yourself..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <button 
            onClick={handleUpdate}
            disabled={isUpdating}
            className="w-full bg-neon-cyan text-black py-4 rounded-xl font-bold text-base shadow-[0_0_30px_rgba(0,245,255,0.2)] hover:shadow-[0_0_50px_rgba(0,245,255,0.4)] transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3"
          >
            {isUpdating ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Updating Grid...
              </>
            ) : (
              <>
                <Shield size={18} /> Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const BookingModal = ({ isOpen, onClose, professional, userProfile }: { 
  isOpen: boolean; 
  onClose: () => void; 
  professional: Professional;
  userProfile: UserProfile | null;
}) => {
  const [details, setDetails] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [visitType, setVisitType] = useState<'home_visit' | 'video_consult' | 'clinic_visit'>('clinic_visit');
  const [showSummary, setShowSummary] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowSummary(false);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const handleSubmit = async () => {
    if (!userProfile) return;
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'bookings'), {
        patientUid: userProfile.uid,
        patientName: userProfile.displayName,
        professionalId: professional.id,
        professionalName: professional.name,
        type: visitType,
        details,
        date,
        time,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      onClose();
    } catch (error) {
      console.error('Booking error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-8">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 glass-neon rounded-xl flex items-center justify-center text-neon-cyan neon-glow-cyan">
            <Calendar size={24} />
          </div>
          <div>
            <h2 className="text-3xl font-display font-bold text-white tracking-tighter">
              {showSummary ? 'Review Request' : 'Initialize Care'}
            </h2>
            <p className="text-white/40 text-xs font-medium uppercase tracking-widest">
              {showSummary ? 'Verify your neural link details' : `Requesting connection to ${professional.name}`}
            </p>
          </div>
        </div>
        
        <AnimatePresence mode="wait">
          {!showSummary ? (
            <motion.div 
              key="input"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Visit Date</label>
                  <input 
                    type="date" 
                    className="w-full glass-neon border border-white/10 h-14 px-5 rounded-xl focus:outline-none focus:border-neon-cyan/50 text-white text-sm font-medium"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Visit Time</label>
                  <input 
                    type="time" 
                    className="w-full glass-neon border border-white/10 h-14 px-5 rounded-xl focus:outline-none focus:border-neon-cyan/50 text-white text-sm font-medium"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Visit Type</label>
                <div className="grid grid-cols-3 gap-3">
                  {(['home_visit', 'video_consult', 'clinic_visit'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setVisitType(t)}
                      className={cn(
                        "py-3 rounded-lg font-bold text-[9px] uppercase tracking-widest border transition-all",
                        visitType === t 
                          ? "bg-neon-cyan/20 border-neon-cyan text-neon-cyan shadow-[0_0_15px_rgba(0,245,255,0.2)]" 
                          : "glass-neon border-white/5 text-white/40 hover:border-white/20"
                      )}
                    >
                      {t.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-3">Reason for Visit</label>
                <textarea 
                  placeholder="Describe your symptoms or requirements..."
                  className="w-full glass-neon border border-white/10 p-5 rounded-xl focus:outline-none focus:border-neon-cyan/50 text-white text-sm font-medium min-h-[100px] resize-none"
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                />
              </div>

              <button 
                onClick={() => setShowSummary(true)}
                disabled={!date || !time || !details}
                className="w-full bg-neon-cyan text-black py-4 rounded-xl font-bold text-base shadow-[0_0_30px_rgba(0,245,255,0.2)] hover:shadow-[0_0_50px_rgba(0,245,255,0.4)] transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2"
              >
                Review Appointment <ArrowRight size={18} />
              </button>
            </motion.div>
          ) : (
            <motion.div 
              key="summary"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="glass-neon border border-white/10 rounded-2xl p-6 space-y-4">
                <div className="flex justify-between items-start border-b border-white/5 pb-4">
                  <div>
                    <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Professional</p>
                    <p className="text-white font-bold">{professional.name}</p>
                    <p className="text-xs text-neon-cyan">{professional.specialty}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Visit Type</p>
                    <p className="text-white font-bold uppercase text-[10px] tracking-widest">{visitType.replace('_', ' ')}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 border-b border-white/5 pb-4">
                  <div>
                    <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Date</p>
                    <p className="text-white font-bold">{new Date(date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Time</p>
                    <p className="text-white font-bold">{time}</p>
                  </div>
                </div>

                <div>
                  <p className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Reason for Visit</p>
                  <p className="text-white/80 text-sm leading-relaxed italic">"{details}"</p>
                </div>
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => setShowSummary(false)}
                  className="flex-1 glass-neon border border-white/10 text-white py-4 rounded-xl font-bold text-sm hover:bg-white/5 transition-all active:scale-95"
                >
                  Edit Details
                </button>
                <button 
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-[2] bg-neon-cyan text-black py-4 rounded-xl font-bold text-base shadow-[0_0_30px_rgba(0,245,255,0.2)] hover:shadow-[0_0_50px_rgba(0,245,255,0.4)] transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={18} /> Confirm Request
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Modal>
  );
};

const Footer = () => (
  <footer className="px-6 py-16 border-t border-white/5 bg-black/50">
    <div className="max-w-7xl mx-auto">
      <div className="grid md:grid-cols-4 gap-12 mb-12">
        <div className="col-span-2">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 bg-neon-cyan rounded-lg flex items-center justify-center shadow-[0_0_20px_rgba(0,245,255,0.4)]">
              <Activity size={20} className="text-black" />
            </div>
            <span className="text-xl font-display font-bold text-white tracking-tighter">VITAL<span className="text-neon-cyan">CARE</span></span>
          </div>
          <p className="text-white/40 text-base leading-relaxed max-w-sm">
            The next generation of healthcare platforms. Connecting elite professionals with patients in a futuristic digital landscape.
          </p>
        </div>
        <div>
          <h4 className="text-white font-bold uppercase tracking-widest text-[10px] mb-6">Platform</h4>
          <ul className="space-y-3 text-white/40 text-xs font-medium">
            <li className="hover:text-neon-cyan transition-colors cursor-pointer">Network Status</li>
            <li className="hover:text-neon-cyan transition-colors cursor-pointer">Vital Link</li>
            <li className="hover:text-neon-cyan transition-colors cursor-pointer">Grid Security</li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-bold uppercase tracking-widest text-xs mb-8">Support</h4>
          <ul className="space-y-4 text-white/40 font-medium">
            <li className="hover:text-neon-cyan transition-colors cursor-pointer">Help Center</li>
            <li className="hover:text-neon-cyan transition-colors cursor-pointer">Care Logs</li>
            <li className="hover:text-neon-cyan transition-colors cursor-pointer">API Docs</li>
          </ul>
        </div>
      </div>
      <div className="flex flex-col md:flex-row justify-between items-center pt-12 border-t border-white/5 gap-8">
        <p className="text-white/20 text-sm font-medium">© 2026 VITAL CARE. ALL RIGHTS RESERVED.</p>
        <div className="flex gap-8 text-white/20">
          <span className="hover:text-white transition-colors cursor-pointer">Privacy Protocol</span>
          <span className="hover:text-white transition-colors cursor-pointer">Terms of Sync</span>
        </div>
      </div>
    </div>
  </footer>
);

const Share2 = ({ size }: { size: number }) => <ArrowRight size={size} />; // Fallback icon
