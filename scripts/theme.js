/*the light and dark toggle in the nav*/
const themeButtons = document.querySelectorAll(".theme-toggle");
let themeWarn = null;

// says what a click does
function labelThemeButtons() {
    const light = document.documentElement.dataset.theme === "light";
    themeButtons.forEach(function (button) {
        const text = light ? button.dataset.titleDark : button.dataset.titleLight;
        button.setAttribute("aria-label", text);
        button.title = text;
        button.setAttribute("aria-pressed", String(light));
        button.setAttribute("aria-haspopup", light ? "false" : "dialog");
    });
}

const themeRevealTime = 600;

// the address bar on phones
function colorBrowserBar(theme) {
    const bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.content = theme === "light" ? "#fafafa" : "#040507";
}

// sets and remembers the theme
function setTheme(theme, barLater) {
    const html = document.documentElement;
    if (theme === "light") html.dataset.theme = "light";
    else delete html.dataset.theme;
    if (!barLater) colorBrowserBar(theme);
    try {
        if (theme === "light") localStorage.setItem("theme", "light");
        else localStorage.removeItem("theme");
    } catch (error) { }
    labelThemeButtons();
    window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: theme } }));
}

// nothing else moves during a switch
function startThemeSwitch() {
    document.documentElement.classList.add("theme-switching");
}
function endThemeSwitch() {
    const html = document.documentElement;
    ["--reveal-x", "--reveal-y", "--reveal-radius", "--reveal-time"].forEach(function (name) { html.style.removeProperty(name); });
    html.classList.remove("theme-switching");
}

// when the circle has grown to a part of its size
function revealMomentFor(part) {
    const curveText = getComputedStyle(document.documentElement).getPropertyValue("--ease-out");
    const curve = (curveText.match(/[\d.]+/g) || [0.2, 0.8, 0.2, 1]).map(Number);
    for (let step = 0; step <= 100; step++) {
        const t = step / 100;
        const time = 3 * (1 - t) * (1 - t) * t * curve[0] + 3 * (1 - t) * t * t * curve[2] + t * t * t;
        const grown = 3 * (1 - t) * (1 - t) * t * curve[1] + 3 * (1 - t) * t * t * curve[3] + t * t * t;
        if (grown >= part) return time * themeRevealTime;
    }
    return themeRevealTime;
}

// the new colours grow out of the toggle as a circle
function switchTheme(theme, button) {
    if (!document.startViewTransition) {
        startThemeSwitch();
        setTheme(theme);
        afterTwoFrames(endThemeSwitch);
        return;
    }
    const html = document.documentElement;
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const width = window.innerWidth;
    const height = Math.max(window.innerHeight, screen.height || 0);
    const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));

    const transition = document.startViewTransition(function () {
        html.style.setProperty("--reveal-x", x + "px");
        html.style.setProperty("--reveal-y", y + "px");
        html.style.setProperty("--reveal-radius", radius + "px");
        html.style.setProperty("--reveal-time", themeRevealTime + "ms");
        startThemeSwitch();
        setTheme(theme, true);
    });
    const topCovered = Math.hypot(Math.max(x, width - x), y) / radius;
    transition.ready.then(function () {
        setTimeout(function () { colorBrowserBar(theme); }, revealMomentFor(topCovered));
    }, function () { colorBrowserBar(theme); });
    transition.finished.finally(endThemeSwitch);
}

function afterTwoFrames(callback) {
    requestAnimationFrame(function () { requestAnimationFrame(callback); });
}

// asks first, the site is made for dark
function openThemeWarn(button) {
    themeWarn = themeWarn || makeCard("theme", "dialog", button.dataset.warnHead, button.dataset.warnBody, [
        cardAnswer(button.dataset.warnYes, function () { hideCard(themeWarn, true, true); switchTheme("light", button); }),
        cardAnswer(button.dataset.warnNo, function () { hideCard(themeWarn, true); }, true)
    ]);
    const box = button.getBoundingClientRect();
    themeWarn.style.top = Math.round(box.bottom + 10) + "px";
    themeWarn.style.right = Math.max(12, Math.round(window.innerWidth - box.right)) + "px";
    showCard(themeWarn, button);
}

themeButtons.forEach(function (button) {
    button.addEventListener("click", function (e) {
        e.stopPropagation();
        if (document.documentElement.dataset.theme === "light") {
            switchTheme("dark", button);
        } else if (!hideCard(themeWarn)) {
            openThemeWarn(button);
        }
    });
});

document.addEventListener("click", function (e) {
    if (themeWarn && !themeWarn.contains(e.target)) hideCard(themeWarn);
});
window.addEventListener("scroll", function () { hideCard(themeWarn); }, { passive: true });

// follows the other tabs
window.addEventListener("storage", function (e) {
    if (e.key !== "theme") return;
    startThemeSwitch();
    setTheme(e.newValue === "light" ? "light" : "dark");
    afterTwoFrames(endThemeSwitch);
});

labelThemeButtons();
