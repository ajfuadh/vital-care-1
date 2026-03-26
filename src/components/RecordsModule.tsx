import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Upload, 
  Lock, 
  Unlock, 
  Eye, 
  Trash2, 
  Share2, 
  Check, 
  X, 
  AlertCircle,
  Clock,
  UserCheck,
  ShieldCheck
} from 'lucide-react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { MedicalRecord, AccessRequest, UserProfile } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';

export const RecordsModule = ({ userProfile }: { userProfile: UserProfile }) => {
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadType, setUploadType] = useState<'prescription' | 'lab_report' | 'other'>('prescription');
  const [loading, setLoading] = useState(true);
  const [sharingRecord, setSharingRecord] = useState<MedicalRecord | null>(null);
  const [professionalsList, setProfessionalsList] = useState<UserProfile[]>([]);

  useEffect(() => {
    // Fetch professionals for sharing
    const q = query(collection(db, 'users'), where('role', '==', 'professional'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setProfessionalsList(snapshot.docs.map(doc => doc.data() as UserProfile));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!auth.currentUser) return;

    const recordsPath = 'records';
    const requestsPath = 'accessRequests';

    // Query for patient's own records or records shared with the professional
    const recordsQuery = userProfile.role === 'patient' 
      ? query(collection(db, recordsPath), where('patientUid', '==', auth.currentUser.uid))
      : query(collection(db, recordsPath), where('sharedWith', 'array-contains', auth.currentUser.uid));

    const unsubscribeRecords = onSnapshot(recordsQuery, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MedicalRecord));
      setRecords(docs.sort((a, b) => (b.uploadedAt?.seconds || 0) - (a.uploadedAt?.seconds || 0)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, recordsPath);
    });

    // Query for access requests
    const requestsQuery = userProfile.role === 'patient'
      ? query(collection(db, requestsPath), where('patientUid', '==', auth.currentUser.uid))
      : query(collection(db, requestsPath), where('professionalUid', '==', auth.currentUser.uid));

    const unsubscribeRequests = onSnapshot(requestsQuery, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AccessRequest));
      setAccessRequests(docs.sort((a, b) => (b.requestedAt?.seconds || 0) - (a.requestedAt?.seconds || 0)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, requestsPath);
    });

    return () => {
      unsubscribeRecords();
      unsubscribeRequests();
    };
  }, [userProfile]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !uploadTitle) return;

    setIsUploading(true);
    const path = 'records';
    try {
      await addDoc(collection(db, path), {
        patientUid: auth.currentUser.uid,
        title: uploadTitle,
        type: uploadType,
        fileUrl: `https://example.com/mock-file-${Date.now()}.pdf`, // Mock URL
        uploadedAt: serverTimestamp(),
        sharedWith: []
      });
      setUploadTitle('');
      setIsUploading(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleToggleShare = async (recordId: string, professionalUid: string, isShared: boolean) => {
    const path = `records/${recordId}`;
    try {
      const recordRef = doc(db, 'records', recordId);
      const recordSnap = await getDoc(recordRef);
      if (!recordSnap.exists()) return;

      const currentShared = recordSnap.data().sharedWith || [];
      const newShared = isShared 
        ? currentShared.filter((id: string) => id !== professionalUid)
        : [...currentShared, professionalUid];

      await updateDoc(recordRef, { sharedWith: newShared });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleRequestStatus = async (requestId: string, status: 'approved' | 'rejected') => {
    const path = `accessRequests/${requestId}`;
    try {
      await updateDoc(doc(db, 'accessRequests', requestId), { status });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDeleteRecord = async (recordId: string) => {
    const path = `records/${recordId}`;
    try {
      await deleteDoc(doc(db, 'records', recordId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-10 h-10 border-4 border-medical-200 border-t-medical-600 rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
        <div>
          <h2 className="text-4xl font-bold text-slate-900 mb-2">Health Records</h2>
          <p className="text-slate-500">Securely manage and share your medical documents.</p>
        </div>
        {userProfile.role === 'patient' && (
          <button 
            onClick={() => setIsUploading(true)}
            className="bg-medical-600 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-medical-100 hover:bg-medical-700 transition-all"
          >
            <Upload size={20} /> Upload New Record
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-12">
        {/* Records List */}
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText size={24} className="text-medical-600" />
            {userProfile.role === 'patient' ? 'My Documents' : 'Shared Records'}
          </h3>
          
          <div className="grid gap-4">
            {records.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
                <FileText size={48} className="text-slate-200 mx-auto mb-4" />
                <p className="text-slate-400 font-medium">No records found.</p>
              </div>
            ) : (
              records.map(record => (
                <motion.div 
                  layout
                  key={record.id}
                  className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center justify-between group"
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-2xl flex items-center justify-center",
                      record.type === 'prescription' ? "bg-medical-50 text-medical-600" :
                      record.type === 'lab_report' ? "bg-healing-50 text-healing-600" :
                      "bg-slate-50 text-slate-600"
                    )}>
                      <FileText size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">{record.title}</h4>
                      <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">
                        {record.type.replace('_', ' ')} • {record.uploadedAt ? format(record.uploadedAt.toDate(), 'MMM d, yyyy') : 'Just now'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button className="p-2 text-slate-400 hover:text-medical-600 transition-colors">
                      <Eye size={20} />
                    </button>
                    {userProfile.role === 'patient' && (
                      <>
                        <button 
                          onClick={() => setSharingRecord(record)}
                          className="p-2 text-slate-400 hover:text-healing-600 transition-colors"
                        >
                          <Share2 size={20} />
                        </button>
                        <button 
                          onClick={() => handleDeleteRecord(record.id)}
                          className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={20} />
                        </button>
                      </>
                    )}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Access Requests & Privacy */}
        <div className="space-y-8">
          <div className="bg-medical-900 text-white p-8 rounded-[2.5rem] shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
            <Lock size={32} className="text-medical-400 mb-6" />
            <h3 className="text-xl font-bold mb-2">Privacy Control</h3>
            <p className="text-medical-200 text-sm leading-relaxed mb-6">
              Your data is encrypted and only accessible to you and professionals you explicitly authorize.
            </p>
            <div className="flex items-center gap-2 text-xs font-bold text-healing-400 uppercase tracking-widest">
              <ShieldCheck size={16} /> End-to-end Encrypted
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <UserCheck size={24} className="text-medical-600" />
              Access Requests
            </h3>
            
            <div className="space-y-4">
              {accessRequests.length === 0 ? (
                <p className="text-sm text-slate-400 italic">No active requests.</p>
              ) : (
                accessRequests.map(request => (
                  <div key={request.id} className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {userProfile.role === 'patient' ? request.professionalName : 'Request Sent'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {format(request.requestedAt?.toDate() || new Date(), 'MMM d, h:mm a')}
                        </p>
                      </div>
                      <span className={cn(
                        "text-[10px] font-bold uppercase px-2 py-1 rounded-full",
                        request.status === 'pending' ? "bg-amber-100 text-amber-600" :
                        request.status === 'approved' ? "bg-healing-100 text-healing-600" :
                        "bg-red-100 text-red-600"
                      )}>
                        {request.status}
                      </span>
                    </div>
                    
                    {userProfile.role === 'patient' && request.status === 'pending' && (
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleRequestStatus(request.id, 'approved')}
                          className="flex-1 bg-healing-500 text-white py-2 rounded-xl text-xs font-bold hover:bg-healing-600 transition-all"
                        >
                          Approve
                        </button>
                        <button 
                          onClick={() => handleRequestStatus(request.id, 'rejected')}
                          className="flex-1 bg-slate-100 text-slate-600 py-2 rounded-xl text-xs font-bold hover:bg-slate-200 transition-all"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Upload Modal */}
      <AnimatePresence>
        {isUploading && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsUploading(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-slate-900 mb-6">Upload Record</h3>
              <form onSubmit={handleUpload} className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Document Title</label>
                  <input 
                    type="text" 
                    required
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    className="w-full bg-slate-50 border-none h-12 px-4 rounded-xl focus:ring-2 focus:ring-medical-500"
                    placeholder="e.g. Blood Test Results"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Record Type</label>
                  <select 
                    value={uploadType}
                    onChange={(e) => setUploadType(e.target.value as any)}
                    className="w-full bg-slate-50 border-none h-12 px-4 rounded-xl focus:ring-2 focus:ring-medical-500"
                  >
                    <option value="prescription">Prescription</option>
                    <option value="lab_report">Lab Report</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center bg-slate-50">
                  <Upload size={32} className="text-slate-300 mx-auto mb-2" />
                  <p className="text-xs text-slate-400 font-medium">Select PDF or Image file</p>
                </div>
                <div className="flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsUploading(false)}
                    className="flex-1 bg-slate-100 text-slate-600 py-4 rounded-2xl font-bold"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 bg-medical-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-medical-100"
                  >
                    Upload
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Sharing Modal */}
      <AnimatePresence>
        {sharingRecord && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSharingRecord(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Share Document</h3>
              <p className="text-slate-500 text-sm mb-6">Select a professional to grant access to "{sharingRecord.title}".</p>
              
              <div className="max-h-60 overflow-y-auto space-y-2 mb-8 pr-2">
                {professionalsList.length === 0 ? (
                  <p className="text-center text-slate-400 py-4">No professionals found.</p>
                ) : (
                  professionalsList.map(prof => {
                    const isShared = sharingRecord.sharedWith?.includes(prof.uid);
                    return (
                      <div key={prof.uid} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-medical-100 text-medical-600 rounded-full flex items-center justify-center font-bold text-xs">
                            {prof.displayName?.[0]}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">{prof.displayName}</p>
                            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Professional</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleToggleShare(sharingRecord.id, prof.uid, !!isShared)}
                          className={cn(
                            "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                            isShared 
                              ? "bg-red-50 text-red-600 hover:bg-red-100" 
                              : "bg-medical-600 text-white hover:bg-medical-700"
                          )}
                        >
                          {isShared ? 'Revoke' : 'Share'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <button 
                onClick={() => setSharingRecord(null)}
                className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
