import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  onSnapshot,
  Timestamp,
  orderBy,
  addDoc,
  limit,
  getDocFromServer
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { User, Objective, Event, DailyMessage, GlobalObjective } from '../types';

export const firebaseService = {
  // --- User Profile ---
  getUser: async (userId: string) => {
    try {
      const docRef = doc(db, 'users', userId);
      const docSnap = await getDoc(docRef);
      return docSnap.exists() ? docSnap.data() as User : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${userId}`);
      return null;
    }
  },

  createUser: async (user: User) => {
    try {
      await setDoc(doc(db, 'users', user.id), user);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.id}`);
    }
  },

  updateUser: async (userId: string, data: Partial<User>) => {
    try {
      await updateDoc(doc(db, 'users', userId), data);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
    }
  },

  getAllUsers: async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'users'));
      return querySnapshot.docs.map(doc => doc.data() as User);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
      return [];
    }
  },

  // --- Objectives ---
  getUserObjectives: async (userId: string) => {
    try {
      const q = query(collection(db, 'objectives'), where('user_id', '==', userId), orderBy('date', 'desc'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Objective));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'objectives');
      return [];
    }
  },

  addObjective: async (objective: Omit<Objective, 'id'>) => {
    try {
      const docRef = await addDoc(collection(db, 'objectives'), objective);
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'objectives');
      return null;
    }
  },

  updateObjective: async (id: string, data: Partial<Objective>) => {
    try {
      await updateDoc(doc(db, 'objectives', id), data);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `objectives/${id}`);
    }
  },

  // --- Events ---
  getEvents: async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'events'));
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Event));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'events');
      return [];
    }
  },

  createEvent: async (event: Omit<Event, 'id'>) => {
    try {
      const docRef = await addDoc(collection(db, 'events'), event);
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'events');
      return null;
    }
  },

  // --- Daily Message ---
  getLatestMessage: async () => {
    try {
      const q = query(
        collection(db, 'daily_messages'), 
        where('date', '<=', new Date().toISOString().split('T')[0]),
        orderBy('date', 'desc'), 
        limit(1)
      );
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.length > 0 ? { id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() } as DailyMessage : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'daily_messages');
      return null;
    }
  },

  createDailyMessage: async (message: Omit<DailyMessage, 'id'>) => {
    try {
      await addDoc(collection(db, 'daily_messages'), message);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'daily_messages');
    }
  },

  getAllMessages: async (): Promise<DailyMessage[]> => {
    try {
      const q = query(collection(db, 'daily_messages'), orderBy('date', 'desc'), limit(10));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DailyMessage));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'daily_messages');
      return [];
    }
  },

  // --- Global Objectives ---
  getGlobalObjectives: async (): Promise<GlobalObjective[]> => {
    try {
      const q = query(collection(db, 'global_objectives'), orderBy('date', 'desc'), limit(20));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GlobalObjective));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'global_objectives');
      return [];
    }
  },

  createGlobalObjective: async (obj: Omit<GlobalObjective, 'id'>): Promise<string | null> => {
    try {
      const docRef = await addDoc(collection(db, 'global_objectives'), obj);
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'global_objectives');
      return null;
    }
  },

  // --- User Objective Stats (for admin panels) ---
  getUserObjectiveStats: async (userId: string): Promise<{ total: number; completed: number }> => {
    try {
      const q = query(collection(db, 'objectives'), where('user_id', '==', userId));
      const snapshot = await getDocs(q);
      const objs = snapshot.docs.map(doc => doc.data());
      return {
        total: objs.length,
        completed: objs.filter(o => o.is_completed).length,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'objectives');
      return { total: 0, completed: 0 };
    }
  },
};
