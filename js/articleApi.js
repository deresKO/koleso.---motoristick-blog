// REST rozhranie školského servera. Všetky požiadavky používajú XMLHttpRequest.
export const API_BASE = "https://wt.kpi.fei.tuke.sk/api";
export const BLOG_TAG = "koleso-mk-motoristicky-blog-2026";

export function request(method, path, data) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(method, API_BASE + path, true);
        xhr.timeout = 20000;
        xhr.addEventListener("load", () => {
            if (xhr.status < 200 || xhr.status >= 300) {
                reject(new Error("Server odpovedal chybou " + xhr.status + "."));
                return;
            }
            if (!xhr.responseText) { resolve(null); return; }
            try { resolve(JSON.parse(xhr.responseText)); }
            catch { reject(new Error("Neplatná odpoveď servera.")); }
        });
        xhr.addEventListener("error", () => reject(new Error("Server sa nepodarilo kontaktovať.")));
        xhr.addEventListener("timeout", () => reject(new Error("Server neodpovedal včas.")));
        xhr.addEventListener("abort", () => reject(new Error("Požiadavka bola zrušená.")));
        if (data instanceof FormData) xhr.send(data);
        else if (data !== undefined) {
            xhr.setRequestHeader("Content-Type", "application/json;charset=utf-8");
            xhr.send(JSON.stringify(data));
        } else xhr.send();
    });
}

export function validId(value) {
    const str = String(value ?? "");
    return /^\d+$/.test(str) && Number.isSafeInteger(Number(str)) && Number(str) > 0;
}

export function pageNumber(value) {
    return validId(value) ? Math.min(Number(value), Math.floor(Number.MAX_SAFE_INTEGER / 20)) : 1;
}

export function articlePath(id) {
    if (!validId(id)) throw new Error("Neplatné ID článku.");
    return "/article/" + Number(id);
}

export function listPath(page, size, tag = BLOG_TAG) {
    const query = new URLSearchParams({ max: String(size), offset: String((page - 1) * size) });
    if (tag) query.set("tag", tag);
    return "/article?" + query;
}

export function tagsOf(article) {
    return Array.isArray(article.tags) ? article.tags : [];
}

export function ownArticle(article) {
    return tagsOf(article).includes(BLOG_TAG);
}

export function publicTags(article, privateTag = BLOG_TAG) {
    return tagsOf(article).filter(tag => tag !== privateTag).join(", ");
}

// HTML z verejného servera je nedôveryhodné. Zachováme bežné formátovanie,
// ale nepovolíme skripty, udalosti, iframe ani nebezpečné URL.
const SAFE_TAGS = new Set("p br h1 h2 h3 h4 h5 h6 b strong i em u s del ul ol li dl dt dd blockquote pre code table thead tbody tfoot tr th td caption hr div span figure figcaption img a".split(" "));
export function safeUrl(value) {
    try {
        const url = new URL(value);
        if (!["https:", "http:"].includes(url.protocol)) return "";
        if (url.hostname === "wt.kpi.fei.tuke.sk") url.protocol = "https:";
        return url.href;
    } catch { return ""; }
}

export function safeArticleHtml(content) {
    const template = document.createElement("template");
    template.innerHTML = String(content ?? "");
    function clean(parent) {
        for (const el of [...parent.children]) {
            const tag = el.localName.toLowerCase();
            if (!SAFE_TAGS.has(tag) || el.namespaceURI !== "http://www.w3.org/1999/xhtml") {
                if (["script", "style", "iframe", "object", "embed", "svg", "math", "template", "link", "meta"].includes(tag)) el.remove();
                else { clean(el); el.replaceWith(...el.childNodes); }
                continue;
            }
            for (const attr of [...el.attributes]) {
                const name = attr.name;
                const allowed = name === "title" || (tag === "img" && ["src", "alt"].includes(name))
                    || (tag === "a" && name === "href")
                    || (["td", "th"].includes(tag) && ["colspan", "rowspan"].includes(name));
                if (!allowed) el.removeAttribute(name);
                else if (["src", "href"].includes(name)) {
                    const url = safeUrl(attr.value);
                    if (url) el.setAttribute(name, url); else el.removeAttribute(name);
                }
            }
            if (tag === "a") el.setAttribute("rel", "noopener noreferrer");
            if (tag === "img") { el.setAttribute("loading", "lazy"); el.setAttribute("referrerpolicy", "no-referrer"); }
            clean(el);
        }
    }
    clean(template.content);
    return template.innerHTML;
}
