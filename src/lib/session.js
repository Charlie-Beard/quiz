import {
  doc, collection, addDoc, setDoc, updateDoc, getDoc, getDocs,
  query, where, serverTimestamp, Timestamp, onSnapshot
} from 'firebase/firestore';
import { signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { db, auth } from './firebase.js';

const WORDS = ['AZURE','BRAVO','CEDAR','DELTA','EAGLE','FLAME','GROVE','HAZEL',
  'IVORY','JADE','KIWI','LEMON','MAPLE','NORTH','OLIVE','PEARL','QUARTZ',
  'RIVER','STORM','THORN','ULTRA','VIOLA','WHEAT','XENON','YONDER','ZINC'];

function makeCode() {
  const w = WORDS[Math.floor(Math.random() * WORDS.length)];
  const n = String(Math.floor(Math.random() * 100)).padStart(2, '0');
  return w + n;
}

// E10: store in both localStorage (persists) and sessionStorage (tab-scoped recovery)
function savePresenterState(sessionId, uid) {
  const state = JSON.stringify({ sessionId, uid, ts: Date.now() });
  localStorage.setItem('livepoll_presenter', state);
  sessionStorage.setItem('livepoll_presenter', state);
}

export function getPresenterState() {
  try {
    const raw = sessionStorage.getItem('livepoll_presenter') || localStorage.getItem('livepoll_presenter');
    if (!raw) return null;
    const s = JSON.parse(raw);
    // Expire after 24h
    if (Date.now() - s.ts > 24 * 60 * 60 * 1000) return null;
    return s;
  } catch { return null; }
}

// Re-authenticate anonymous user if Firebase session expired but we have stored state
export async function recoverPresenterAuth() {
  if (auth.currentUser) return auth.currentUser;
  const state = getPresenterState();
  if (!state) return null;
  try {
    const { user } = await signInAnonymously(auth);
    return user;
  } catch { return null; }
}

export async function createSession() {
  const { user } = await signInAnonymously(auth);
  const expiresAt = Timestamp.fromDate(new Date(Date.now() + 24 * 60 * 60 * 1000));

  let code;
  let attempts = 0;
  do {
    code = makeCode();
    const existing = await getDocs(
      query(collection(db, 'sessions'), where('code', '==', code), where('status', 'in', ['lobby', 'active']))
    );
    if (existing.empty) break;
    attempts++;
  } while (attempts < 10);

  const ref = await addDoc(collection(db, 'sessions'), {
    presenterId:  user.uid,
    code,
    status:       'lobby',
    currentSlide: -1,
    slides:       [],
    createdAt:    serverTimestamp(),
    expiresAt,
  });

  savePresenterState(ref.id, user.uid);
  return { sessionId: ref.id, code };
}

export async function getSessionByCode(code) {
  const q = query(
    collection(db, 'sessions'),
    where('code', '==', code.toUpperCase()),
    where('status', 'in', ['lobby', 'active'])
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { sessionId: d.id, ...d.data() };
}

export async function getSession(sessionId) {
  const snap = await getDoc(doc(db, 'sessions', sessionId));
  if (!snap.exists()) return null;
  return { sessionId: snap.id, ...snap.data() };
}

// E6: subscribeSession with error callback for connection recovery
export function subscribeSession(sessionId, callback, onError) {
  return onSnapshot(
    doc(db, 'sessions', sessionId),
    snap => {
      if (snap.exists()) callback({ sessionId: snap.id, ...snap.data() });
      else callback(null);
    },
    err => { if (onError) onError(err); }
  );
}

export async function updateSlides(sessionId, slides) {
  await updateDoc(doc(db, 'sessions', sessionId), { slides });
}

export async function setCurrentSlide(sessionId, index) {
  await updateDoc(doc(db, 'sessions', sessionId), { currentSlide: index });
}

// E5: store openedAt as server timestamp so all clients compute remaining time consistently
export async function setSlideOpen(sessionId, slideIndex, isOpen) {
  const session = await getSession(sessionId);
  const slides = [...(session.slides || [])];
  slides[slideIndex] = {
    ...slides[slideIndex],
    isOpen,
    openedAt: isOpen ? Date.now() : null,  // millis; server timestamp not storable in array
  };
  await updateDoc(doc(db, 'sessions', sessionId), { slides });
}

export async function startSession(sessionId) {
  await updateDoc(doc(db, 'sessions', sessionId), { status: 'active', currentSlide: 0 });
}

export async function endSession(sessionId) {
  await updateDoc(doc(db, 'sessions', sessionId), { status: 'ended' });
}

export async function joinSession(sessionId, participantId, displayName, teamName) {
  await setDoc(
    doc(db, 'sessions', sessionId, 'participants', participantId),
    {
      displayName: displayName || 'Anonymous',
      teamName: teamName || null,
      score: 0,
      teamScore: 0,
      joinedAt: serverTimestamp()
    },
    { merge: true }
  );
}

export function subscribeParticipants(sessionId, callback) {
  return onSnapshot(collection(db, 'sessions', sessionId, 'participants'), snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
}

export function isPresenter(session) {
  return auth.currentUser && session && auth.currentUser.uid === session.presenterId;
}
