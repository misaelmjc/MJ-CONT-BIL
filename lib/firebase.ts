import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCEuONZ1njj1kN971jAbKoEwojjUe2cMoUY",
  authDomain: "mj-cont.firebaseapp.com",
  projectId: "mj-cont",
  storageBucket: "mj-cont.firebasestorage.app",
  messagingSenderId: "39312281756",
  appId: "1:39312281756:web:16093b4895cf24ce0a1d59",
  measurementId: "G-YWX7ZCQ9FG"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
