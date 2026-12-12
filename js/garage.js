// Farba laku je uložená vo Firestore ako bezpečný šesťmiestny HEX kód.
export const DEFAULT_CAR_COLOR = "#ffc20e";

export function normalizeCarColor(value) {
    return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
        ? value.toLowerCase() : DEFAULT_CAR_COLOR;
}

// Základná farba plus svetlé a tmavé odtiene pre kovový efekt.
function mix(color, target, amount) {
    const channels = color.slice(1).match(/../g).map(c => parseInt(c, 16));
    return "#" + channels.map(c => Math.round(c + (target - c) * amount)
        .toString(16).padStart(2, "0")).join("");
}

export function paintGarage(svg, value) {
    if (!svg) return;
    const color = normalizeCarColor(value);
    const shades = {
        light: mix(color, 255, .42),
        base: color,
        shade: mix(color, 0, .28),
        dark: mix(color, 0, .55),
        bonnet: mix(color, 255, .12),
        mirror: mix(color, 0, .18),
        edge: mix(color, 0, .6)
    };
    svg.querySelectorAll("[data-lak]").forEach(el => {
        for (const entry of el.dataset.lak.split(",")) {
            const [attribute, shade] = entry.split(":");
            if (shades[shade]) el.setAttribute(attribute, shades[shade]);
        }
    });
}

// Zopakujeme tú istú SVG kresbu, ale s vlastnými ID, aby sa gradienty
// náhľadu v profile nemiešali s garážou v hlavičke.
export function makeGaragePreview(container, color) {
    const original = document.getElementById("garaz");
    if (!original || !container) return null;

    const svg = original.cloneNode(true);
    const ids = new Map();
    svg.querySelectorAll("[id]").forEach(el => {
        const id = el.id;
        el.id = "profil-" + id;
        ids.set(id, el.id);
    });
    svg.querySelectorAll("*").forEach(el => {
        for (const attr of [...el.attributes]) {
            const value = attr.value.replace(/url\(#([^)]*)\)/g,
                (match, id) => ids.has(id) ? "url(#" + ids.get(id) + ")" : match);
            if (value !== attr.value) el.setAttribute(attr.name, value);
        }
    });
    svg.id = "profil-garaz";
    svg.classList.add("otvorena", "garaz-nahlad");
    svg.setAttribute("aria-label", "Náhľad farby auta");
    paintGarage(svg, color);
    container.replaceChildren(svg);
    return svg;
}
