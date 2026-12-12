import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
    getFirestore, collection, addDoc, getDocs, query, orderBy, doc, getDoc, setDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {
    getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged,
    createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyBjdI2GZ4RRJx0lY5gHHV5g92jvnJyyX8U",
    authDomain: "koleso-blog.firebaseapp.com",
    projectId: "koleso-blog",
    storageBucket: "koleso-blog.firebasestorage.app",
    messagingSenderId: "872104677746",
    appId: "1:872104677746:web:88c8a1acd1dad67bf44deb"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const opinionsCol = collection(db, "opinions");
const usersCol = collection(db, "users");

/** Vráti všetky názory, najnovšie prvé. */
export async function fetchOpinions() {
    const snap = await getDocs(query(opinionsCol, orderBy("created", "desc")));
    return snap.docs.map(d => d.data());
}

/** Uloží jeden názor na server. */
export function saveOpinion(opinion) {
    return addDoc(opinionsCol, opinion);
}


// ---------- profily používateľov (kolekcia "users", id dokumentu = uid) ----------

/** Vráti profil používateľa alebo null, ak neexistuje. */
export async function fetchUserProfile(uid) {
    const snap = await getDoc(doc(usersCol, uid));
    return snap.exists() ? snap.data() : null;
}

/** Uloží (zlúči) údaje do profilu používateľa. */
export function saveUserProfile(uid, data) {
    return setDoc(doc(usersCol, uid), data, { merge: true });
}

/** Vráti všetkých používateľov zoradených podľa mena. */
export async function fetchUsers() {
    const snap = await getDocs(query(usersCol, orderBy("name")));
    return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
}

// ---------- prihlasovanie (Google aj e-mail + heslo) ----------

/** Otvorí okno na prihlásenie cez Google účet. */
export function loginWithGoogle() {
    return signInWithPopup(auth, new GoogleAuthProvider());
}

/** Prihlási používateľa e-mailom a heslom. */
export function loginWithEmail(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
}

/** Zaregistruje nový účet a uloží zadané meno ako celé meno (displayName). */
export async function registerWithEmail(name, email, password) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    return cred.user;
}

/** Odhlási používateľa. */
export function logout() {
    return signOut(auth);
}

/** Zavolá callback pri načítaní stránky aj pri každom prihlásení a odhlásení (user alebo null). */
export function onUserChange(callback) {
    return onAuthStateChanged(auth, callback);
}