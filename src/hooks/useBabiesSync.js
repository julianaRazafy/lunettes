import { useState, useEffect, useRef, useCallback } from "react";
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

const LS_KEY = "babies_v3";
const LS = {
  get: (k, d) => {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : d;
    } catch {
      return d;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};

/**
 * Remplace l'ancien `useState(()=>LS.get("babies_v3", ...))`.
 * - Non connecté : fonctionne exactement comme avant (localStorage uniquement).
 * - Connecté : migre automatiquement les données locales vers Firestore
 *   au premier login, puis synchronise en temps réel (multi-appareils).
 * - Le localStorage reste toujours mis à jour en parallèle, comme backup local.
 */
export function useBabiesSync(defaultBabies) {
  const { user } = useAuth();
  const [babies, setBabiesState] = useState(() => LS.get(LS_KEY, defaultBabies));
  const migratedForUser = useRef(null);

  useEffect(() => {
    // Pas connecté : on ne touche à rien, tout reste géré en local
    if (!user) return;

    const babiesRef = collection(db, "users", user.uid, "babies");

    async function migrateIfNeeded() {
      if (migratedForUser.current === user.uid) return;
      migratedForUser.current = user.uid;

      const snap = await getDocs(babiesRef);
      if (!snap.empty) return; // il y a déjà des données côté Firestore, ne rien écraser

      const local = LS.get(LS_KEY, null);
      if (!local || local.length === 0) return;

      const batch = writeBatch(db);
      local.forEach((baby) => {
        batch.set(doc(babiesRef, baby.id), baby);
      });
      await batch.commit();
      console.log("Lunette: migration locale → Firestore terminée (" + local.length + " bébé(s))");
    }

    migrateIfNeeded();

    const unsubscribe = onSnapshot(babiesRef, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (list.length > 0) setBabiesState(list);
    });

    return unsubscribe;
  }, [user]);

  // Backup local systématique, connecté ou non
  useEffect(() => {
    LS.set(LS_KEY, babies);
  }, [babies]);

  const setBabies = useCallback(
    (updater) => {
      setBabiesState((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;

        if (user) {
          const babiesRef = collection(db, "users", user.uid, "babies");
          next.forEach((baby) => {
            setDoc(doc(babiesRef, baby.id), baby).catch((e) =>
              console.error("Erreur écriture Firestore:", e)
            );
          });
          const nextIds = new Set(next.map((b) => b.id));
          prev.forEach((baby) => {
            if (!nextIds.has(baby.id)) {
              deleteDoc(doc(babiesRef, baby.id)).catch((e) =>
                console.error("Erreur suppression Firestore:", e)
              );
            }
          });
        }

        return next;
      });
    },
    [user]
  );

  return [babies, setBabies];
}
