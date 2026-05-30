import {
  doc, collection, setDoc, updateDoc, onSnapshot, query, where,
  serverTimestamp, increment, getDoc, addDoc
} from 'firebase/firestore';
import { db } from './firebase.js';

// E6: generic retry wrapper for Firestore writes
async function withRetry(fn, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); }
    catch (e) {
      if (i === retries - 1) throw e;
      await new Promise(r => setTimeout(r, 500 * (i + 1)));
    }
  }
}

export function subscribeResponses(sessionId, slideIndex, callback) {
  const q = query(
    collection(db, 'sessions', sessionId, 'responses'),
    where('slideIndex', '==', slideIndex)
  );
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
}

// E2: returns the optimistic response immediately; Firestore write happens in background
export async function submitResponse(sessionId, slideIndex, participantId, value, timeMs = null) {
  const id = `${slideIndex}_${participantId}`;
  await withRetry(() =>
    setDoc(doc(db, 'sessions', sessionId, 'responses', id), {
      slideIndex,
      participantId,
      value,
      timeMs,
      submittedAt: serverTimestamp(),
    })
  );
  return { slideIndex, participantId, value, timeMs };
}

export async function getMyResponse(sessionId, slideIndex, participantId) {
  const id = `${slideIndex}_${participantId}`;
  const snap = await getDoc(doc(db, 'sessions', sessionId, 'responses', id));
  return snap.exists() ? snap.data() : null;
}

// Q&A
export function subscribeQAQuestions(sessionId, slideIndex, callback) {
  const q = query(
    collection(db, 'sessions', sessionId, 'qaQuestions'),
    where('slideIndex', '==', slideIndex)
  );
  return onSnapshot(q, snap => {
    const questions = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    questions.sort((a, b) => b.upvotes - a.upvotes);
    callback(questions);
  });
}

// E7: rate-limit Q&A — track last submission time in localStorage
const QA_COOLDOWN_MS = 10_000;
const qaLastSubmit = new Map();

export async function submitQuestion(sessionId, slideIndex, participantId, text) {
  const key = `${sessionId}_${slideIndex}_${participantId}`;
  const last = qaLastSubmit.get(key) || 0;
  const now = Date.now();
  if (now - last < QA_COOLDOWN_MS) {
    const remaining = Math.ceil((QA_COOLDOWN_MS - (now - last)) / 1000);
    throw new Error(`Wait ${remaining}s before submitting another question`);
  }
  await withRetry(() =>
    addDoc(collection(db, 'sessions', sessionId, 'qaQuestions'), {
      slideIndex,
      text,
      authorId: participantId,
      upvotes: 0,
      upvoters: {},
      createdAt: serverTimestamp(),
    })
  );
  qaLastSubmit.set(key, now);
}

export async function upvoteQuestion(sessionId, questionId, participantId) {
  const ref = doc(db, 'sessions', sessionId, 'qaQuestions', questionId);
  await withRetry(() =>
    updateDoc(ref, {
      upvotes: increment(1),
      [`upvoters.${participantId}`]: true,
    })
  );
}

// Quiz scoring
export async function addScore(sessionId, participantId, points) {
  const ref = doc(db, 'sessions', sessionId, 'participants', participantId);
  await withRetry(() => updateDoc(ref, { score: increment(points) }));
}

// P8: team score update
export async function addTeamScore(sessionId, teamName, points, allParticipants) {
  const teammates = allParticipants.filter(p => p.teamName === teamName);
  await Promise.all(
    teammates.map(p =>
      withRetry(() =>
        updateDoc(doc(db, 'sessions', sessionId, 'participants', p.id), {
          teamScore: increment(points),
        })
      )
    )
  );
}

export function calcQuizPoints(timeMs, timeLimitMs, correct) {
  if (!correct) return 0;
  const fraction = Math.max(0, 1 - timeMs / timeLimitMs);
  return Math.round(500 + 500 * fraction);
}

// P4: export session responses as CSV
export async function exportSessionCSV(sessionId, slides) {
  const { getDocs: gd, collection: col } = await import('firebase/firestore');
  const [responsesSnap, participantsSnap] = await Promise.all([
    gd(col(db, 'sessions', sessionId, 'responses')),
    gd(col(db, 'sessions', sessionId, 'participants')),
  ]);

  const participantMap = {};
  participantsSnap.docs.forEach(d => { participantMap[d.id] = d.data().displayName || 'Anonymous'; });

  const rows = [['Slide', 'Question', 'Participant', 'Answer', 'Time (ms)', 'Submitted']];
  responsesSnap.docs.forEach(d => {
    const r = d.data();
    const slide = slides[r.slideIndex];
    rows.push([
      r.slideIndex + 1,
      slide?.question || '',
      participantMap[r.participantId] || r.participantId.slice(0, 8),
      Array.isArray(r.value) ? r.value.join(';') : r.value,
      r.timeMs ?? '',
      r.submittedAt?.toDate?.()?.toISOString() ?? '',
    ]);
  });

  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `livepoll-session-${sessionId.slice(0, 8)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// P6: Reactions subcollection
export async function sendReaction(sessionId, emoji, participantId) {
  await addDoc(collection(db, 'sessions', sessionId, 'reactions'), {
    emoji,
    participantId,
    createdAt: serverTimestamp(),
  });
}

export function subscribeReactions(sessionId, callback) {
  return onSnapshot(collection(db, 'sessions', sessionId, 'reactions'), snap => {
    callback(snap.docChanges()
      .filter(c => c.type === 'added')
      .map(c => ({ id: c.doc.id, ...c.doc.data() }))
    );
  });
}
