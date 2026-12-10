import { loginWithGoogle, logout, onUserChange } from "./firebase.js";

let currentUser = null;

/** Celé meno prihláseného používateľa (alebo prázdny reťazec). */
export function getUserName() {
    return currentUser && currentUser.displayName ? currentUser.displayName : "";
}

/** E-mail prihláseného používateľa (alebo prázdny reťazec). */
export function getUserEmail() {
    return currentUser && currentUser.email ? currentUser.email : "";
}

/** Ak je používateľ prihlásený, doplní jeho meno a e-mail do formulára názoru. */
export function fillAuthorName() {
    const nameInput = document.getElementById("nameElm");
    const emailInput = document.getElementById("emailElm");
    const name = getUserName();
    const email = getUserEmail();
    if (nameInput && name) {
        nameInput.value = name;
    }
    if (emailInput && email) {
        emailInput.value = email;
    }
}

function updateMenu() {
    const loginBtn = document.getElementById("btn-login");
    const userBox = document.getElementById("auth-user");
    const nameElm = document.getElementById("auth-name");
    if (!loginBtn || !userBox || !nameElm) return;

    const name = getUserName();
    loginBtn.hidden = Boolean(currentUser);
    userBox.hidden = !currentUser;
    nameElm.textContent = name;
    nameElm.title = name;
}

/** Prepojí tlačidlá v menu s prihlasovaním a sleduje zmenu prihláseného používateľa. */
export function initAuth() {
    const loginBtn = document.getElementById("btn-login");
    const logoutBtn = document.getElementById("btn-logout");

    loginBtn.addEventListener("click", async () => {
        try {
            await loginWithGoogle();
        } catch (e) {
            // používateľ len zavrel okno prihlásenia, nie je to chyba
            if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
            console.error("Prihlásenie zlyhalo:", e);
            alert("Prihlásenie sa nepodarilo. Skús to znova.");
        }
    });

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
        currentUser = user;
        updateMenu();

        if (user) {
            fillAuthorName();
        } else {
            // po odhlásení vyčisti meno a e-mail, ktoré sa doplnili automaticky
            const nameInput = document.getElementById("nameElm");
            if (nameInput && previousName && nameInput.value === previousName) {
                nameInput.value = "";
            }
            const emailInput = document.getElementById("emailElm");
            if (emailInput && previousEmail && emailInput.value === previousEmail) {
                emailInput.value = "";
            }
        }
    });
}