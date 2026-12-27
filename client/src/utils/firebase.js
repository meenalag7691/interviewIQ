import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const apiKey = import.meta.env.VITE_FIREBASE_APIKEY;

const firebaseConfig = {
  apiKey,
  authDomain: "interviewiq-b9520.firebaseapp.com",
  projectId: "interviewiq-b9520",
  storageBucket: "interviewiq-b9520.firebasestorage.app",
  messagingSenderId: "920424210740",
  appId: "1:920424210740:web:a153ea847ca2d3d4ce0561",
};

let auth = null;
let provider = null;

// Guard initialization so the landing page still renders cleanly when
// VITE_FIREBASE_APIKEY is not yet configured in the environment.
if (apiKey) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  provider = new GoogleAuthProvider();
}

export { auth, provider };
