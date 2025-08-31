import { db } from "../firebase";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";

const cardapioCollection = collection(db, "cardapio");

// Criar item
export const addCardapio = async (item) => {
  return await addDoc(cardapioCollection, item);
};

// Listar todos
export const getCardapio = async () => {
  const snapshot = await getDocs(cardapioCollection);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

// Atualizar
export const updateCardapio = async (id, item) => {
  const ref = doc(db, "cardapio", id);
  return await updateDoc(ref, item);
};

// Deletar
export const deleteCardapio = async (id) => {
  const ref = doc(db, "cardapio", id);
  return await deleteDoc(ref);
};
