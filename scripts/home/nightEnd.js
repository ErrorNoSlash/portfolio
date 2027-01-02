/*the last screen: once you are there it shrinks into a frame by itself, the night comes up and the footer shows*/
const nightSection = document.querySelector("#contact");
const nightTitle = nightSection.querySelector("h2");
let isNight = false, nightTimer = null;

function setNight(isComing) {
    isNight = isComing;
    nightSection.classList.toggle("is-night", isComing);
}

// the first time it waits until the led rows are wiped away
function closeNight(isClosed) {
    if (isNight === isClosed && nightTimer === null) return;
    clearTimeout(nightTimer);
    nightTimer = null;
    if (!isClosed) return setNight(false);
    nightTimer = setTimeout(function () {
        nightTimer = null;
        // these measure the page, after the change that takes much longer
        titleWave.wave();
        sign(nightSection.querySelector(".signature"));
        setNight(true);
    }, nightSection.querySelector(".appear") ? appearWait + 350 : 150);
}

const titleWave = makeThinTitle(nightTitle);

// open again when the section is almost gone
new IntersectionObserver(function (entries) {
    const entry = entries[entries.length - 1], part = entry.intersectionRect.height / Math.min(entry.boundingClientRect.height, window.innerHeight);
    if (part > 0.8 && !isNight && nightTimer === null) closeNight(true);
    else if (part < 0.35 && (isNight || nightTimer !== null)) closeNight(false);
}, { threshold: Array.from({ length: 21 }, function (nothing, index) { return index / 20; }) }).observe(nightSection);
