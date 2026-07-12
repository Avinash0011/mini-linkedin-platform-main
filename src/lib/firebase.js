// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDaSbbFljCDEpvk7bvi3PtfWiPqNG7OfZI",
  authDomain: "mini-linkedin-platform-main.firebaseapp.com",
  projectId: "mini-linkedin-platform-main",
  storageBucket: "mini-linkedin-platform-main.firebasestorage.app",
  messagingSenderId: "132149780538",
  appId: "1:132149780538:web:868a4052a8d6f30c811503",
  measurementId: "G-1K64X997JH",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Google Auth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account",
});

export default app;
