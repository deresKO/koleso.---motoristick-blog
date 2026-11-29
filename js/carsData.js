/*
 * Údaje o autách: načítanie z data/cars.json (XMLHttpRequest), formátovanie a vyplnenie
 * parametrov v kartách článku. Súbor sa stiahne len raz, potom sa používa kópia v pamäti.
 */
const CARS_URL = "data/cars.json";
let cache = null;

export function loadCars(onDone, onError) {
    if (cache) {
        onDone(cache);
        return;
    }

    const ajax = new XMLHttpRequest();

    ajax.addEventListener("load", function () {
        if (this.status !== 200) {
            onError(`Údaje o autách sa nepodarilo načítať (chyba ${this.status}).`);
            return;
        }
        try {
            cache = JSON.parse(this.responseText);
        } catch (e) {
            onError("Súbor s údajmi o autách je poškodený.");
            return;
        }
        onDone(cache);
    });

    ajax.addEventListener("error", () => onError("Údaje o autách sa nepodarilo načítať. Skontroluj pripojenie."));
    ajax.open("GET", CARS_URL, true);
    ajax.send();
}

/** Číslo v slovenskom formáte (desatinná čiarka, medzera medzi tisíckami). */
export function formatNumber(value, digits = 0) {
    return value.toLocaleString("sk-SK", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** Údaje auta pripravené na zobrazenie (Mustache šablóny sú bez logiky). */
export function carToView(car) {
    return {
        id: car.id,
        name: car.name,
        variant: car.variant,
        engine: car.engine,
        power: `${car.powerKw} kW (${car.powerPs} PS)`,
        accel: `${formatNumber(car.accel, 1)} s`,
        topSpeed: `${formatNumber(car.topSpeed)} km/h`,
        consumption: `${formatNumber(car.consumption, 1)} l/100 km`,
        weight: `${formatNumber(car.weight)} kg`
    };
}

/** Do každého elementu s data-auto-parametre="id" vloží parametre auta zo šablóny template-auto-parametre. */
export function fillCarSpecs(container) {
    const holders = container.querySelectorAll("[data-auto-parametre]");
    if (!holders.length) {
        return;
    }

    loadCars(
        data => {
            const template = document.getElementById("template-auto-parametre").innerHTML;
            holders.forEach(holder => {
                const car = data.cars.find(c => c.id === holder.dataset.autoParametre);
                if (car) {
                    holder.innerHTML = Mustache.render(template, carToView(car));
                }
            });
        },
        message => holders.forEach(holder => { holder.textContent = message; })
    );
}
