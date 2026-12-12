import { authReady, getUserId, getUserName, setUserCarColor } from "./auth.js";
import { makeGaragePreview, normalizeCarColor, paintGarage } from "./garage.js";
import { fetchUserProfile, saveUserProfile, fetchUsers } from "./firebase.js";

/** Lokálne články blogu (id zodpovedá trase #article/id). */
const ARTICLES = [
    { id: 1, title: "Spoľahlivé autá" },
    { id: 2, title: "Najlepšie autá" },
    { id: 3, title: "Údržba auta" },
    { id: 4, title: "Aký pohon si vybrať" },
    { id: 5, title: "Zimné pneumatiky" },
    { id: 6, title: "Hudba do auta" },
    { id: 7, title: "5 športových áut" }
];

const render = (target, templateId, view) => {
    const tpl = document.getElementById(templateId).innerHTML;
    document.getElementById(target).innerHTML = Mustache.render(tpl, view);
};

const message = (target, title, text) => render(target, "template-message", { title, text });

/** Používateľ medzitým mohol prejsť na inú stránku, vtedy asynchrónny výsledok zahodíme. */
const stillOn = route => window.location.hash.split("/")[0] === "#" + route;

const likedArticles = ids => ARTICLES.filter(a => (ids || []).includes(a.id));


/** Trasa #profil: úprava vlastného profilu (len pre prihláseného). */
export async function showMyProfile(target) {
    message(target, "Môj profil", "Načítavam…");
    await authReady;
    if (!stillOn("profil")) return;

    const uid = getUserId();
    if (!uid) {
        render(target, "template-profile-login", {});
        return;
    }

    let profile;
    try {
        profile = (await fetchUserProfile(uid)) || {};
    } catch (e) {
        console.error(e);
        if (stillOn("profil")) message(target, "Môj profil", "Profil sa nepodarilo načítať.");
        return;
    }
    if (!stillOn("profil") || getUserId() !== uid) return;

    const liked = profile.liked || [];
    render(target, "template-profile-edit", {
        uid,
        name: getUserName(),
        bio: profile.bio || "",
        carColor: normalizeCarColor(profile.carColor),
        articles: ARTICLES.map(a => ({ ...a, checked: liked.includes(a.id) }))
    });

    const form = document.getElementById("profile-form");
    const status = document.getElementById("profile-status");
    const colorInput = form.elements["carColor"];
    const colorCode = document.getElementById("profile-car-color-code");
    const preview = makeGaragePreview(document.getElementById("profile-garage-preview"), colorInput.value);
    const swatches = [...form.querySelectorAll("[data-car-color]")];

    function previewColor() {
        const color = normalizeCarColor(colorInput.value);
        paintGarage(preview, color);
        colorCode.value = color.toUpperCase();
        swatches.forEach(button => button.setAttribute("aria-pressed",
            String(button.dataset.carColor === color)));
    }

    swatches.forEach(button => {
        button.style.backgroundColor = button.dataset.carColor;
        button.addEventListener("click", () => {
            colorInput.value = button.dataset.carColor;
            previewColor();
        });
    });
    colorInput.addEventListener("input", previewColor);
    colorInput.addEventListener("change", previewColor);
    previewColor();

    const submit = form.querySelector('button[type="submit"]');
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (getUserId() !== uid || submit.disabled) return;
        const data = {
            name: getUserName(),
            carColor: normalizeCarColor(colorInput.value),
            bio: form.elements["bio"].value.trim(),
            liked: [...form.querySelectorAll('input[name="liked"]:checked')].map(c => Number(c.value))
        };
        submit.disabled = true;
        status.textContent = "Ukladám profil…";
        try {
            await saveUserProfile(uid, data);
            setUserCarColor(uid, data.carColor);
            status.textContent = "Profil bol uložený.";
        } catch (e) {
            console.error(e);
            status.textContent = "Profil sa nepodarilo uložiť.";
        } finally {
            submit.disabled = false;
        }
    });
}


/** Trasa #pouzivatel/<uid>: profil niektorého používateľa len na čítanie. */
export async function showUserProfile(target, uid) {
    if (!uid) {
        message(target, "Používateľ", "Chýba identifikátor používateľa.");
        return;
    }
    message(target, "Používateľ", "Načítavam…");
    await authReady;

    let profile;
    try {
        profile = await fetchUserProfile(uid);
    } catch (e) {
        console.error(e);
        if (stillOn("pouzivatel")) message(target, "Používateľ", "Profil sa nepodarilo načítať.");
        return;
    }
    if (!stillOn("pouzivatel")) return;

    if (!profile) {
        message(target, "Používateľ", "Taký používateľ neexistuje.");
        return;
    }
    render(target, "template-profile-view", {
        name: profile.name || "Používateľ",
        bio: profile.bio || "",
        articles: likedArticles(profile.liked),
        isMine: uid === getUserId()
    });
}


/** Trasa #pouzivatelia: zoznam všetkých používateľov. */
export async function showUsers(target) {
    message(target, "Používatelia", "Načítavam…");
    try {
        const users = await fetchUsers();
        if (!stillOn("pouzivatelia")) return;
        render(target, "template-users", { users, count: users.length });
    } catch (e) {
        console.error(e);
        if (stillOn("pouzivatelia")) message(target, "Používatelia", "Zoznam sa nepodarilo načítať.");
    }
}
