// src/services/auth.js
import { signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider, db } from "./firebase";
import { doc, setDoc, getDoc } from "firebase/firestore";

export const loginGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;

    // Verifica se já existe no Firestore
    const userDoc = doc(db, "users", user.uid);
    const snapshot = await getDoc(userDoc);

    if (!snapshot.exists()) {
      await setDoc(userDoc, {
        uid: user.uid,
        email: user.email,
        role: "cliente", // padrão
      });
    }

    return user;
  } catch (err) {
    console.error(err);
  }
};

export const logout = () => signOut(auth);
