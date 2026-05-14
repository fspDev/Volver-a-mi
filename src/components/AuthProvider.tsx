import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  User as FirebaseUser 
} from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { firebaseService } from '../services/firebaseService';
import { User } from '../types';
import { doc, getDocFromServer } from 'firebase/firestore';

interface AuthContextType {
  currentUser: User | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Validate Connection to Firestore as required by instructions
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        console.error("Firestore connection failed:", error);
        if(error instanceof Error && error.message.includes('the client is offline')) {
          setError("Estás offline o la conexión a Firestore falló.");
        }
      }
    }
    testConnection();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fUser) => {
      try {
        setFirebaseUser(fUser);
        if (fUser) {
          let userData = await firebaseService.getUser(fUser.uid);
          if (!userData) {
            const isCoachAttempt = sessionStorage.getItem('coach_attempt') === 'true';
            sessionStorage.removeItem('coach_attempt');
            userData = {
              id: fUser.uid,
              name: fUser.displayName || 'Usuaria Zen',
              email: fUser.email || '',
              role: isCoachAttempt ? 'admin' : 'user',
              areas_of_work: []
            };
            await firebaseService.createUser(userData);
          }
          setCurrentUser(userData);
        } else {
          setCurrentUser(null);
        }
      } catch (err) {
        console.error("Error in auth state change:", err);
        setError("Error al cargar tu perfil. Revisá la configuración de Firestore.");
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const login = async () => {
    try {
      setError(null);
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error("Login error:", err);
      if (err.code === 'auth/unauthorized-domain') {
        setError("Este dominio no está autorizado en Firebase. Agregalo en la consola.");
      } else {
        setError(`Error al iniciar sesión: ${err.message}`);
      }
      throw err;
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ currentUser, firebaseUser, loading, login, logout }}>
      {error && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[9999] bg-terracotta/90 text-white px-4 py-2 rounded-full text-xs font-bold shadow-lg backdrop-blur-sm">
          {error}
        </div>
      )}
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
