import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  linkWithPopup,
  linkWithRedirect,
  onAuthStateChanged,
  signInAnonymously,
  signInWithRedirect,
  signInWithPopup,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, getFirestore, query, setDoc, updateDoc, where } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';

// v3 — NEW Firebase project brur-tas-f3f04 (the old brur-ats project was shut
// down and its database was Enterprise/MongoDB mode, which the Firestore API
// cannot use). The config below is the real web-app config for brur-tas-f3f04,
// supplied by the developer. Do NOT paste the old brur-ats values here.
const firebaseConfig = {
  apiKey: 'AIzaSyAkVnD2MAR2ma45YRD6PeaTm21I_5WmBgk',
  authDomain: 'brur-tas-f3f04.firebaseapp.com',
  projectId: 'brur-tas-f3f04',
  storageBucket: 'brur-tas-f3f04.firebasestorage.app',
  messagingSenderId: '649834504991',
  appId: '1:649834504991:web:f497189f536bd8f65ec62a',
  measurementId: 'G-DNSQBFQY9R'
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
const studentRedirectKey = 'brurStudentGoogleRedirectMode';
const studentDraftKey = 'brurStudentRegistrationDraft';

function getIdentity(user) {
  if (!user?.email) {
    throw new Error('Google did not provide an email address for this account.');
  }
  return {
    email: user.email.trim().toLowerCase(),
    uid: user.uid,
    emailVerified: user.emailVerified
  };
}

let resolveInitialAuth;
const initialAuth = new Promise(resolve => { resolveInitialAuth = resolve; });
let initialAuthResolved = false;
onAuthStateChanged(auth, user => {
  if (!initialAuthResolved) {
    initialAuthResolved = true;
    resolveInitialAuth(user);
  }
});

window.brurFirestore = db;
window.brurFirestoreApi = {
  async getProfile(uid) {
    const snapshot = await getDoc(doc(db, 'profiles', uid));
    return snapshot.exists() ? snapshot.data() : null;
  },
  // ---- Shared ratings (v3) — collection 'ratings', one document per rating ----
  async getRatings(year) {
    const snap = await getDocs(query(collection(db, 'ratings'), where('year', '==', year)));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },
  async getTeacherRatings(teacherId, year) {
    const snap = await getDocs(query(collection(db, 'ratings'), where('teacherId', '==', teacherId)));
    return snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => r.year === year);
  },
  async hasRated(studentUid, teacherId, year) {
    const snap = await getDocs(query(collection(db, 'ratings'), where('teacherId', '==', teacherId)));
    return snap.docs.some(d => { const r = d.data(); return r.studentUid === studentUid && r.year === year; });
  },
  async submitRating(rating) {
    const ref = await addDoc(collection(db, 'ratings'), rating);
    return ref.id;
  },
  // Update your own rating later in the year (same teacher, same year).
  async updateRating(ratingId, changes) {
    await updateDoc(doc(db, 'ratings', ratingId), changes);
  },
  async saveStudentInfo(info) {
    let user = auth.currentUser;
    if (user && !user.isAnonymous) {
      throw new Error('Sign out of the current account before starting student registration.');
    }
    if (!user) user = (await signInAnonymously(auth)).user;
    const ref = doc(db, 'students info', user.uid);
    const existing = await getDoc(ref);
    const now = Date.now();
    await setDoc(ref, {
      ...info,
      status: 'pending_google',
      createdAt: existing.exists() ? existing.data().createdAt : now,
      updatedAt: now
    });
    sessionStorage.removeItem(studentDraftKey);
    return user.uid;
  },
  async getStudentInfo(uid) {
    const snapshot = await getDoc(doc(db, 'students info', uid));
    return snapshot.exists() ? snapshot.data() : null;
  },
  async completeStudentInfo(uid, email) {
    await updateDoc(doc(db, 'students info', uid), {
      status: 'registered',
      email,
      firebaseUid: uid,
      linkedAt: Date.now()
    });
  },
  async saveRegisteredStudentInfo(info, email) {
    const user = auth.currentUser;
    if (!user || user.isAnonymous || user.email?.trim().toLowerCase() !== email) {
      throw new Error('Sign in with the Google account used for this registration.');
    }
    const ref = doc(db, 'students info', user.uid);
    const existing = await getDoc(ref);
    if (existing.exists()) return existing.data();
    const now = Date.now();
    const registeredInfo = {
      ...info,
      status: 'registered',
      email,
      firebaseUid: user.uid,
      createdAt: info.createdAt || now,
      updatedAt: now,
      linkedAt: now
    };
    await setDoc(ref, registeredInfo);
    return registeredInfo;
  },
  async discardPendingStudentInfo(uid) {
    const ref = doc(db, 'students info', uid);
    const snapshot = await getDoc(ref);
    if (snapshot.exists() && snapshot.data().status === 'pending_google') {
      const { fullName, departmentId, studentId, year, semester, batch, createdAt } = snapshot.data();
      sessionStorage.setItem(studentDraftKey, JSON.stringify({
        fullName, departmentId, studentId, year, semester, batch, createdAt
      }));
      await deleteDoc(ref);
    }
  },
  getStudentInfoDraft() {
    const draft = sessionStorage.getItem(studentDraftKey);
    return draft ? JSON.parse(draft) : null;
  },
  clearStudentInfoDraft() {
    sessionStorage.removeItem(studentDraftKey);
  },
  async createProfile(profile) {
    await setDoc(doc(db, 'profiles', profile.firebaseUid), profile);
  },
  async updateProfile(uid, changes) {
    await updateDoc(doc(db, 'profiles', uid), changes);
  },
  // ---- Public teacher photos (v3.4) ----
  // A teacher's photo is stored in a separate public collection
  // 'teacher-photos/{teacherId}' so EVERYONE can see it on teacher cards
  // and profile pages. The private 'profiles' collection (which holds the
  // teacher's email) is never readable by other people, so the photo
  // cannot live there. Only the owning teacher can write their own photo.
  async getTeacherPhotos() {
    const snap = await getDocs(collection(db, 'teacher-photos'));
    const photos = {};
    snap.docs.forEach(d => { const v = d.data(); if (v?.photo) photos[d.id] = v.photo; });
    return photos;
  },
  async saveTeacherPhoto(teacherId, photo) {
    await setDoc(doc(db, 'teacher-photos', teacherId), {
      teacherId,
      photo,
      updatedAt: Date.now()
    });
  },
  // ---- One account per device (v3.7) ----
  // Collection 'devices', one document per device, document ID = SHA-256
  // hash of a random device ID kept only in that browser. The document
  // holds ONLY {uid, role, createdAt, updatedAt} — no email, no name, no
  // IP address and no hardware information of any kind.
  async ensureAnonymousUser() {
    let user = auth.currentUser;
    if (user && !user.isAnonymous) return null;
    if (!user) user = (await signInAnonymously(auth)).user;
    return user.uid;
  },
  async getDeviceClaim(deviceHash) {
    const snapshot = await getDoc(doc(db, 'devices', deviceHash));
    return snapshot.exists() ? snapshot.data() : null;
  },
  async createDeviceClaim(deviceHash, uid, role) {
    const now = Date.now();
    await setDoc(doc(db, 'devices', deviceHash), {
      uid,
      role,
      createdAt: now,
      updatedAt: now
    });
  },
  async touchDeviceClaim(deviceHash) {
    await updateDoc(doc(db, 'devices', deviceHash), { updatedAt: Date.now() });
  },
  // ---- Admin panel + live site information (v3.8) ----
  // Teacher overrides and site settings are public to READ (every visitor
  // sees the admin's changes live) but only the admin Google account can
  // write them — that is enforced by firestore.rules (isAdmin()), not by
  // this code. The generic admin methods below are likewise only useful
  // when signed in as the admin: the rules reject everyone else.
  async getTeacherOverrides() {
    const snap = await getDocs(collection(db, 'teacher-overrides'));
    const overrides = {};
    snap.docs.forEach(d => { overrides[d.id] = { id: d.id, ...d.data() }; });
    return overrides;
  },
  // ---- Admin-added teacher emails (v3.9) ----
  // The email itself lives in the admin-only 'teacher-emails' collection
  // (loaded through adminListCollection after admin sign-in). This index
  // is keyed by the SHA-256 hash of the email and holds only the
  // teacherId, so the claim flow can confirm an exact admin-approved
  // email without exposing any teacher's email. Nobody can list it.
  async getTeacherEmailIndex(emailHash) {
    const snapshot = await getDoc(doc(db, 'teacher-email-index', emailHash));
    return snapshot.exists() ? snapshot.data() : null;
  },
  async getSiteSettings() {
    const snapshot = await getDoc(doc(db, 'site-settings', 'public'));
    return snapshot.exists() ? snapshot.data() : null;
  },
  async deleteTeacherPhoto(teacherId) {
    await deleteDoc(doc(db, 'teacher-photos', teacherId));
  },
  async adminListCollection(name) {
    const snap = await getDocs(collection(db, name));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },
  async adminGetDocument(name, id) {
    const snapshot = await getDoc(doc(db, name, id));
    return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
  },
  async adminSetDocument(name, id, data) {
    await setDoc(doc(db, name, id), data);
  },
  async adminUpdateDocument(name, id, changes) {
    await updateDoc(doc(db, name, id), changes);
  },
  async adminDeleteDocument(name, id) {
    await deleteDoc(doc(db, name, id));
  }
};

