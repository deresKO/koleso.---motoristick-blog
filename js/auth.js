import { loginWithGoogle, logout, onUserChange } from "./firebase.js";

let currentUser = null;

/** Celé meno prihláseného používateľa (alebo prázdny reťazec). */
export function getUserName() {
    return currentUser && currentUser.displayName ? currentUser.displayName : "";
}

/** Ak je používateľ prihlásený, doplní jeho meno do poľa "Meno" vo formulári názoru. */
export function fillAuthorName() {
    const input = document.getElementById("nameElm");
    const name = getUserName();
    if (input && name) {
        input.value = name;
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
        currentUser = user;
        updateMenu();

        if (user) {
            fillAuthorName();
        } else {
            // po odhlásení vyčisti meno, ktoré sa doplnilo automaticky
            const input = document.getElementById("nameElm");
            if (input && previousName && input.value === previousName) {
                input.value = "";
            }
        }
    });
}