/*
 * Porovnávač áut: dve rozbaľovacie polia, tabuľka parametrov vedľa seba a zvýraznenie lepšej
 * hodnoty farbou aj textom. Údaje sa berú z data/cars.json. Aktuálna dvojica je v adrese
 * (#porovnanie/porsche/ferrari), takže sa dá poslať ako odkaz.
 */
import { loadCars, formatNumber } from "./carsData.js";

const METRICS = [
    { label: "Výkon", better: "high", value: c => c.powerKw, text: c => `${c.powerKw} kW (${c.powerPs} PS)` },
    { label: "Zrýchlenie 0 – 100 km/h", better: "low", value: c => c.accel, text: c => `${formatNumber(c.accel, 1)} s` },
    { label: "Maximálna rýchlosť", better: "high", value: c => c.topSpeed, text: c => `${formatNumber(c.topSpeed)} km/h` },
    { label: "Spotreba", better: "low", value: c => c.consumption, text: c => `${formatNumber(c.consumption, 1)} l/100 km` },
    { label: "Hmotnosť", better: "low", value: c => c.weight, text: c => `${formatNumber(c.weight)} kg` }
];

export default class CarComparer {

    constructor(formElmId, resultElmId, templateElmId) {
        this.formElmId = formElmId;
        this.resultElmId = resultElmId;
        this.templateElmId = templateElmId;
        this.cars = [];
    }

    /** Volá sa po vložení šablóny; idA a idB sú voliteľné parametre z adresy. */
    init(idA, idB) {
        this.form = document.getElementById(this.formElmId);
        this.resultElm = document.getElementById(this.resultElmId);
        this.wantedA = idA;
        this.wantedB = idB;

        loadCars(
            data => this.start(data.cars),
            message => {
                this.resultElm.innerHTML = "";
                const p = document.createElement("p");
                p.className = "odsek";
                p.textContent = message;
                this.resultElm.appendChild(p);
            }
        );
    }

    start(cars) {
        this.cars = cars;
        const selectA = this.form.elements["a"];
        const selectB = this.form.elements["b"];

        [selectA, selectB].forEach(select => {
            cars.forEach(car => {
                const option = document.createElement("option");
                option.value = car.id;
                option.textContent = car.name;
                select.appendChild(option);
            });
        });

        const has = id => cars.some(c => c.id === id);
        selectA.value = has(this.wantedA) ? this.wantedA : cars[0].id;
        selectB.value = has(this.wantedB) && this.wantedB !== selectA.value
            ? this.wantedB
            : cars.find(c => c.id !== selectA.value).id;

        this.form.addEventListener("change", () => this.update());
        this.form.addEventListener("submit", event => event.preventDefault());
        this.update();
    }

    // ---------- porovnanie (čistá funkcia, dá sa testovať samostatne) ----------

    static compare(a, b) {
        let scoreA = 0;
        let scoreB = 0;

        const rows = METRICS.map(metric => {
            const va = metric.value(a);
            const vb = metric.value(b);
            const aWin = va !== vb && (metric.better === "high" ? va > vb : va < vb);
            const bWin = va !== vb && !aWin;
            scoreA += aWin ? 1 : 0;
            scoreB += bWin ? 1 : 0;
            return { label: metric.label, aText: metric.text(a), bText: metric.text(b), aWin, bWin };
        });

        return { rows, scoreA, scoreB };
    }

    toView(a, b) {
        const { rows, scoreA, scoreB } = CarComparer.compare(a, b);

        let summary = `Vyrovnaný súboj, výsledok ${scoreA} : ${scoreB}.`;
        if (scoreA !== scoreB) {
            const winner = scoreA > scoreB ? a : b;
            summary = `Víťaz podľa počtu lepších parametrov: ${winner.name} (${Math.max(scoreA, scoreB)} : ${Math.min(scoreA, scoreB)}).`;
        }

        return { a, b, rows, summary };
    }

    update() {
        const idA = this.form.elements["a"].value;
        const idB = this.form.elements["b"].value;
        const a = this.cars.find(c => c.id === idA);
        const b = this.cars.find(c => c.id === idB);

        // v druhom poli sa nedá vybrať to isté auto ako v prvom
        [["a", idB], ["b", idA]].forEach(([name, other]) => {
            Array.from(this.form.elements[name].options).forEach(option => {
                option.disabled = option.value === other;
            });
        });

        const template = document.getElementById(this.templateElmId).innerHTML;
        this.resultElm.innerHTML = Mustache.render(template, this.toView(a, b));

        // adresa sa upraví bez novej udalosti hashchange, formulár zostane nedotknutý
        history.replaceState(null, "", `#porovnanie/${idA}/${idB}`);
    }
}
