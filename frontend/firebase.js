import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth"
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "ai-codeeditor-ide-cb3fc.firebaseapp.com",
  projectId: "ai-codeeditor-ide-cb3fc",
  storageBucket: "ai-codeeditor-ide-cb3fc.firebasestorage.app",
  messagingSenderId: "509265684578",
  appId: "1:509265684578:web:d27325f1965d279768093b",
  measurementId: "G-VT6FJ04XRJ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth=getAuth(app)
export const googleProvider=new GoogleAuthProvider()