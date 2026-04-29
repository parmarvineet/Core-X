import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCtFFg5YSJXVNyHaZiqwwdy7_5Xbu7cHL0",
  authDomain: "corex-ai-29516.firebaseapp.com",
  projectId: "corex-ai-29516",
  storageBucket: "corex-ai-29516.firebasestorage.app",
  messagingSenderId: "387241746455",
  appId: "1:387241746455:web:887476a4ef851462d1bc52",
  measurementId: "G-8775K7694Q"
};

let app;
let analytics;
let auth;
let googleProvider;
let db;

try {
  app = initializeApp(firebaseConfig);
  analytics = getAnalytics(app);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  db = getFirestore(app);
} catch (error) {
  console.error("Firebase initialization failed:", error);
}

export { auth, googleProvider, db };

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Error signing in with Google:", error);
    throw error;
  }
};

export const logout = () => signOut(auth);
