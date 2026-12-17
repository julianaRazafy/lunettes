import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from "firebase/auth";
import { auth } from "../firebase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    // Garde-fou : si Firebase ne répond jamais (config invalide, réseau bloqué...),
    // on ne reste pas bloqué indéfiniment sur un écran vide.
    const safetyTimeout = setTimeout(() => {
      setLoading((prev) => {
        if (prev) {
          console.error("Lunette: Firebase Auth n'a pas répondu après 6s, passage en mode dégradé.");
          setAuthError("timeout");
        }
        return false;
      });
    }, 6000);

    const unsubscribe = onAuthStateChanged(
      auth,
      (u) => {
        clearTimeout(safetyTimeout);
        setUser(u);
        setAuthError(null);
        setLoading(false);
      },
      (err) => {
        clearTimeout(safetyTimeout);
        console.error("Lunette: erreur onAuthStateChanged:", err);
        setAuthError(err.code || "unknown");
        setLoading(false);
      }
    );

    return () => {
      clearTimeout(safetyTimeout);
      unsubscribe();
    };
  }, []);

  const signup = useCallback(async (email, password) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    return cred.user;
  }, []);

  const login = useCallback(async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  }, []);

  const logout = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, authError, signup, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
