// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore"; // ← add this
import { getAuth } from "firebase/auth";   

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB1MxfyfFFutolNR8unKD8y9SJA8KePYPo",
  authDomain: "jeeplinkweb.firebaseapp.com",
  projectId: "jeeplinkweb",
  storageBucket: "jeeplinkweb.firebasestorage.app",
  messagingSenderId: "517533889138",
  appId: "1:517533889138:web:b6cf6b797db46a6eb3c8eb"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app); // ← add this
export const auth = getAuth(app);     