window.brurFirebaseAuth = {
  async signInWithGoogle() {
    const result = await signInWithPopup(auth, googleProvider);
    return getIdentity(result.user);
  },
  // v3.3 FIX: use a popup, not a redirect, for student Google sign-in.
  // The redirect flow lost the saved student information on the way back
  // from Google (the page reloaded, the redirect result was empty, and the
  // student information form appeared again instead of the dashboard).
  // A popup keeps the user on the same page, so the saved information is
  // still there when Google returns, and sign-in finishes immediately.
  async signInStudentWithGoogleRedirect() {
    const user = auth.currentUser;
    if (!user?.isAnonymous) {
      throw new Error('Submit your student information before continuing with Google.');
    }
    const result = await linkWithPopup(user, googleProvider);
    return getIdentity(result.user);
  },
  async signInExistingStudentWithGoogleRedirect() {
    const user = auth.currentUser;
    if (user?.isAnonymous) {
      await window.brurFirestoreApi.discardPendingStudentInfo(user.uid);
    }
    if (user) await signOut(auth);
    const result = await signInWithPopup(auth, googleProvider);
    return getIdentity(result.user);
  },
  hasPendingStudentRedirect() {
    return Boolean(sessionStorage.getItem(studentRedirectKey));
  },
  getPendingStudentRedirectMode() {
    return sessionStorage.getItem(studentRedirectKey);
  },
  async consumeStudentRedirectIdentity() {
    if (!window.brurFirebaseAuth.hasPendingStudentRedirect()) return null;
    try {
      const result = await getRedirectResult(auth);
      if (result) return getIdentity(result.user);
      await initialAuth;
      return auth.currentUser ? getIdentity(auth.currentUser) : null;
    } finally {
      sessionStorage.removeItem(studentRedirectKey);
    }
  },
  async getCurrentIdentity() {
    await initialAuth;
    const user = auth.currentUser;
    if (!user?.email) return null;
    return getIdentity(user);
  },
  signOut() {
    return signOut(auth);
  }
};
