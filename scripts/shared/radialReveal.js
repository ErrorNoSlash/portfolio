/*a circle opens in a button where the mouse comes in*/
const revealTargets = ".button, .pill, .tab, .nav-tabs a, .theme-toggle, .window-chip, .window-reload, .mail-copy, .mail-client, .star-button";
const revealTime = 450;

// puts the circle under the mouse and works out its size
function anchorReveal(element, e) {
    const box = element.getBoundingClientRect();
    const x = e.clientX - box.left, y = e.clientY - box.top;
    element.classList.add("reveal-still");
    element.style.setProperty("--reveal-at", `${x}px ${y}px`);
    element.style.setProperty("--reveal-size", Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) + 4 + "px");
    void getComputedStyle(element, "::after").clipPath;
    element.classList.remove("reveal-still");
}

["pointerover", "pointerout"].forEach(function (type) {
    document.addEventListener(type, function (e) {
        const element = e.pointerType === "mouse" && e.target.closest && e.target.closest(revealTargets);
        if (!element || element.contains(e.relatedTarget)) return;
        if (type === "pointerover") {
            if (!element.revealClosing || performance.now() - element.revealClosing > revealTime) anchorReveal(element, e);
            element.revealOpened = performance.now();
            element.classList.add("is-revealed");
        } else {
            if (performance.now() - element.revealOpened > revealTime) anchorReveal(element, e);
            element.revealClosing = performance.now();
            element.classList.remove("is-revealed");
        }
    });
});
