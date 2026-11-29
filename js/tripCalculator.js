/*
 * Kalkulačka trasy: z dĺžky trasy, spotreby a ceny paliva vypočíta náklady a porovná ich
 * s elektromobilom. Výsledok sa prepočíta pri každej zmene vo formulári a vykreslí
 * pomocou Mustache šablóny. Posledné zadané hodnoty si pamätá localStorage.
 */
import { loadCars, formatNumber } from "./carsData.js";

export default class TripCalculator {

    constructor(formElmId, resultElmId, templateElmId, storageKey = "kolesoTrasa") {
        this.formElmId = formElmId;
        this.resultElmId = resultElmId;
        this.templateElmId = templateElmId;
        this.storageKey = storageKey;
        this.cars = [];
    }

    /** Volá sa po vložení šablóny s formulárom do stránky. */
    init() {
        this.form = document.getElementById(this.formElmId);
        this.resultElm = document.getElementById(this.resultElmId);
        this.saved = this.loadSaved();
        this.cars = [];

        this.restoreFields();

        this.form.addEventListener("input", event => this.onInput(event));
        this.form.addEventListener("submit", event => event.preventDefault());
        this.form.addEventListener("reset", () => {
            localStorage.removeItem(this.storageKey);
            this.saved = {};
            setTimeout(() => this.update(), 0);   // až po vymazaní polí
        });

        loadCars(
            data => this.fillCarSelect(data.cars),
            () => { this.form.elements["auto"].disabled = true; }
        );

        this.update();
    }

    // ---------- údaje formulára ----------

    /** Číslo z poľa; čiarka aj bodka ako desatinný oddeľovač. Prázdne alebo zlé pole dá NaN. */
    readNumber(name) {
        const text = this.form.elements[name].value.trim().replace(",", ".");
        return /^\d+(\.\d+)?$/.test(text) ? parseFloat(text) : NaN;
    }

    readInputs() {
        return {
            km: this.readNumber("km"),
            consumption: this.readNumber("spotreba"),
            fuelPrice: this.readNumber("cena"),
            evConsumption: this.readNumber("kwh"),
            evPrice: this.readNumber("cenakwh")
        };
    }

    fillCarSelect(cars) {
        this.cars = cars;
        const select = this.form.elements["auto"];
        cars.forEach(car => {
            const option = document.createElement("option");
            option.value = car.id;
            option.textContent = `${car.name} (${formatNumber(car.consumption, 1)} l/100 km)`;
            select.appendChild(option);
        });
        if (this.saved.auto) {
            select.value = this.saved.auto;
        }
    }

    onInput(event) {
        const name = event.target.name;

        if (name === "auto") {
            const car = this.cars.find(c => c.id === event.target.value);
            if (car) {
                this.form.elements["spotreba"].value = formatNumber(car.consumption, 1).replace(/\s/g, "");
            }
        } else if (name === "spotreba") {
            this.form.elements["auto"].value = "";    // spotrebu zadal ručne
        }

        this.update();
    }

    // ---------- výpočet (čistá funkcia, dá sa testovať samostatne) ----------

    static calculate({ km, consumption, fuelPrice, evConsumption, evPrice }) {
        if (!(km > 0 && consumption > 0 && fuelPrice > 0)) {
            return null;
        }

        const litres = km * consumption / 100;
        const result = {
            km,
            litres,
            fuelCost: litres * fuelPrice,
            costPer100: consumption * fuelPrice,
            ev: null
        };

        if (evConsumption > 0 && evPrice > 0) {
            const kwh = km * evConsumption / 100;
            result.ev = { kwh, cost: kwh * evPrice };
            result.difference = result.fuelCost - result.ev.cost;   // kladné = elektro je lacnejšie
        }

        return result;
    }

    /** Údaje pre Mustache šablónu (už naformátované). */
    toView(result) {
        if (!result) {
            return { ok: false };
        }

        const eur = n => n.toLocaleString("sk-SK", { style: "currency", currency: "EUR" });
        const view = {
            ok: true,
            km: formatNumber(result.km, Number.isInteger(result.km) ? 0 : 1),
            litres: formatNumber(result.litres, 1),
            fuelCost: eur(result.fuelCost),
            costPer100: eur(result.costPer100),
            hasEv: Boolean(result.ev)
        };

        if (result.ev) {
            const max = Math.max(result.fuelCost, result.ev.cost);
            const diff = Math.abs(result.difference);

            view.evKwh = formatNumber(result.ev.kwh, 1);
            view.bars = [
                { id: "palivo", label: "Spaľovací motor", cost: eur(result.fuelCost), width: Math.round(1000 * result.fuelCost / max) / 10 },
                { id: "elektro", label: "Elektromobil", cost: eur(result.ev.cost), width: Math.round(1000 * result.ev.cost / max) / 10 }
            ];

            if (diff < 0.005) {
                view.verdict = "Obe možnosti vychádzajú rovnako.";
            } else {
                const winner = result.difference > 0 ? "Elektromobil" : "Spaľovací motor";
                view.verdict = `${winner} by bol lacnejší o ${eur(diff)} (${formatNumber(100 * diff / max)} %).`;
            }
        }

        return view;
    }

    update() {
        const result = TripCalculator.calculate(this.readInputs());
        const template = document.getElementById(this.templateElmId).innerHTML;

        this.resultElm.innerHTML = Mustache.render(template, this.toView(result));
        this.saveFields();
    }

    // ---------- localStorage ----------

    loadSaved() {
        try {
            return JSON.parse(localStorage.getItem(this.storageKey)) || {};
        } catch (e) {
            return {};
        }
    }

    saveFields() {
        const f = this.form.elements;
        const values = {
            km: f["km"].value,
            auto: f["auto"].value,
            spotreba: f["spotreba"].value,
            cena: f["cena"].value,
            kwh: f["kwh"].value,
            cenakwh: f["cenakwh"].value
        };
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(values));
        } catch (e) {
            // úložisko nie je dostupné, kalkulačka funguje aj bez neho
        }
    }

    restoreFields() {
        ["km", "spotreba", "cena", "kwh", "cenakwh"].forEach(name => {
            if (typeof this.saved[name] === "string") {
                this.form.elements[name].value = this.saved[name];
            }
        });
    }
}
