import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
  apiKey: "AIzaSyB1MxfyfFFutolNR8unKD8y9SJA8KePYPo",
  authDomain: "jeeplinkweb.firebaseapp.com",
  projectId: "jeeplinkweb",
  storageBucket: "jeeplinkweb.firebasestorage.app",
  messagingSenderId: "517533889138",
  appId: "1:517533889138:web:b6cf6b797db46a6eb3c8eb"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app, "asia-southeast1"); // ← add region here