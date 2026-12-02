
import { fetchOpinions, saveOpinion } from "./firebase.js";

export default class OpinionsHandler {

    /**
     * @param {string} opinionsFormElmId
     * @param {string} opinionsListElmId
     * @param {string} storageKey
     */
    constructor(opinionsFormElmId, opinionsListElmId, storageKey = "kolesoComments") {
        this.opinionsFormElmId = opinionsFormElmId;
        this.opinionsListElmId = opinionsListElmId;
        this.storageKey = storageKey;
        this.opinions = [];
    }


    get opinionsElm() {
        return document.getElementById(this.opinionsListElmId);
    }

    init() {
        this.opinions = [];
    }

    // ---------- zobrazenie ----------

    async showOpinions() {
        const hash = window.location.hash;
        const loadingElm = this.opinionsElm;
        if (loadingElm) {
            loadingElm.innerHTML = '<p class="odsek">Načítavam názory…</p>';
        }

        let opinions = null;
        try {
            opinions = await fetchOpinions();
        } catch (e) {
            console.error("Názory sa nepodarilo načítať:", e);
        }

        // ak medzitým používateľ odišiel na inú stránku, nič neprepisuj
        if (window.location.hash !== hash) return;

        const elm = this.opinionsElm;
        if (!elm) return;

        this.opinions = opinions || [];
        elm.innerHTML = opinions
            ? this.opinionArray2html(opinions)
            : '<p class="odsek">Názory sa nepodarilo načítať.</p>';
    }

    opinion2view(opinion) {
        return {
            name: opinion.name,
            email: opinion.email,
            image: opinion.image,
            keyword: opinion.keyword,
            drive: opinion.drive,
            comment: opinion.comment,
            createdDate: new Date(opinion.created).toLocaleDateString("sk-SK"),
            willReturnMessage: opinion.willReturn
                ? "Určite sa na blog ešte vrátim."
                : "Zatiaľ sa vracať neplánujem."
        };
    }

    escapeHtml(text) {
        return String(text ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }


    opinion2html(opinion) {
        const v = this.opinion2view(opinion);
        const e = text => this.escapeHtml(text);

        return `
        <section class="nazor">
            <h2>${e(v.name)} <i>${e(v.createdDate)}</i></h2>
            ${v.image ? `<img src="${e(v.image)}" alt="Auto od ${e(v.name)}" loading="lazy">` : ""}
            <p>${e(v.comment)}</p>
            ${v.email ? `<p class="meta">E-mail: <a href="mailto:${e(v.email)}">${e(v.email)}</a></p>` : ""}
            <p class="meta">Pohon: ${e(v.drive)}${v.keyword ? ` · Kľúčové slovo: ${e(v.keyword)}` : ""}</p>
            <p class="meta">${e(v.willReturnMessage)}</p>
        </section>`;
    }


    opinionArray2html(sourceData) {
        const list = sourceData.reduce((html, opn) => html + this.opinion2html(opn), "");
        const empty = `<p class="odsek">Zatiaľ tu nie sú žiadne názory. <a href="#addOpinion">Buď prvý!</a></p>`;

        return `<h1>Názory návštevníkov</h1>${list || empty}`;
    }

    // ---------- formulár ----------


    bindForm() {
        const form = document.getElementById(this.opinionsFormElmId);
        form.addEventListener("submit", event => this.processOpnFrmData(event));
    }


    async processOpnFrmData(event) {
        event.preventDefault();
        const f = event.target;
        const button = f.querySelector('[type="submit"]');

        const newOpinion = {
            name: f.elements["meno"].value.trim(),
            email: f.elements["email"].value.trim(),
            image: f.elements["obrazok"].value.trim(),
            keyword: f.elements["kluc"].value.trim(),
            drive: f.elements["pohon"].value,
            comment: f.elements["komentar"].value.trim(),
            willReturn: f.elements["vratim"].checked,
            created: Date.now()
        };

        try {
            if (button) button.disabled = true;
            await saveOpinion(newOpinion);
            window.location.hash = "opinions";
        } catch (e) {
            console.error(e);
            alert("Názor sa nepodarilo odoslať. Skús to znova.");
            if (button) button.disabled = false;
        }
    }
}
