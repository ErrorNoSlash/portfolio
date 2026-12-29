/*the last screen opens with rows of its own title that are wiped away*/
const appearSection = document.querySelector("#contact");
const appearTitle = appearSection.querySelector("h2");
const appearDrift = 700;
const appearWipe = 520;
const appearStep = 55;

// the first row lies exactly on the title
function buildAppearRows() {
    const box = appearSection.getBoundingClientRect();
    const title = appearTitle.getBoundingClientRect();
    const height = Math.max(Math.round(appearTitle.offsetHeight * 1.12), 40);
    const cover = document.createElement("div");
    cover.className = "appear";
    cover.setAttribute("aria-hidden", "true");
    cover.style.top = title.top - box.top + "px";
    for (let index = 0; index * height < box.height - (title.top - box.top); index++) {
        const row = document.createElement("div");
        row.style.height = height + "px";
        const line = document.createElement("span");
        line.style.fontSize = getComputedStyle(appearTitle).fontSize;
        line.textContent = (appearTitle.textContent + "\u00a0\u00a0").repeat(6);
        row.append(line);
        cover.append(row);
    }
    appearSection.append(cover);
    return cover;
}

// the rows drift apart and are wiped away in turn
function playAppear(cover) {
    const rows = [...cover.children];
    rows.forEach(function (row, index) {
        const direction = index % 2 === 0 ? -1 : 1;
        const distance = 40 + (index % 3) * 50;
        row.firstChild.animate([{ transform: `translateX(${direction * -20 - 120}px)` }, { transform: `translateX(${direction * distance - 120}px)` }],
            { duration: appearDrift + appearWipe, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "both" });
        row.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: direction < 0 ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)" }],
            { duration: appearWipe, delay: appearDrift * 0.65 + index * appearStep, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "both" });
    });
    setTimeout(function () { cover.remove(); }, appearDrift * 0.65 + rows.length * appearStep + appearWipe);
}

// once per visit
if (!isInsidePreview) {
    let cover = null;
    const appearObserver = new IntersectionObserver(function (entries) {
        const entry = entries[entries.length - 1];
        if (!entry.isIntersecting) return;
        cover = cover || buildAppearRows();
        if (entry.intersectionRatio < 0.55) return;
        appearObserver.disconnect();
        playAppear(cover);
    }, { threshold: [0, 0.55, 0.7] });
    document.fonts.ready.then(function () { appearObserver.observe(appearSection); });
    // someone with a keyboard does not have to wait
    appearSection.addEventListener("focusin", function () {
        appearObserver.disconnect();
        if (cover) cover.remove();
    });
}
