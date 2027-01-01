/*the live preview of the home page on the website page*/
const previewWindow = document.querySelector(".site-preview-window");
const previewFrame = previewWindow.querySelector("iframe");
const previewTabs = [...document.querySelectorAll(".site-preview-tabs [data-screen]")];
const previewPageWidth = 1440;
const previewStepTime = 4500;
const previewFadeTime = 300;

let previewScreenIndex = 0;
let previewTimer = null;
let previewFadeTimer = null;
let isPreviewLoaded = false;

// shrinks a 1440 px page to the window
function scalePreview() {
    const scale = previewWindow.clientWidth / previewPageWidth;
    previewFrame.style.width = `${previewPageWidth}px`;
    previewFrame.style.height = `${previewWindow.clientHeight / scale}px`;
    previewFrame.style.transform = `scale(${scale})`;
}

// marks the tab of the screen you see
function markPreviewTab(index) {
    previewScreenIndex = index;
    previewTabs.forEach(function (tab, tabIndex) {
        tab.classList.toggle("is-active", tabIndex === index);
    });
}

// scrolls the page inside
function jumpPreviewTo(screenId) {
    try {
        const screen = previewFrame.contentDocument.querySelector(`#${screenId}`);
        const page = previewFrame.contentWindow;
        const nav = parseFloat(page.getComputedStyle(page.document.documentElement).scrollPaddingTop);
        page.scrollTo({ top: screen.getBoundingClientRect().top + page.scrollY - nav, behavior: "instant" });
    } catch (error) {
        previewFrame.src = `../../index.html?via=curtain#${screenId}`;
    }
}

// fades to another screen
function showPreviewScreen(index) {
    markPreviewTab(index);
    if (!isPreviewLoaded) return;
    const screenId = previewTabs[index].dataset.screen;

    clearTimeout(previewFadeTimer);
    previewWindow.classList.add("is-switching");
    previewFadeTimer = setTimeout(function () {
        jumpPreviewTo(screenId);
        previewWindow.classList.remove("is-switching");
    }, previewFadeTime);
}

// the next screen every few seconds
function startPreviewTour() {
    clearInterval(previewTimer);
    previewTimer = setInterval(function () {
        showPreviewScreen((previewScreenIndex + 1) % previewTabs.length);
    }, previewStepTime);
}

previewTabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
        showPreviewScreen(index);
        isTourStopped = true;
        updatePreviewTour();
    });
});

["pointerenter", "pointerleave"].forEach(function (type) {
    onMouse(previewWindow.closest(".project-window"), type, function () {
        isPreviewHovered = type === "pointerenter";
        updatePreviewTour();
    });
});

new ResizeObserver(scalePreview).observe(previewWindow);

let isPreviewInView = false;
let isTourStopped = false;
let isPreviewHovered = false;
// the tour only runs while you can see it
function updatePreviewTour() {
    const shouldRun = !isTourStopped && !isPreviewHovered && isPreviewLoaded && isPreviewInView;
    if (shouldRun && previewTimer === null) startPreviewTour();
    if (!shouldRun && previewTimer !== null) {
        clearInterval(previewTimer);
        previewTimer = null;
    }
}

watchView(previewWindow, function (isInView) {
    isPreviewInView = isInView;
    updatePreviewTour();
});

markPreviewTab(0);
previewFrame.addEventListener("load", function () {
    if (isPreviewLoaded) return;
    isPreviewLoaded = true;
    updatePreviewTour();
});
