import { request, articlePath, safeUrl } from "./articleApi.js";

/** Samostatná trieda obsluhujúca formulár na pridávanie a editovanie článkov. */
export default class ArticleFormsHandler {
    constructor(privateTag = "") {
        this.privateTag = privateTag;
    }

    assignFormAndArticle(form, articleId, onSaved) {
        const status = form.querySelector("[data-art-status]");
        const submit = form.querySelector('button[type="submit"]');
        const upload = form.querySelector("[data-upload]");
        const file = form.elements.namedItem("file");
        let busy = false;
        const setBusy = value => { busy = value; submit.disabled = value; upload.disabled = value; };
        const report = message => { status.textContent = message; };

        upload.addEventListener("click", async () => {
            if (busy) return;
            const selected = file.files[0];
            if (!selected || !["image/jpeg", "image/png"].includes(selected.type)) {
                report("Vyber obrázok JPEG alebo PNG."); return;
            }
            const data = new FormData();
            data.append("file", selected);
            setBusy(true);
            report("Nahrávam obrázok…");
            try {
                const result = await request("POST", "/fileUpload", data);
                const url = safeUrl(result?.fullFileUrl);
                if (!url) throw new Error("Server neposlal platnú adresu obrázka.");
                form.elements.namedItem("imageLink").value = url;
                report("Obrázok bol nahraný.");
            } catch (error) { report(error.message); }
            finally { setBusy(false); }
        });

        form.addEventListener("submit", async event => {
            event.preventDefault();
            if (busy || !form.reportValidity()) return;
            const field = name => form.elements.namedItem(name).value.trim();
            const title = field("title");
            const content = field("content");
            const author = field("author") || "Anonymous";
            const imageLink = field("imageLink");
            if (!title || !content) { report("Vyplň názov a obsah článku."); return; }
            if (imageLink && !safeUrl(imageLink)) { report("Použi platnú HTTP alebo HTTPS adresu obrázka."); return; }
            const tags = [...new Set(field("tags").split(",").map(t => t.trim()).filter(Boolean))];
            if (this.privateTag && !tags.includes(this.privateTag)) tags.push(this.privateTag);
            const data = { title, content, author, imageLink: imageLink ? safeUrl(imageLink) : null, tags };
            setBusy(true);
            report("Ukladám článok…");
            try {
                const saved = await request(articleId ? "PUT" : "POST", articleId ? articlePath(articleId) : "/article", data);
                report("Článok bol uložený.");
                if (form.isConnected) onSaved(saved);
            } catch (error) { report(error.message); }
            finally { setBusy(false); }
        });
    }
}
