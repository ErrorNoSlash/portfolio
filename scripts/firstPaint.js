/*runs before the page is drawn: https, preloader or transition, and the saved theme*/
if (location.protocol === "http:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
    location.replace("https://" + location.host + location.pathname + location.search + location.hash);
}

try {
    const html = document.documentElement;
    const pageUrl = new URL(location.href);
    const navigation = performance.getEntriesByType("navigation")[0];

    if (pageUrl.searchParams.get("via") === "curtain") {
        html.classList.add("is-arriving");
        pageUrl.searchParams.delete("via");
        history.replaceState(history.state, "", pageUrl.pathname + pageUrl.search + pageUrl.hash);
    }
    if (navigation && navigation.type === "back_forward") html.classList.add("has-loaded");
    if (window.name === "preloaderSeen" || sessionStorage.getItem("preloaderSeen")) html.classList.add("has-loaded");
    if (sessionStorage.getItem("pageTransition")) html.classList.add("is-arriving");
    if (localStorage.getItem("preloaderSeen")) html.classList.add("has-loaded");
} catch (error) { }

// only the pages with a cover can show the preloader
if (document.documentElement.hasAttribute("data-cover")) {
    const list = document.documentElement.classList;
    if (!list.contains("has-loaded") && !list.contains("is-arriving")) list.add("is-loading");
    if (list.contains("is-loading") || list.contains("is-arriving")) list.add("is-covered");
}

// where the ds logo stands in the squares of the page transition
function logoPlace(columns, rows) {
    const size = Math.max(Math.floor(Math.min(columns * 0.42 / 11, rows * 0.4 / 6)), 1);
    return { size: size, left: Math.round((columns - 11 * size) / 2), top: Math.round((rows - 6 * size) / 2) };
}

// the css draws the logo until pageTransition.js takes over
if (document.documentElement.classList.contains("is-arriving")) {
    const columns = Math.ceil(window.innerWidth / 16), rows = Math.ceil(window.innerHeight / 16);
    const logo = logoPlace(columns, rows), style = document.documentElement.style;
    style.setProperty("--logo-spot", `${logo.left / (columns - 11 * logo.size) * 100}% ${logo.top / (rows - 6 * logo.size) * 100}%`);
    style.setProperty("--logo-size", `${11 * logo.size / columns * 100}% ${6 * logo.size / rows * 100}%`);
}

document.documentElement.classList.add("can-theme");
try {
    if (localStorage.getItem("theme") === "light") {
        document.documentElement.dataset.theme = "light";
        const bar = document.querySelector('meta[name="theme-color"]');
        if (bar) bar.content = "#fafafa";
    }
} catch (error) { }

// iphones only show a pressed button when something listens for touches
document.addEventListener("touchstart", function () { }, { passive: true });
