/*the squares that cover the page when you go to another one, with the ds logo in the middle*/
const pageTransition = document.querySelector("#page-transition");
const coverContext = pageTransition.getContext("2d");
const htmlElement = document.documentElement;
const storageKey = "pageTransition";
const coverTime = 620;
const uncoverTime = 900;
const maximumWaitTime = 600;
const pixelSize = 16;
const pixelNoise = 0.2;

const pixelSheet = document.createElement("canvas");
const pixelContext = pixelSheet.getContext("2d");
let pixelMoments = [];

const logoRows = ["1111...1111", "11.11.11...", "11..1.1111.", "11..1..1111", "11..1....11", "1111..1111."];
let coverLoop = null;
let isLeaving = false;
let tellPageShown = null;
const pageShown = new Promise(function (resolve) { tellPageShown = resolve; });

// makes the canvas as sharp as the screen
function sizeCover() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(window.innerWidth * ratio), height = Math.round(window.innerHeight * ratio);
    if (pageTransition.width !== width || pageTransition.height !== height) {
        pageTransition.width = width;
        pageTransition.height = height;
    }
    return { width: width, height: height };
}

// one moment of the squares, from the bottom up
function drawPixels(amount, isLeavingPage, ink, light) {
    const size = sizeCover();
    const columns = Math.ceil(window.innerWidth / pixelSize), rows = Math.ceil(window.innerHeight / pixelSize);
    if (pixelSheet.width !== columns || pixelSheet.height !== rows || !pixelMoments.length) {
        pixelSheet.width = columns;
        pixelSheet.height = rows;
        pixelMoments = Array.from({ length: columns * rows }, function (nothing, index) {
            const height = 1 - Math.floor(index / columns) / Math.max(rows - 1, 1);
            return height * (1 - pixelNoise) + Math.random() * pixelNoise;
        });
    }
    const logo = logoPlace(columns, rows);
    const moment = easeInOut(amount);
    const picture = pixelContext.createImageData(columns, rows);
    pixelMoments.forEach(function (own, index) {
        const isPassed = moment >= 1 || own < moment;
        if (isPassed !== isLeavingPage) return;
        const column = Math.floor((index % columns - logo.left) / logo.size), row = Math.floor((Math.floor(index / columns) - logo.top) / logo.size);
        picture.data.set(logoRows[row] && logoRows[row][column] === "1" ? light : ink, index * 4);
    });
    pixelContext.putImageData(picture, 0, 0);

    coverContext.globalAlpha = 1;
    coverContext.clearRect(0, 0, size.width, size.height);
    coverContext.imageSmoothingEnabled = false;
    coverContext.drawImage(pixelSheet, 0, 0, size.width, size.height);
}

// a colour from the stylesheet as four numbers
function pixelColor(name) {
    const spot = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    spot.fillStyle = coverColor(name);
    spot.fillRect(0, 0, 1, 1);
    return spot.getImageData(0, 0, 1, 1).data;
}

// a colour from the stylesheet
function coverColor(name) {
    return getComputedStyle(htmlElement).getPropertyValue(name).trim();
}

// plays one cover at a time
function playCover(time, draw, done) {
    if (coverLoop) coverLoop.stop();
    coverLoop = playFor(time, draw, done);
}

// takes the cover away
function uncoverPage(draw) {
    draw(0);
    pageTransition.classList.add("is-covering");
    htmlElement.classList.remove("is-arriving", "is-loading");
    playCover(uncoverTime, draw, function () { pageTransition.classList.remove("is-covering"); });
    setTimeout(showPage, uncoverTime * 0.35);
}

// tells the other scripts that the page can be seen
function showPage() {
    htmlElement.classList.remove("is-covered");
    tellPageShown();
}

// covers the page, then opens the next one
function goToPage(url) {
    if (isLeaving) return;
    isLeaving = true;
    try {
        sessionStorage.setItem(storageKey, "true");
    } catch (error) { }

    const nextUrl = new URL(url);
    nextUrl.searchParams.set("via", "curtain");
    const ink = pixelColor("--cover"), light = pixelColor("--foreground");
    drawPixels(0, true, ink, light);
    pageTransition.classList.add("is-covering");
    playCover(coverTime, function (amount) { drawPixels(amount, true, ink, light); }, function () {
        window.location.href = nextUrl.href;
    });
}

// only links to another page of this site
document.addEventListener("click", function (e) {
    const link = e.target.closest("a[href]");
    if (!link || e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (link.target === "_blank" || link.hasAttribute("download")) return;

    const url = new URL(link.href);
    if (url.protocol !== location.protocol || url.origin !== location.origin) return;
    if (url.pathname === location.pathname) return;

    e.preventDefault();
    goToPage(url.href);
});

// back button: the page must not still be covered
window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    isLeaving = false;
    if (coverLoop) coverLoop.stop();
    pageTransition.classList.remove("is-covering");
    try {
        sessionStorage.removeItem(storageKey);
    } catch (error) { }
});

// coming from another page: open once the fonts are ready
if (htmlElement.classList.contains("is-arriving")) {
    try {
        sessionStorage.removeItem(storageKey);
    } catch (error) { }
    const ink = pixelColor("--cover"), light = pixelColor("--foreground");
    drawPixels(0, false, ink, light);
    let isOpened = false;
    const open = function () {
        if (isOpened) return;
        isOpened = true;
        uncoverPage(function (amount) { drawPixels(amount, false, ink, light); });
    };
    document.fonts.ready.then(open);
    setTimeout(open, maximumWaitTime);
} else if (!htmlElement.classList.contains("is-loading")) {
    showPage();
}
