import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
apiKey: "AIzaSyCFQP8mmrF4_dv2X9whkJY_SW_4DKJKyxc",
authDomain: "requirement-copilot-b7236.firebaseapp.com",
projectId: "requirement-copilot-b7236",
storageBucket: "requirement-copilot-b7236.firebasestorage.app",
messagingSenderId: "162964352231",
appId: "1:162964352231:web:8482f6992bb8f8291e4642",
measurementId: "G-B75DGJ4C0J"
};

// Initialize Firebase only if it hasn't been initialized yet
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Export the Auth and Database instances so the rest of our app can use them
export const auth = getAuth(app);
export const db = getFirestore(app);