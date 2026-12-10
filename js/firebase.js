import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
    getFirestore, collection, addDoc, getDocs, query, orderBy
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {
    getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged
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

/** Vráti všetky názory, najnovšie prvé. */
export async function fetchOpinions() {
    const snap = await getDocs(query(opinionsCol, orderBy("created", "desc")));
    return snap.docs.map(d => d.data());
}

/** Uloží jeden názor na server. */
export function saveOpinion(opinion) {
    return addDoc(opinionsCol, opinion);
}


// ---------- prihlasovanie cez Google ----------

/** Otvorí okno na prihlásenie cez Google účet. */
export function loginWithGoogle() {
    return signInWithPopup(auth, new GoogleAuthProvider());
}

/** Odhlási používateľa. */
export function logout() {
    return signOut(auth);
}

/** Zavolá callback pri načítaní stránky aj pri každom prihlásení a odhlásení (user alebo null). */
export function onUserChange(callback) {
    return onAuthStateChanged(auth, callback);
}