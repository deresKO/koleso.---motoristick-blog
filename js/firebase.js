import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
    getFirestore, collection, addDoc, getDocs, query, orderBy
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBjdI2GZ4RRJx0lY5gHHV5g92jvnJyyX8U",
    authDomain: "koleso-blog.firebaseapp.com",
    projectId: "koleso-blog",
    storageBucket: "koleso-blog.firebasestorage.app",
    messagingSenderId: "872104677746",
    appId: "1:872104677746:web:88c8a1acd1dad67bf44deb"
};

const db = getFirestore(initializeApp(firebaseConfig));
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
