import { loginWithGoogle, loginWithEmail, registerWithEmail, logout, onUserChange, saveUserProfile, fetchUserProfile } from "./firebase.js";

import { DEFAULT_CAR_COLOR, paintGarage } from "./garage.js";

let currentUser = null;
let colorRevision = 0;

/** Nastaví farbu po úspešnom uložení profilu, iba pre aktuálneho používateľa. */
export function setUserCarColor(uid, color) {
    if (uid !== getUserId()) return;
    colorRevision++;
    paintGarage(document.getElementById("garaz"), color);
}

let markAuthReady;
/** Splní sa, keď Firebase prvýkrát oznámi, či je niekto prihlásený (po načítaní stránky). */
export const authReady = new Promise(resolve => { markAuthReady = resolve; });

/** ID prihláseného používateľa (alebo prázdny reťazec). */
export function getUserId() {
    return currentUser ? currentUser.uid : "";
}

/** Celé meno prihláseného používateľa (alebo prázdny reťazec). */
export function getUserName() {
    return currentUser && currentUser.displayName ? currentUser.displayName : "";
}

/** E-mail prihláseného používateľa (alebo prázdny reťazec). */
export function getUserEmail() {
    return currentUser && currentUser.email ? currentUser.email : "";
}

// Polia autorov vo formulároch názoru, článku a komentára (úloha 7).
const authorFieldIds = ["nameElm", "article-author", "comment-author"];

/** Doplní celé meno aktuálneho používateľa do všetkých viditeľných formulárov. */
export function fillAuthorName() {
    const name = getUserName();
    const email = getUserEmail();
    if (name) {
        for (const id of authorFieldIds) {
            const input = document.getElementById(id);
            if (input) input.value = name;
        }
    }
    const emailInput = document.getElementById("emailElm");
    if (emailInput && email) emailInput.value = email;
}

function updateMenu() {
    const loginBtn = document.getElementById("btn-login");
    const userBox = document.getElementById("auth-user");
    const nameElm = document.getElementById("auth-name");
    if (!loginBtn || !userBox || !nameElm) return;

    const link = document.getElementById("garaz-link");
    link.title = currentUser ? "Môj profil" : "Prihlásiť sa";

    const name = getUserName();
    loginBtn.hidden = Boolean(currentUser);
    userBox.hidden = !currentUser;
    nameElm.textContent = name;
    nameElm.title = name;

    // garáž: prihlásený = otvorená, neprihlásený = zatvorená
    const garage = document.getElementById("garaz");
    if (garage) {
        garage.classList.toggle("otvorena", Boolean(currentUser));
        garage.setAttribute("aria-label", currentUser ? "Garáž otvorená, si prihlásený" : "Garáž zatvorená, nie si prihlásený");
    }
}

// ---------- dialóg prihlásenia / registrácie ----------

const ERRORS = {
    "auth/invalid-credential": "Nesprávny e-mail alebo heslo.",
    "auth/wrong-password": "Nesprávny e-mail alebo heslo.",
    "auth/user-not-found": "Nesprávny e-mail alebo heslo.",
    "auth/invalid-email": "Zadaj platný e-mail.",
    "auth/email-already-in-use": "Účet s týmto e-mailom už existuje. Skús sa prihlásiť.",
    "auth/weak-password": "Heslo je príliš slabé, použi aspoň 6 znakov.",
    "auth/too-many-requests": "Príliš veľa pokusov. Skús to o chvíľu.",
    "auth/network-request-failed": "Chyba siete. Skontroluj pripojenie.",
    "auth/operation-not-allowed": "Prihlasovanie e-mailom nie je na serveri zapnuté."
};

let registerMode = false;

function setMode(isRegister) {
    registerMode = isRegister;
    const q = id => document.getElementById(id);
    q("auth-title").textContent = isRegister ? "Registrácia" : "Prihlásenie";
    q("auth-submit").textContent = isRegister ? "Zaregistrovať sa" : "Prihlásiť sa";
    q("auth-switch").textContent = isRegister ? "Už máš účet? Prihlás sa" : "Nemáš účet? Zaregistruj sa";
    q("auth-meno").hidden = !isRegister;
    q("auth-meno-lbl").hidden = !isRegister;
    q("auth-meno").required = isRegister;
    q("auth-heslo").autocomplete = isRegister ? "new-password" : "current-password";
    showError("");
}

