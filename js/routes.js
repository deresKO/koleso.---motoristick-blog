import OpinionsHandlerMustache from "./opinionsHandlerMustache.js";
import TripCalculator from "./tripCalculator.js";
import CarComparer from "./carComparer.js";
import { fillAuthorName } from "./auth.js";
import { showMyProfile, showUserProfile, showUsers } from "./profiles.js";

import ArticleFormsHandler from "./articleFormsHandler.js";
import { request, BLOG_TAG, articlePath, validId, pageNumber, listPath, ownArticle, publicTags, safeUrl, safeArticleHtml } from "./articleApi.js";

const PAGE_SIZE = 20;
const COMMENT_SIZE = 10;
const articleForms = new ArticleFormsHandler(BLOG_TAG);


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
    { hash: "article",  target: "router-view", getTemplate: routeArticle },
    { hash: "artEdit", target: "router-view", getTemplate: editArticle },
    { hash: "artDelete", target: "router-view", getTemplate: deleteArticle },
    { hash: "artInsert", target: "router-view", getTemplate: insertArticle },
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

function render(target, template, view) {
    show(target, Mustache.render(tmpl(template), view));
}

function articleError(target, error, backLink = "#articles/1") {
    render(target, "template-articles-error", { errMessage: error.message, backLink });
}

function loadingHtml(message, count = 1, compact = false) {
    return Mustache.render(tmpl("template-loading"), {
        message, compact, skeleton: Array.from({ length: count }, () => ({}))
    });
}

function loading(target, text = "Načítavam…", count = 1) {
    show(target, loadingHtml(text, count));
}

function detailLink(id, page, commentPage = 1) {
    return `#article/${id}/${page}/${commentPage}`;
}

function routeArticle(target, id, page, commentPage) {
    // Staré lokálne články #article/1 až #article/7 zostávajú nezmenené.
    // Články zo servera majú navyše číslo strany zoznamu a strany komentárov.
    if (page === undefined) return createHtml4Article(target, id);
    return fetchAndDisplayArticleDetail(target, id, page, commentPage);
}

async function fetchAndDisplayArticles(target, requestedPage) {
    const page = pageNumber(requestedPage);
    const hash = window.location.hash;
    const active = () => window.location.hash === hash;
    loading(target, "Načítavam články…", 3);
    try {
        const data = await request("GET", listPath(page, PAGE_SIZE));
        if (!active()) return;
        const articles = Array.isArray(data.articles) ? data.articles.filter(a => validId(a.id) && ownArticle(a)) : [];
        const total = Number(data.meta?.totalCount);
        const known = Number.isFinite(total) && total >= 0;
        const totalCount = known ? total : (page - 1) * PAGE_SIZE + articles.length;
        const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
        if (known && page > pageCount) { window.location.hash = `#articles/${pageCount}`; return; }

        // Zatiaľ čo sa sťahujú obsahy, upravíme skutočný počet náhľadov.
        if (articles.length) show(target, loadingHtml("Načítavam obsah článkov…", Math.min(articles.length, 3)));
        // Úloha 4: zoznam neobsahuje content, preto vyžiadame detail každého článku.
        const details = await Promise.all(articles.map(async article => {
            const base = { ...article, detailLink: detailLink(article.id, page) };
            try {
                const detail = await request("GET", articlePath(article.id));
                return { ...base, contentHtml: safeArticleHtml(detail.content) };
            } catch {
                return { ...base, contentUnavailable: true };
            }
        }));
        if (!active()) return;
        render(target, "template-articles", {
            articles: details, currPage: page, pageCount, totalCount, pages: pageWindow(page, pageCount),
            prevPage: page > 1 ? page - 1 : null,
            nextPage: (known ? page < pageCount : articles.length === PAGE_SIZE) ? page + 1 : null
        });
    } catch (error) { if (active()) articleError(target, error); }
}

async function fetchAndDisplayArticleDetail(target, id, requestedPage, requestedCommentPage) {
    const page = pageNumber(requestedPage);
    const commentPage = pageNumber(requestedCommentPage);
    const hash = window.location.hash;
    const active = () => window.location.hash === hash;
    loading(target, "Načítavam článok…");
    try {
        const article = await request("GET", articlePath(id));
        if (!active()) return;
        if (!ownArticle(article)) throw new Error("Tento článok nepatrí do blogu koleso.");
        render(target, "template-article", {
            ...article, contentHtml: safeArticleHtml(article.content), imageLink: safeUrl(article.imageLink),
            tagsText: publicTags(article), backLink: `#articles/${page}`,
            editLink: `#artEdit/${id}/${page}/${commentPage}`,
            deleteLink: `#artDelete/${id}/${page}/${commentPage}`
        });
        await loadArticleComments(id, page, commentPage, active);
    } catch (error) { if (active()) articleError(target, error, `#articles/${page}`); }
}

