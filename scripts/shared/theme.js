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
        button.setAttribute("aria-haspopup", light ? "false" : "dialog");
    });
}

// the address bar on phones
function colorBrowserBar(theme) {
    const bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.content = theme === "light" ? "#fafafa" : "#040507";
}

// sets and remembers the theme
function setTheme(theme) {
    const html = document.documentElement;
    if (theme === "light") html.dataset.theme = "light";
    else delete html.dataset.theme;
    try {
        if (theme === "light") localStorage.setItem("theme", "light");
        else localStorage.removeItem("theme");
    } catch (error) { }
    labelThemeButtons();
    window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: theme } }));
}

// the new colours grow out of the toggle
function switchTheme(theme, button) {
    revealTheme(button, function () { setTheme(theme); }, function () { colorBrowserBar(theme); });
}

// asks first, the site is made for dark
function openThemeWarn(button) {
    if (!themeWarn) {
        themeWarn = makeCard("theme", "dialog", button.dataset.warnHead, button.dataset.warnBody, [
            cardAnswer(button.dataset.warnYes, function () { hideCard(themeWarn, true, true); switchTheme("light", button); }),
            cardAnswer(button.dataset.warnNo, function () { hideCard(themeWarn, true); }, true)
        ]);
        themeWarn.growing = makeGrowing(button, themeWarn);
    }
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
    // at once when a new page comes, or it stands on top of the cover
    if (themeWarn && !themeWarn.contains(e.target)) hideCard(themeWarn, false, isLeaving);
});
window.addEventListener("scroll", function () { hideCard(themeWarn); }, { passive: true });

// follows the other tabs
window.addEventListener("storage", function (e) {
    if (e.key !== "theme") return;
    const theme = e.newValue === "light" ? "light" : "dark";
    switchAtOnce(function () { setTheme(theme); });
    colorBrowserBar(theme);
});

labelThemeButtons();