function showError(message) {
    const box = document.getElementById("auth-error");
    box.textContent = message;
    box.hidden = !message;
}

function errorText(e) {
    return ERRORS[e.code] || "Prihlásenie sa nepodarilo. Skús to znova.";
}

export function openDialog() {
    setMode(false);
    document.getElementById("auth-form").reset();
    document.getElementById("auth-dialog").showModal();
}

function closeDialog() {
    document.getElementById("auth-dialog").close();
}

async function submitForm(event) {
    event.preventDefault();
    const form = event.target;
    if (!form.reportValidity()) return;

    const name = form.elements["meno"].value.trim();
    const email = form.elements["email"].value.trim();
    const password = form.elements["heslo"].value;
    const submit = document.getElementById("auth-submit");
    submit.disabled = true;
    try {
        if (registerMode) {
            await registerWithEmail(name, email, password);
            // meno sa uložilo až po vytvorení účtu, preto prekresli menu aj formulár
            updateMenu();
            fillAuthorName();
        } else {
            await loginWithEmail(email, password);
        }
        closeDialog();
    } catch (e) {
        console.error("Prihlásenie e-mailom zlyhalo:", e);
        showError(errorText(e));
    } finally {
        submit.disabled = false;
    }
}

async function googleLogin() {
    try {
        await loginWithGoogle();
        closeDialog();
    } catch (e) {
        // používateľ len zavrel okno prihlásenia, nie je to chyba
        if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
        console.error("Prihlásenie zlyhalo:", e);
        showError(errorText(e));
    }
}

/** Prepojí tlačidlá v menu a dialóg s prihlasovaním (Google aj e-mail + heslo) a sleduje zmenu prihláseného používateľa. */
export function initAuth() {
    const loginBtn = document.getElementById("btn-login");
    const logoutBtn = document.getElementById("btn-logout");

    loginBtn.addEventListener("click", openDialog);
    // garáž: neprihlásenému otvorí okno prihlásenia, prihlásenému vedie na profil
    document.getElementById("garaz-link").addEventListener("click", event => {
        if (!currentUser) {
            event.preventDefault();
            openDialog();
        }
    });
    document.getElementById("auth-form").addEventListener("submit", submitForm);
    document.getElementById("auth-cancel").addEventListener("click", closeDialog);
    document.getElementById("auth-google").addEventListener("click", googleLogin);
    document.getElementById("auth-switch").addEventListener("click", () => setMode(!registerMode));

    logoutBtn.addEventListener("click", async () => {
        try {
            await logout();
        } catch (e) {
            console.error("Odhlásenie zlyhalo:", e);
        }
    });

    onUserChange(user => {
        const previousName = getUserName();
        const previousEmail = getUserEmail();
        const previousUid = getUserId();
        currentUser = user;
        const revision = ++colorRevision;
        if (user && previousUid !== user.uid) {
            paintGarage(document.getElementById("garaz"), DEFAULT_CAR_COLOR);
        }
        updateMenu();
        if (user) {
            fetchUserProfile(user.uid).then(profile => {
                if (revision === colorRevision && getUserId() === user.uid) {
                    paintGarage(document.getElementById("garaz"), profile?.carColor);
                }
            }).catch(e => console.error("Farbu auta sa nepodarilo načítať:", e));
        }
        markAuthReady();

        // stránka profilu závisí od prihlásenia, preto ju po zmene prekresli
        if (/^#profil(\/|$)/.test(window.location.hash) && window.router) {
            window.router.doRouting();
        }

        if (user) {
            fillAuthorName();
            // zapíš meno do verejného zoznamu používateľov (bio a články sa nemenia)
            saveUserProfile(user.uid, { name: getUserName() || "Používateľ" })
                .catch(e => console.error("Profil sa nepodarilo uložiť:", e));
        } else {
            // po odhlásení vyčisti meno a e-mail, ktoré sa doplnili automaticky
            for (const id of authorFieldIds) {
                const input = document.getElementById(id);
                // Pri editácii článku obnov pôvodného autora, pri novom formulári prázdne pole.
                if (input && previousName && input.value === previousName) {
                    input.value = input.defaultValue || "";
                }
            }
            const emailInput = document.getElementById("emailElm");
            if (emailInput && previousEmail && emailInput.value === previousEmail) {
                emailInput.value = "";
            }
        }
    });
}