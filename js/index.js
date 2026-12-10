import Router from "./paramHashRouter.js";
import Routes from "./routes.js";
import "./engine.js";
import { initAuth } from "./auth.js";

window.router = new Router(Routes, "welcome");
initAuth();


window.addEventListener("hashchange", () => {
    document.getElementById("menu-check").checked = false;
    document.getElementById("rozbal-check").checked = false;
    document.getElementById("rozbal-nastroje-check").checked = false;
    window.scrollTo(0, 0);
});