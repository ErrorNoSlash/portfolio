/*the last screen opens with led rows of its own title that are wiped away*/
const appearSection = document.querySelector(".night-scene");
const appearTitle = appearSection.querySelector("h2");
const appearWait = 750;
const appearWipe = 520;
const appearStep = 45;
const appearMost = 22; // rows at most, for the long section on phones

// from the title to the bottom of the section
function placeCover(cover) {
    cover.style.top = appearTitle.getBoundingClientRect().top - appearSection.getBoundingClientRect().top + "px";
}

// the first row only hides what stands next to the title, the others share the rest
function buildAppearRows() {
    const height = Math.max(Math.round(appearTitle.offsetHeight * 1.12), 40);
    const rowHeight = Math.max(height * 0.55, appearSection.offsetHeight / appearMost);
    const cover = document.createElement("div");
    cover.className = "appear";
    cover.setAttribute("aria-hidden", "true");
    placeCover(cover);
    appearSection.append(cover);
    const count = Math.max(Math.round((cover.offsetHeight - height) / rowHeight), 1);
    for (let index = 0; index <= count; index++) cover.append(document.createElement("div"));
    cover.firstChild.style.flex = "none";
    cover.firstChild.style.height = height + "px";
    [...cover.children].slice(1).forEach(function (row, index) { makeTicker(row, appearTitle.textContent, index % 2 ? "right" : "left", rowHeight * (2.6 + index % 3 * 0.9)); });
    return cover;
}

// the rows are wiped away in turn
function playAppear(cover) {
    const rows = [...cover.children];
    rows.forEach(function (row, index) {
        const direction = index % 2 === 0 ? -1 : 1;
        row.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: direction < 0 ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)" }],
            { duration: appearWipe, delay: appearWait + index * appearStep, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "both" });
    });
    setTimeout(function () { cover.remove(); }, appearWait + rows.length * appearStep + appearWipe);
}

// once per visit
if (!isInsidePreview) {
    let cover = null;
    // built one screen early, so the section is never seen without it
    const buildObserver = new IntersectionObserver(function (entries) {
        if (!entries[entries.length - 1].isIntersecting) return;
        buildObserver.disconnect();
        cover = buildAppearRows();
        new ResizeObserver(function () { placeCover(cover); }).observe(appearSection);
        appearObserver.observe(appearSection);
    }, { rootMargin: "100% 0px" });
    const appearObserver = new IntersectionObserver(function (entries) {
        const entry = entries[entries.length - 1];
        if (entry.intersectionRect.height < Math.min(entry.boundingClientRect.height, window.innerHeight) * 0.55) return;
        appearObserver.disconnect();
        playAppear(cover);
    }, { threshold: Array.from({ length: 21 }, function (nothing, index) { return index / 20; }) });
    document.fonts.ready.then(function () { buildObserver.observe(appearSection); });
    // someone with a keyboard does not have to wait
    appearSection.addEventListener("focusin", function () {
        buildObserver.disconnect();
        appearObserver.disconnect();
        if (cover) cover.remove();
    });
}
