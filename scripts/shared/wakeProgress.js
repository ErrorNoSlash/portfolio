/*the progress bar in the nav, bars spring up as you scroll and you can drag it*/
const wakeStep = 7;
const wakeRise = 1.6;
const wakeFall = 6.5;

const wakeBars = [];
const wakeEnergy = [];
let wakeAt = 0;
let wakeOn = -1; // how many bars are filled
let wakeWidth = 0;
let wakeSpeed = 0;
let wakeTime = performance.now();
let isWakeDragging = false;

const wake = document.createElement("div");
wake.className = "nav-wake";
wake.innerHTML = `<div class="wake-track" role="slider" tabindex="0" aria-label="Hoe ver je op de pagina bent" aria-valuemin="0" aria-valuemax="100"></div><span class="wake-number" aria-hidden="true"></span>`;
document.querySelector(".nav-prompt").after(wake);
const wakeTrack = wake.querySelector(".wake-track");
const wakeNumber = wake.querySelector(".wake-number");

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
    wake.classList.toggle("is-still", pagePlace.length < 2);

    const at = pagePlace.length - pagePlace.y <= 2 ? 1 : Math.max(pagePlace.y / pagePlace.length, 0);
    const now = performance.now();
    const passed = Math.abs(at - wakeAt) * wakeWidth;
    const time = clamp(now - wakeTime, 8, 50) / 1000;
    wakeSpeed = wakeSpeed * 0.5 + passed / time * 0.5;
    wakeTime = now;

    const last = wakeBars.length - 1;
    const from = Math.round(wakeAt * last);
    const to = Math.round(at * last);
    wakeAt = at;

    const percent = Math.round(at * 100);
    if (wakeNumber.textContent !== String(percent)) {
        wakeNumber.textContent = percent;
        wakeTrack.setAttribute("aria-valuenow", percent);
        wakeTrack.setAttribute("aria-valuetext", percent + "%");
    }

    const on = at > 0 ? to + 1 : 0;
    if (on === wakeOn) return false;
    wakeOn = on;
    wakeBars.forEach(function (bar, index) { bar.classList.toggle("is-on", index < on); });
    const push = 1 - Math.exp(-wakeSpeed / 350);
    for (let index = Math.min(from, to); index <= Math.max(from, to); index++) {
        wakeEnergy[index] = Math.max(wakeEnergy[index], push);
    }
    settleLoop.wake();
    return false;
});

// as many bars as fit
function buildWake() {
    wakeWidth = wakeTrack.offsetWidth;
    const count = Math.max(Math.floor((wakeWidth + 4) / wakeStep), 2);
    while (wakeBars.length < count) {
        const bar = document.createElement("span");
        wakeTrack.append(bar);
        wakeBars.push(bar);
        wakeEnergy.push(0);
    }
    while (wakeBars.length > count) {
        wakeBars.pop().remove();
        wakeEnergy.pop();
    }
    wakeOn = -1;
    wakeLoop.wake();
}

// the page follows the mouse
function dragWake(e) {
    const box = wakeTrack.getBoundingClientRect();
    const at = clamp((e.clientX - box.left) / box.width);
    window.scrollTo({ top: at * pagePlace.length, behavior: "instant" });
}

function stopWake() {
    isWakeDragging = false;
}

wakeTrack.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    e.preventDefault();
    wakeTrack.setPointerCapture(e.pointerId);
    isWakeDragging = true;
    dragWake(e);
});
wakeTrack.addEventListener("pointermove", function (e) { if (isWakeDragging) dragWake(e); });
wakeTrack.addEventListener("pointerup", stopWake);
wakeTrack.addEventListener("pointercancel", stopWake);

function scrollPageTo(top) {
    if (pageScroll) pageScroll.scrollTo(top);
    else window.scrollTo({ top: top, behavior: "smooth" });
}

wakeTrack.addEventListener("keydown", function (e) {
    const steps = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 };
    if (e.key === "Home") scrollPageTo(0);
    else if (e.key === "End") scrollPageTo(pagePlace.length);
    else if (steps[e.key]) window.scrollBy({ top: steps[e.key] * (window.innerHeight - document.querySelector(".nav").offsetHeight) });
    else return;
    e.preventDefault();
});

window.addEventListener("scroll", wakeLoop.wake, { passive: true });
new ResizeObserver(buildWake).observe(wakeTrack);
new ResizeObserver(wakeLoop.wake).observe(document.body);
wakeAt = pagePlace.length ? Math.min(pagePlace.y / pagePlace.length, 1) : 0;
buildWake();