async function loadArticleComments(id, page, commentPage, active) {
    const target = document.getElementById("article-comments");
    if (!target) return;
    target.innerHTML = loadingHtml("Načítavam komentáre…", 2, true);
    try {
        const url = articlePath(id) + "/comment";
        const data = await request("GET", `${url}?max=${COMMENT_SIZE}&offset=${(commentPage - 1) * COMMENT_SIZE}`);
        if (!active() || !target.isConnected) return;
        const comments = Array.isArray(data.comments) ? data.comments : [];
        const total = Number(data.meta?.totalCount);
        const totalCount = Number.isFinite(total) ? total : (commentPage - 1) * COMMENT_SIZE + comments.length;
        const pageCount = Math.max(1, Math.ceil(totalCount / COMMENT_SIZE));
        if (commentPage > pageCount) { window.location.hash = detailLink(id, page, pageCount); return; }
        const formatDate = value => {
            const date = new Date(value);
            return value && !Number.isNaN(date.getTime()) ? date.toLocaleString("sk-SK") : "";
        };
        target.innerHTML = Mustache.render(tmpl("template-article-comments"), {
            comments: comments.map(c => ({ ...c, date: formatDate(c.dateCreated) })),
            totalCount, pageCount, commentPage, author: "",
            prevLink: commentPage > 1 ? detailLink(id, page, commentPage - 1) : null,
            nextLink: commentPage < pageCount ? detailLink(id, page, commentPage + 1) : null
        });
        const form = target.querySelector("#article-comment-form");
        fillAuthorName();
        const button = target.querySelector("#show-comment-form");
        button.addEventListener("click", () => {
            fillAuthorName();
            form.hidden = false; button.hidden = true; form.elements.author.focus();
        });
        form.querySelector("[data-cancel-comment]").addEventListener("click", () => { form.hidden = true; button.hidden = false; });
        form.addEventListener("submit", async event => {
            event.preventDefault();
            const submit = form.querySelector('button[type="submit"]');
            const status = form.querySelector("[data-comment-status]");
            if (submit.disabled || !form.reportValidity()) return;
            const author = form.elements.author.value.trim();
            const text = form.elements.text.value.trim();
            if (!author || !text) { status.textContent = "Vyplň meno a komentár."; return; }
            submit.disabled = true;
            status.textContent = "Odosielam komentár…";
            try {
                await request("POST", url, { author, text });
                if (active() && target.isConnected) {
                    await loadArticleComments(id, page, commentPage, active);
                    if (active() && target.isConnected) {
                        const resultStatus = target.querySelector("[data-comments-notice]");
                        if (resultStatus) resultStatus.textContent = "Komentár bol pridaný.";
                    }
                }
            } catch (error) { status.textContent = error.message; }
            finally { submit.disabled = false; }
        });
    } catch (error) {
        if (active() && target.isConnected) target.textContent = "Komentáre sa nepodarilo načítať: " + error.message;
    }
}

function showArticleForm(target, article, page, commentPage = 1) {
    const id = article?.id;
    render(target, "template-article-form", {
        ...article, tags: article ? publicTags(article) : "", author: article?.author || "",
        formTitle: id ? "Upraviť článok" : "Pridať článok",
        backLink: id ? detailLink(id, page, commentPage) : `#articles/${page}`
    });
    fillAuthorName();
    articleForms.assignFormAndArticle(document.getElementById("articleForm"), id, saved => {
        window.location.hash = validId(saved?.id || id) ? detailLink(saved?.id || id, page, commentPage) : `#articles/${page}`;
    });
}

function insertArticle(target, requestedPage) {
    showArticleForm(target, null, pageNumber(requestedPage));
}

async function editArticle(target, id, requestedPage, requestedCommentPage) {
    const page = pageNumber(requestedPage), commentPage = pageNumber(requestedCommentPage);
    const hash = window.location.hash;
    loading(target);
    try {
        const article = await request("GET", articlePath(id));
        if (window.location.hash !== hash) return;
        if (!ownArticle(article)) throw new Error("Upravovať možno iba články tohto blogu.");
        showArticleForm(target, article, page, commentPage);
    } catch (error) { if (window.location.hash === hash) articleError(target, error, `#articles/${page}`); }
}

async function deleteArticle(target, id, requestedPage, requestedCommentPage) {
    const page = pageNumber(requestedPage), commentPage = pageNumber(requestedCommentPage);
    const hash = window.location.hash;
    loading(target);
    try {
        const article = await request("GET", articlePath(id));
        if (window.location.hash !== hash) return;
        if (!ownArticle(article)) throw new Error("Vymazať možno iba články tohto blogu.");
        render(target, "template-article-delete", { title: article.title, backLink: detailLink(id, page, commentPage) });
        const form = document.getElementById("article-delete-form");
        form.addEventListener("submit", async event => {
            event.preventDefault();
            const submit = form.querySelector('button[type="submit"]');
            const status = form.querySelector("[data-delete-status]");
            if (submit.disabled) return;
            submit.disabled = true;
            try {
                await request("DELETE", articlePath(id));
                if (form.isConnected && window.location.hash === hash) window.location.hash = `#articles/${page}`;
            } catch (error) { status.textContent = error.message; submit.disabled = false; }
        });
    } catch (error) { if (window.location.hash === hash) articleError(target, error, `#articles/${page}`); }
}
