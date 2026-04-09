import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// TODO: Replace with user credentials
const firebaseConfig = {
  apiKey: "AIzaSyBby1A0aA3lBmydneEmEKGLhVm_bVWMXl8",
  authDomain: "data-6e2b8.firebaseapp.com",
  projectId: "data-6e2b8",
  storageBucket: "data-6e2b8.firebasestorage.app",
  messagingSenderId: "995850071515",
  appId: "1:995850071515:web:7cdf06cc7db9036b140bfe"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
