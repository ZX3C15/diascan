import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, User } from "firebase/auth";
import { getFirestore, collection, addDoc, query, where, orderBy, getDocs, deleteDoc, doc } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import type { NutritionScan, InsertNutritionScan } from "@shared/schema";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "demo-key",
  authDomain: `${import.meta.env.VITE_FIREBASE_PROJECT_ID || "hyperdiascan"}.firebaseapp.com`,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "hyperdiascan",
  storageBucket: `${import.meta.env.VITE_FIREBASE_PROJECT_ID || "hyperdiascan"}.firebasestorage.app`,
  messagingSenderId: "123456789",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:123456789:web:abcdef"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Auth functions
export const loginUser = async (email: string, password: string): Promise<User> => {
  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user;
};

export const registerUser = async (email: string, password: string, fullName: string): Promise<User> => {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  
  // Store additional user data in Firestore
  await addDoc(collection(db, 'users'), {
    uid: result.user.uid,
    email,
    fullName,
    createdAt: new Date()
  });
  
  return result.user;
};

export const logoutUser = async (): Promise<void> => {
  await signOut(auth);
};

// Firestore functions for nutrition scans
export const saveNutritionScan = async (scanData: Omit<InsertNutritionScan, 'userId'> & { userId: string }): Promise<string> => {
  const scanWithId = {
    ...scanData,
    id: 'scan-' + Date.now(),
    createdAt: new Date()
  };
  
  // Always save to localStorage first for immediate access
  const existingScans = localStorage.getItem('nutritionHistory');
  let scans: NutritionScan[] = [];
  if (existingScans) {
    try {
      scans = JSON.parse(existingScans) || [];
    } catch (e) {
      scans = [];
    }
  }
  scans.unshift(scanWithId as NutritionScan);
  localStorage.setItem('nutritionHistory', JSON.stringify(scans));
  
  // Try to save to Firebase as backup
  try {
    const docRef = await addDoc(collection(db, 'nutritionScans'), scanWithId);
    return docRef.id;
  } catch (error: any) {
    if (error.code === 'failed-precondition' || error.code === 'permission-denied') {
      console.log('Firestore not properly configured. Scan saved locally.');
      return scanWithId.id;
    }
    console.error('Firebase save error:', error);
    return scanWithId.id;
  }
};

export const getUserScans = async (userId: string): Promise<NutritionScan[]> => {
  try {
    const q = query(
      collection(db, 'nutritionScans'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as NutritionScan));
  } catch (error: any) {
    if (error.code === 'failed-precondition' || error.code === 'permission-denied') {
      console.log('Firestore not properly configured. Please set up Firestore database and security rules.');
      return [];
    }
    throw error;
  }
};

export const deleteScan = async (scanId: string): Promise<void> => {
  await deleteDoc(doc(db, 'nutritionScans', scanId));
};
