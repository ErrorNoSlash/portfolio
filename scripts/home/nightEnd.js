/*the last screen: once you are there it shrinks into a frame by itself, the night comes up and the footer shows*/
const nightSection = document.querySelector("#contact");
const nightTitle = nightSection.querySelector("h2");
const nightCloseTime = 1300;
let nightAmount = 0, nightGoal = 0, nightCloseTimer = null;

const closeLoop = makeLoop(function (now, frames) {
    const step = frames * 16.7 / nightCloseTime;
    nightAmount = nightGoal > nightAmount ? Math.min(nightAmount + step, 1) : Math.max(nightAmount - step * 2, 0);
    nightSection.style.setProperty("--shrink", easeInOut(clamp(nightAmount / 0.75)).toFixed(4));
    nightSection.style.setProperty("--night", easeInOut(clamp((nightAmount - 0.35) / 0.65)).toFixed(4));
    return nightAmount !== nightGoal;
});

// the first time it waits until the led rows are wiped away
function closeNight(isClosed) {
    if (Boolean(nightGoal) === isClosed && nightCloseTimer === null) return;
    clearTimeout(nightCloseTimer);
    nightCloseTimer = null;
    if (!isClosed) {
        nightGoal = 0;
        return closeLoop.wake();
    }
    nightCloseTimer = setTimeout(function () {
        nightCloseTimer = null;
        nightGoal = 1;
        closeLoop.wake();
        titleWave.wave();
        sign(nightSection.querySelector(".signature"));
    }, nightSection.querySelector(".appear") ? appearWait + 350 : 150);
}

const titleWave = makeThinTitle(nightTitle);

// open again when the section is almost gone
new IntersectionObserver(function (entries) {
    const entry = entries[entries.length - 1], part = entry.intersectionRect.height / Math.min(entry.boundingClientRect.height, window.innerHeight);
    if (part > 0.8 && !nightGoal && nightCloseTimer === null) closeNight(true);
    else if (part < 0.35 && (nightGoal || nightCloseTimer !== null)) closeNight(false);
}, { threshold: Array.from({ length: 21 }, function (nothing, index) { return index / 20; }) }).observe(nightSection);
