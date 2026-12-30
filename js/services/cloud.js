import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  arrayUnion,
  arrayRemove,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const FRIEND_CODE_STORAGE_KEY = "mahjong_arena_friend_code";
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const firebaseConfig = {
  apiKey: "AIzaSyDKCo1hYYnxBqnM-VKZzzJUr8gkuZPqf7c",
  authDomain: "mahjong-arena-b5d5d.firebaseapp.com",
  projectId: "mahjong-arena-b5d5d",
  storageBucket: "mahjong-arena-b5d5d.firebasestorage.app",
  messagingSenderId: "22492463246",
  appId: "1:22492463246:web:fb283b021d0771b07949df"
};

let db = null;
try {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
} catch {
  db = null;
}

export function normalizeFriendCode(raw) {
  const cleaned = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (cleaned.startsWith("MA") && cleaned.length === 6) {
    return `MA-${cleaned.slice(2)}`;
  }
  return String(raw || "").trim().toUpperCase();
}

export function getOrCreateFriendCode() {
  try {
    const saved = (localStorage.getItem(FRIEND_CODE_STORAGE_KEY) || "").trim();
    if (/^MA-[A-Z0-9]{4}$/.test(saved)) return saved;
  } catch {}

  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    suffix += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  const code = `MA-${suffix}`;
  try {
    localStorage.setItem(FRIEND_CODE_STORAGE_KEY, code);
  } catch {}
  return code;
}

export async function syncPlayerProfileToCloud({ code, name, avatarId, nationality, level, totalScore }) {
  if (!db || !code || !name) return;
  try {
    const ref = doc(db, "players", code);
    const payload = {
      code,
      name,
      nameLower: String(name).trim().toLowerCase(),
      avatarId: avatarId || "dragon",
      nationality: nationality || "WORLD",
      level: Math.max(1, Number(level) || 1),
      updatedAt: serverTimestamp()
    };
    if (totalScore !== undefined && totalScore !== null) {
      payload.totalScore = Math.max(0, Math.floor(Number(totalScore) || 0));
    }
    await setDoc(ref, payload, { merge: true });
  } catch {}
}

export async function searchPlayersByName(myCode, rawQuery) {
  if (!db) return [];
  const text = String(rawQuery || "").trim();
  if (!text) return [];

  const maybeCode = normalizeFriendCode(text);
  if (/^MA-[A-Z0-9]{4}$/.test(maybeCode)) {
    if (maybeCode === myCode) return [];
    try {
      const snap = await getDoc(doc(db, "players", maybeCode));
      return snap.exists() ? [{ code: maybeCode, ...snap.data() }] : [];
    } catch {
      return [];
    }
  }

  const qLower = text.toLowerCase();
  try {
    const q = query(
      collection(db, "players"),
      where("nameLower", ">=", qLower),
      where("nameLower", "<=", `${qLower}\uf8ff`),
      limit(12)
    );
    const snap = await getDocs(q);
    const results = [];
    snap.forEach((docSnap) => {
      if (docSnap.id !== myCode) {
        results.push({ code: docSnap.id, ...docSnap.data() });
      }
    });
    return results;
  } catch {
    return [];
  }
}

export async function sendFriendRequest(myCode, rawTargetCode) {
  if (!db) return { ok: false, message: "Connessione al server non disponibile." };
  const targetCode = normalizeFriendCode(rawTargetCode);
  if (!/^MA-[A-Z0-9]{4}$/.test(targetCode)) {
    return { ok: false, message: "Giocatore non valido." };
  }
  if (targetCode === myCode) {
    return { ok: false, message: "Non puoi aggiungere te stesso." };
  }

  try {
    const myRef = doc(db, "players", myCode);
    const targetRef = doc(db, "players", targetCode);
    const [mySnap, targetSnap] = await Promise.all([getDoc(myRef), getDoc(targetRef)]);

    if (!targetSnap.exists()) {
      return { ok: false, message: "Giocatore non trovato." };
    }

    const myData = mySnap.exists() ? mySnap.data() : {};
    const myFriends = Array.isArray(myData.friends) ? myData.friends : [];
    const myIncoming = Array.isArray(myData.incomingRequests) ? myData.incomingRequests : [];
    const targetData = targetSnap.data();
    const targetIncoming = Array.isArray(targetData.incomingRequests) ? targetData.incomingRequests : [];

    if (myFriends.includes(targetCode)) {
      return { ok: false, message: "Siete già amici!" };
    }

    if (myIncoming.includes(targetCode)) {
      await acceptFriendRequest(myCode, targetCode);
      return { ok: true, message: `${targetData.name || targetCode} è ora tuo amico!` };
    }

    if (targetIncoming.includes(myCode)) {
      return { ok: false, message: "Richiesta già inviata, in attesa di conferma." };
    }

    await Promise.all([
      updateDoc(targetRef, { incomingRequests: arrayUnion(myCode) }),
      setDoc(myRef, { sentRequests: arrayUnion(targetCode) }, { merge: true })
    ]);

    return { ok: true, message: `Richiesta inviata a ${targetData.name || targetCode}!` };
  } catch {
    return { ok: false, message: "Errore durante l'invio. Riprova." };
  }
}

