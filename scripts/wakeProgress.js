/*the progress bar in the nav, bars spring up as you scroll and you can drag it*/
const wakeStep = 7;
const wakeRise = 1.6;
const wakeFall = 6.5;
const wakePage = document.documentElement;

let wakeBars = [];
let wakeEnergy = [];
let wakeAt = 0;
let wakeSpeed = 0;
let wakeTime = performance.now();
let isWakeDragging = false;

const wake = document.createElement("div");
wake.className = "nav-wake";
wake.innerHTML = `<div class="wake-track" role="slider" tabindex="0" aria-label="Hoe ver je op de pagina bent" aria-valuemin="0" aria-valuemax="100"></div><span class="wake-number" aria-hidden="true"></span>`;
document.querySelector(".nav-prompt").after(wake);
const wakeTrack = wake.querySelector(".wake-track");
const wakeNumber = wake.querySelector(".wake-number");

// how far the page can scroll
function wakeScrollable() {
    return Math.max(wakePage.scrollHeight - window.innerHeight, 0);
}

// the bars fall back
const settleLoop = makeLoop(function (now, frames) {
    let isMoving = false;
    wakeBars.forEach(function (bar, index) {
        if (!wakeEnergy[index]) return;
        wakeEnergy[index] *= Math.exp(-frames / 60 * wakeFall);
        if (wakeEnergy[index] < 0.002) wakeEnergy[index] = 0;
        else isMoving = true;
        bar.style.transform = wakeEnergy[index] ? `scaleY(${(1 + wakeEnergy[index] * wakeRise).toFixed(3)})` : "";
    });
    return isMoving;
});

// fills the bars and wakes the ones you passed
const wakeLoop = makeLoop(function () {
    const scrollable = wakeScrollable();
    wake.classList.toggle("is-still", scrollable < 2);

    const at = scrollable - window.scrollY <= 2 ? 1 : Math.max(window.scrollY / scrollable, 0);
    const now = performance.now();
    const passed = Math.abs(at - wakeAt) * wakeTrack.offsetWidth;
    const time = clamp(now - wakeTime, 8, 50) / 1000;
    wakeSpeed = wakeSpeed * 0.5 + passed / time * 0.5;
    wakeTime = now;

    const last = wakeBars.length - 1;
    const from = Math.round(wakeAt * last);
    const to = Math.round(at * last);
    wakeAt = at;
    wakeBars.forEach(function (bar, index) { bar.classList.toggle("is-on", at > 0 && index <= to); });

    const percent = Math.round(at * 100);
    wakeNumber.textContent = percent;
    wakeTrack.setAttribute("aria-valuenow", percent);
    wakeTrack.setAttribute("aria-valuetext", percent + "%");

    if (from === to) return false;
    const push = 1 - Math.exp(-wakeSpeed / 350);
    for (let index = Math.min(from, to); index <= Math.max(from, to); index++) {
        wakeEnergy[index] = Math.max(wakeEnergy[index], push);
    }
    settleLoop.wake();
    return false;
});

// as many bars as fit
function buildWake() {
    const count = Math.max(Math.floor((wakeTrack.offsetWidth + 4) / wakeStep), 2);
    if (count !== wakeBars.length) {
        wakeBars = Array.from({ length: count }, function () { return document.createElement("span"); });
        wakeEnergy = wakeBars.map(function () { return 0; });
        wakeTrack.replaceChildren(...wakeBars);
    }
    wakeLoop.wake();
}

// the page follows the mouse
function dragWake(e) {
    const box = wakeTrack.getBoundingClientRect();
    const at = clamp((e.clientX - box.left) / box.width);
    window.scrollTo({ top: at * wakeScrollable(), behavior: "instant" });
}

// glides to the nearest section
function stopWake() {
    if (!isWakeDragging) return;
    isWakeDragging = false;

    wakePage.style.scrollSnapType = "";
    if (getComputedStyle(wakePage).scrollSnapType === "none") return;
    wakePage.style.scrollSnapType = "none";
    const tops = [...document.querySelectorAll(".screen")].map(function (screen) {
        return Math.min(screen.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(wakePage).scrollPaddingTop) || 0), wakeScrollable());
    });
    const nearest = tops.reduce(function (best, top) {
        return Math.abs(top - window.scrollY) < Math.abs(best - window.scrollY) ? top : best;
    });
    window.scrollTo({ top: nearest, behavior: "smooth" });
    setTimeout(function () { if (!isWakeDragging) wakePage.style.scrollSnapType = ""; }, 900);
}

wakeTrack.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    e.preventDefault();
    wakeTrack.setPointerCapture(e.pointerId);
    isWakeDragging = true;
    wakePage.style.scrollSnapType = "none";
    dragWake(e);
});
wakeTrack.addEventListener("pointermove", function (e) { if (isWakeDragging) dragWake(e); });
wakeTrack.addEventListener("pointerup", stopWake);
wakeTrack.addEventListener("pointercancel", stopWake);

wakeTrack.addEventListener("keydown", function (e) {
    const steps = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 };
    if (e.key === "Home") window.scrollTo({ top: 0 });
    else if (e.key === "End") window.scrollTo({ top: wakeScrollable() });
    else if (steps[e.key]) window.scrollBy({ top: steps[e.key] * (window.innerHeight - document.querySelector(".nav").offsetHeight) });
    else return;
    e.preventDefault();
});

window.addEventListener("scroll", wakeLoop.wake, { passive: true });
new ResizeObserver(buildWake).observe(wakeTrack);
new ResizeObserver(wakeLoop.wake).observe(document.body);
wakeAt = wakeScrollable() ? Math.min(window.scrollY / wakeScrollable(), 1) : 0;
buildWake();
