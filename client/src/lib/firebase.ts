import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, User, sendEmailVerification, updateProfile } from "firebase/auth";
import { getFirestore, collection, addDoc, query, where, orderBy, getDocs, deleteDoc, doc, setDoc, getDoc } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import type { NutritionScan, InsertNutritionScan } from "@shared/schema";

const firebaseConfig = {
  apiKey: "AIzaSyDroqLkHnIl2sCRZ2FAaDkD7jEvGse6bmI",
  authDomain: "hyperwebapp.firebaseapp.com",
  projectId: "hyperwebapp",
  storageBucket: "hyperwebapp.firebasestorage.app",
  messagingSenderId: "231328778492",
  appId: "1:231328778492:web:df25224222c4091e57af79",
  measurementId: "G-L6LTE3B7MG"
};


const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Auth functions
export const loginUser = async (email: string, password: string): Promise<User> => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  if (!userCredential.user.emailVerified) {
    throw new Error("Please verify your email before logging in.");
  }
  return userCredential.user;
};

export const registerUser = async (email: string, password: string, fullName: string): Promise<User> => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  if (userCredential.user) {
    await updateProfile(userCredential.user, { displayName: fullName });
    await sendEmailVerification(userCredential.user);
  }
  return userCredential.user;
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
  const q = query(collection(db, "nutritionScans"), where("userId", "==", userId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    // Convert Firestore Timestamp to JS Date if needed
    let createdAt = data.createdAt;
    if (createdAt && typeof createdAt.toDate === "function") {
      createdAt = createdAt.toDate();
    }
    return {
      ...data,
      id: doc.id,
      createdAt,
    } as NutritionScan;
  });
};

export const deleteScan = async (scanId: string): Promise<void> => {
  await deleteDoc(doc(db, 'nutritionScans', scanId));
};

// User Profile
export async function getUserProfile(userId: string) {
  const ref = doc(db, "profiles", userId);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

export async function saveUserProfile(userId: string, profile: any) {
  return await setDoc(doc(db, "profiles", userId), profile, { merge: true });
}