export async function acceptFriendRequest(myCode, requesterCode) {
  if (!db || !myCode || !requesterCode) return false;
  try {
    const myRef = doc(db, "players", myCode);
    const reqRef = doc(db, "players", requesterCode);
    await Promise.all([
      updateDoc(myRef, {
        friends: arrayUnion(requesterCode),
        incomingRequests: arrayRemove(requesterCode),
        sentRequests: arrayRemove(requesterCode)
      }),
      updateDoc(reqRef, {
        friends: arrayUnion(myCode),
        incomingRequests: arrayRemove(myCode),
        sentRequests: arrayRemove(myCode)
      })
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function declineFriendRequest(myCode, requesterCode) {
  if (!db || !myCode || !requesterCode) return false;
  try {
    const myRef = doc(db, "players", myCode);
    const reqRef = doc(db, "players", requesterCode);
    await Promise.all([
      updateDoc(myRef, { incomingRequests: arrayRemove(requesterCode) }),
      updateDoc(reqRef, { sentRequests: arrayRemove(myCode) })
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function removeFriend(myCode, friendCode) {
  if (!db || !myCode || !friendCode) return false;
  try {
    const myRef = doc(db, "players", myCode);
    const friendRef = doc(db, "players", friendCode);
    await Promise.all([
      updateDoc(myRef, { friends: arrayRemove(friendCode) }),
      updateDoc(friendRef, { friends: arrayRemove(myCode) })
    ]);
    return true;
  } catch {
    return false;
  }
}

async function fetchPlayersByCodes(codes) {
  if (!db || !Array.isArray(codes) || codes.length === 0) return [];
  const results = await Promise.all(
    codes.map(async (code) => {
      try {
        const snap = await getDoc(doc(db, "players", code));
        if (!snap.exists()) return null;
        return { code, ...snap.data() };
      } catch {
        return null;
      }
    })
  );
  return results.filter(Boolean);
}

function sortByRank(a, b) {
  const levelDiff = (Number(b.level) || 1) - (Number(a.level) || 1);
  if (levelDiff !== 0) return levelDiff;
  return (Number(b.totalScore) || 0) - (Number(a.totalScore) || 0);
}

export async function fetchGlobalLeaderboard(maxResults = 15) {
  if (!db) return [];
  const players = [];

  try {
    const q = query(
      collection(db, "players"),
      orderBy("level", "desc"),
      limit(Math.max(maxResults, 30))
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const data = docSnap.data() || {};
      if (!data.name) return;
      players.push({
        code: docSnap.id,
        name: data.name,
        avatarId: data.avatarId || "dragon",
        nationality: data.nationality || "WORLD",
        level: Math.max(1, Number(data.level) || 1),
        totalScore: Math.max(0, Math.floor(Number(data.totalScore) || 0))
      });
    });
  } catch {}

  if (players.length === 0) {
    try {
      const fallbackSnap = await getDocs(query(collection(db, "players"), limit(40)));
      fallbackSnap.forEach((docSnap) => {
        const data = docSnap.data() || {};
        if (!data.name) return;
        players.push({
          code: docSnap.id,
          name: data.name,
          avatarId: data.avatarId || "dragon",
          nationality: data.nationality || "WORLD",
          level: Math.max(1, Number(data.level) || 1),
          totalScore: Math.max(0, Math.floor(Number(data.totalScore) || 0))
        });
      });
    } catch {
      return [];
    }
  }

  players.sort(sortByRank);
  return players.slice(0, maxResults);
}

export async function fetchSocialSnapshot(myCode) {
  if (!db || !myCode) {
    return { friends: [], incomingRequests: [], sentRequests: [] };
  }
  try {
    const snap = await getDoc(doc(db, "players", myCode));
    if (!snap.exists()) {
      return { friends: [], incomingRequests: [], sentRequests: [] };
    }
    const data = snap.data();
    const friendCodes = Array.isArray(data.friends) ? data.friends : [];
    const incomingCodes = Array.isArray(data.incomingRequests) ? data.incomingRequests : [];
    const sentRequests = Array.isArray(data.sentRequests) ? data.sentRequests : [];

    const [friends, incomingRequests] = await Promise.all([
      fetchPlayersByCodes(friendCodes),
      fetchPlayersByCodes(incomingCodes)
    ]);

    friends.sort(sortByRank);
    return { friends, incomingRequests, sentRequests };
  } catch {
    return { friends: [], incomingRequests: [], sentRequests: [] };
  }
}

export function subscribeToSocial(myCode, onUpdate) {
  if (!db || !myCode || typeof onUpdate !== "function") return () => {};
  const myRef = doc(db, "players", myCode);

  return onSnapshot(
    myRef,
    async (snap) => {
      if (!snap.exists()) {
        onUpdate({ friends: [], incomingRequests: [], sentRequests: [] });
        return;
      }
      const data = snap.data();
      const friendCodes = Array.isArray(data.friends) ? data.friends : [];
      const incomingCodes = Array.isArray(data.incomingRequests) ? data.incomingRequests : [];
      const sentRequests = Array.isArray(data.sentRequests) ? data.sentRequests : [];

      const [friends, incomingRequests] = await Promise.all([
        fetchPlayersByCodes(friendCodes),
        fetchPlayersByCodes(incomingCodes)
      ]);

      friends.sort(sortByRank);
      onUpdate({ friends, incomingRequests, sentRequests });
    },
    () => {}
  );
}