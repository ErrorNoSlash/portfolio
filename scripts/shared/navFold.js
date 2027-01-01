/*on phones the nav folds into its progress bar while you scroll down*/
const foldNav = document.querySelector(".nav");
const foldAfter = 24; // pixels down
const openAfter = 12; // pixels up
let foldLastY = pagePlace.y;
let foldTurnY = pagePlace.y;
let foldLength = 0;
let foldHeight = 0;

// a small wave runs through the bars once they lie flat
function waveBars() {
    wakeBars.forEach(function (bar, index) {
        bar.animate([{ transform: "none" }, { transform: "scaleY(1.9)" }, { transform: "none" }], { duration: 280, delay: index * 7, easing: "ease-in-out" });
    });
}

function setFolded(isFolded) {
    foldNav.classList.toggle("is-folded", isFolded);
}

// the progress bar needs to know how much room the cells beside it take
function measureFold() {
    const tabs = foldNav.querySelector(".nav-tabs");
    foldHeight = foldNav.offsetHeight;
    foldNav.style.setProperty("--wake-left", foldNav.querySelector(".nav-logo").offsetWidth + "px");
    foldNav.style.setProperty("--wake-right", foldNav.clientWidth - tabs.offsetLeft + "px");
}

const foldLoop = makeLoop(function () {
    // phones scroll a bit past the ends
    const length = pagePlace.length;
    const y = clamp(pagePlace.y, 0, length);
    // a page that got shorter at its end is not a scroll up
    if (length < foldLength && y === length) foldLastY = foldTurnY = y;
    foldLength = length;
    if ((y - foldLastY) * (foldLastY - foldTurnY) < 0) foldTurnY = foldLastY;
    foldLastY = y;
    if (y < foldHeight || foldTurnY - y > openAfter) setFolded(false);
    else if (y - foldTurnY > foldAfter && !document.body.classList.contains("popup-open")) setFolded(true);
    return false;
});

window.addEventListener("scroll", foldLoop.wake, { passive: true });
foldNav.addEventListener("focusin", function () { setFolded(false); });
foldNav.addEventListener("click", function () { setFolded(false); });
wake.addEventListener("transitionend", function (e) {
    if (e.target === wake && e.propertyName === "height" && foldNav.classList.contains("is-folded")) waveBars();
});
new ResizeObserver(measureFold).observe(foldNav);
document.fonts.ready.then(measureFold);
