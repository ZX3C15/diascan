import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, User } from "firebase/auth";
import { getFirestore, collection, addDoc, query, where, orderBy, getDocs, deleteDoc, doc, setDoc, getDoc } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import type { NutritionScan, InsertNutritionScan } from "@shared/schema";

export interface UserHealthProfile {
  healthConditions: string[];
  dailyGoals: {
    maxSodium: number;
    maxSugar: number;
    maxCalories: number;
    maxCarbs: number;
  };
  age: number;
  activityLevel: string;
  dietaryRestrictions: string[];
  fullName: string;
  email: string;
}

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
  
  try {
    const docRef = await addDoc(collection(db, 'nutritionScans'), scanWithId);
    return docRef.id;
  } catch (error: any) {
    if (error.code === 'failed-precondition' || error.code === 'permission-denied') {
      console.log('Firestore not properly configured. Please set up Firestore database and security rules.');
      throw new Error('Database not configured');
    }
    console.error('Firebase save error:', error);
    throw error;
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
      throw new Error('FIREBASE_NOT_CONFIGURED');
    }
    throw error;
  }
};

export const deleteScan = async (scanId: string): Promise<void> => {
  await deleteDoc(doc(db, 'nutritionScans', scanId));
};

// User profile functions
export const saveUserProfile = async (userId: string, profile: UserHealthProfile): Promise<void> => {
  try {
    await setDoc(doc(db, 'userProfiles', userId), {
      ...profile,
      updatedAt: new Date()
    });
  } catch (error: any) {
    if (error.code === 'failed-precondition' || error.code === 'permission-denied') {
      console.log('Firestore not properly configured. Please set up Firestore database and security rules.');
      throw new Error('Database not configured');
    }
    throw error;
  }
};

export const getUserProfile = async (userId: string): Promise<UserHealthProfile | null> => {
  try {
    const docSnap = await getDoc(doc(db, 'userProfiles', userId));
    if (docSnap.exists()) {
      return docSnap.data() as UserHealthProfile;
    }
    return null;
  } catch (error: any) {
    if (error.code === 'failed-precondition' || error.code === 'permission-denied') {
      console.log('Firestore not properly configured. Please set up Firestore database and security rules.');
      return null;
    }
    throw error;
  }
};

// Get latest scan for a user
export const getLatestScan = async (userId: string): Promise<NutritionScan | null> => {
  try {
    const q = query(
      collection(db, 'nutritionScans'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      return null;
    }
    
    const doc = querySnapshot.docs[0];
    return {
      id: doc.id,
      ...doc.data()
    } as NutritionScan;
  } catch (error: any) {
    if (error.code === 'failed-precondition' || error.code === 'permission-denied') {
      console.log('Firestore not properly configured. Please set up Firestore database and security rules.');
      return null;
    }
    throw error;
  }
};

// Save latest scan temporarily (for immediate access)
export const saveLatestScan = async (userId: string, scanData: any): Promise<void> => {
  try {
    await setDoc(doc(db, 'latestScans', userId), {
      ...scanData,
      createdAt: new Date()
    });
  } catch (error: any) {
    if (error.code === 'failed-precondition' || error.code === 'permission-denied') {
      console.log('Firestore not properly configured. Please set up Firestore database and security rules.');
      throw new Error('Database not configured');
    }
    throw error;
  }
};

export const getLatestScanDirect = async (userId: string): Promise<any | null> => {
  try {
    const docSnap = await getDoc(doc(db, 'latestScans', userId));
    if (docSnap.exists()) {
      return docSnap.data();
    }
    return null;
  } catch (error: any) {
    if (error.code === 'failed-precondition' || error.code === 'permission-denied') {
      console.log('Firestore not properly configured. Please set up Firestore database and security rules.');
      return null;
    }
    throw error;
  }
};
