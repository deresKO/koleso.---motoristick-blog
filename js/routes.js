import OpinionsHandlerMustache from "./opinionsHandlerMustache.js";
import TripCalculator from "./tripCalculator.js";
import CarComparer from "./carComparer.js";
import { fillAuthorName } from "./auth.js";
import { showMyProfile, showUserProfile, showUsers } from "./profiles.js";

const PAGE_SIZE = 20;
const API_URL = "https://wt.kpi.fei.tuke.sk/api/article";


const opinionsHndlr = new OpinionsHandlerMustache("opnFrm", "router-view", "template-opinions");
opinionsHndlr.init();


const welcomeOpinionsHndlr = new OpinionsHandlerMustache("opnFrm", "welcome-opinions", "template-opinions-welcome");

const tripCalc = new TripCalculator("tripFrm", "tripResult", "template-trasa-vysledok");
const carComparer = new CarComparer("cmpFrm", "cmpResult", "template-porovnanie-tabulka");

const tmpl = id => document.getElementById(id).innerHTML;
const show = (targetElm, html) => { document.getElementById(targetElm).innerHTML = html; };


export default [
    { hash: "welcome",  target: "router-view", getTemplate: createHtml4Welcome },
    { hash: "kontakt",  target: "router-view", getTemplate: t => show(t, tmpl("template-kontakt")) },
    { hash: "ochrana",  target: "router-view", getTemplate: t => show(t, tmpl("template-ochrana")) },
    { hash: "article",  target: "router-view", getTemplate: createHtml4Article },
    { hash: "opinions", target: "router-view", getTemplate: createHtml4opinions },
    { hash: "addOpinion", target: "router-view", getTemplate: createHtml4addOpinion },
    { hash: "trasa", target: "router-view", getTemplate: createHtml4Trip },
    { hash: "porovnanie", target: "router-view", getTemplate: createHtml4Compare },
    { hash: "articles", target: "router-view", getTemplate: fetchAndDisplayArticles },
    { hash: "profil", target: "router-view", getTemplate: showMyProfile },
    { hash: "pouzivatel", target: "router-view", getTemplate: showUserProfile },
    { hash: "pouzivatelia", target: "router-view", getTemplate: showUsers }
];


function createHtml4Welcome(targetElm) {
    show(targetElm, tmpl("template-welcome"));
    welcomeOpinionsHndlr.showOpinions();
}


function createHtml4Article(targetElm, number) {
    const tpl = document.getElementById("template-article-" + parseInt(number));
    show(targetElm, tpl ? `<div class="rozlozenie">${tpl.innerHTML}</div>` : tmpl("template-notfound"));
    document.getElementById(targetElm).classList.toggle("siroke", Boolean(tpl));
}


function createHtml4Trip(targetElm) {
    show(targetElm, tmpl("template-trasa"));
    tripCalc.init();
}


function createHtml4Compare(targetElm, idA, idB) {
    show(targetElm, tmpl("template-porovnanie"));
    carComparer.init(idA, idB);
}


function createHtml4opinions() {
    opinionsHndlr.showOpinions();
}


function createHtml4addOpinion(targetElm) {
    show(targetElm, tmpl("template-addOpinion"));
    opinionsHndlr.bindForm();
    fillAuthorName();
}


/**
 * Čísla strán so skrátením: prvá, posledná a okolie aktuálnej strany, medzery sú "…".
 * Napr. 1 … 9 [10] 11 … 50. Ak by "…" nahrádzalo len jednu stranu, zobrazí sa tá strana.
 */
function pageWindow(current, pageCount) {
    const wanted = new Set([1, pageCount, current - 1, current, current + 1]);
    const numbers = [...wanted].filter(n => n >= 1 && n <= pageCount).sort((a, b) => a - b);

    const items = [];
    numbers.forEach((n, i) => {
        if (i > 0) {
            const gap = n - numbers[i - 1];
            if (gap === 2) {
                items.push({ number: n - 1, current: false, dots: false });
            } else if (gap > 2) {
                items.push({ dots: true, current: false });
            }
        }
        items.push({ number: n, current: n === current, dots: false });
    });
    return items;
}

function fetchAndDisplayArticles(targetElm, page) {
    page = Math.max(1, parseInt(page) || 1);
    const offset = (page - 1) * PAGE_SIZE;
    const url = `${API_URL}?max=${PAGE_SIZE}&offset=${offset}`;

    show(targetElm, '<p class="odsek">Načítavam články…</p>');

    function showError(message) {
        show(targetElm, Mustache.render(tmpl("template-articles-error"), { errMessage: message }));
    }

    const ajax = new XMLHttpRequest();

    ajax.addEventListener("load", function () {
        if (this.status !== 200) {
            showError(`Server odpovedal chybou ${this.status} (${this.statusText}).`);
            return;
        }
        let data;
        try {
            data = JSON.parse(this.responseText);
        } catch (e) {
            showError("Odpoveď servera sa nepodarilo spracovať.");
            return;
        }

        const articles = data.articles || [];
        const known = data.meta && Number.isFinite(data.meta.totalCount);
        const totalCount = known ? data.meta.totalCount : offset + articles.length;
        const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

        const view = { articles, currPage: page, pageCount, totalCount, pages: pageWindow(page, pageCount) };
        if (page > 1) view.prevPage = page - 1;

        if (known ? page < pageCount : articles.length === PAGE_SIZE) view.nextPage = page + 1;

        show(targetElm, Mustache.render(tmpl("template-articles"), view));
    });

    ajax.addEventListener("error", () => showError("Server sa nepodarilo kontaktovať. Skontroluj pripojenie."));
    ajax.open("GET", url, true);
    ajax.send();
}