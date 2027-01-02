/*the projects on the home page as bars that grow near the mouse*/
const magnet = document.querySelector("#magnet");
const magnetName = document.querySelector("#magnet-name");
const magnetAbout = document.querySelector("#magnet-about");
const magnetStack = document.querySelector("#magnet-stack");
const magnetGap = 10;
const magnetGrowth = 2.9;
const magnetOpened = 6.5;
const magnetEase = 0.2;
let openBar = null;

const bars = [...document.querySelectorAll(".work-row")].map(function (row) {
    const button = document.createElement("button");
    const picture = row.querySelector(".work-picture").cloneNode(true);
    const image = picture.querySelector("img");
    button.type = "button";
    button.className = "magnet-bar";
    button.setAttribute("aria-label", row.querySelector(".work-name").textContent);
    button.setAttribute("aria-pressed", "false");
    const label = document.createElement("span");
    label.className = "magnet-label";
    label.textContent = row.querySelector(".work-name").textContent;
    button.append(...picture.childNodes, label);
    magnet.append(button);
    return { row: row, button: button, image: image, size: 0, wanted: 0 };
});

// the bars always fill the whole width together
function layoutMagnet() {
    const room = magnet.clientWidth - (bars.length - 1) * magnetGap;
    const height = magnet.clientHeight;
    const shares = bars.map(function (bar) {
        const near = Math.min(bar.size, 1), more = Math.max(bar.size - 1, 0);
        return 1 + (magnetGrowth - 1) * near + (magnetOpened - magnetGrowth) * more;
    });
    const total = shares.reduce(function (sum, share) { return sum + share; }, 0);
    bars.forEach(function (bar, index) {
        const near = Math.min(bar.size, 1);
        bar.button.style.width = room * shares[index] / total + "px";
        bar.button.style.height = height * (0.84 + 0.16 * near) + "px";
        bar.button.style.setProperty("--near", near.toFixed(3));
        bar.button.style.setProperty("--open", Math.max(bar.size - 1, 0).toFixed(3));
    });
}

const magnetLoop = makeLoop(function (now, frames) {
    let isMoving = false;
    bars.forEach(function (bar) {
        const step = bar.wanted - bar.size;
        if (Math.abs(step) < 0.002) {
            bar.size = bar.wanted;
            return;
        }
        bar.size += step * glideStep(magnetEase, frames);
        isMoving = true;
    });
    layoutMagnet();
    return isMoving;
});

// puts the name and the story under the bars, or a hint when no project is picked
function nameProject(bar) {
    bars.forEach(function (other) { other.button.classList.toggle("is-named", other === bar); });
    if (!bar) {
        magnetName.textContent = `${bars.length} projecten`;
        magnetAbout.textContent = "Beweeg over een project om het te bekijken.";
        magnetStack.textContent = "klik om het te openen";
        return;
    }
    magnetName.textContent = bar.row.querySelector(".work-name").textContent;
    magnetAbout.textContent = bar.row.querySelector(".work-about").textContent;
    magnetStack.textContent = bar.row.querySelector(".work-stack").textContent;
}

// how big every bar wants to be with the mouse at x
function pullBars(x) {
    const slot = magnet.clientWidth / bars.length;
    let closest = bars[0];
    bars.forEach(function (bar, index) {
        const distance = Math.abs(x - (index + 0.5) * slot);
        const near = Math.max(0, 1 - distance / (slot * 1.9));
        bar.wanted = near * near * (3 - 2 * near);
        if (bar.wanted > closest.wanted) closest = bar;
    });
    if (closest.wanted > 0) nameProject(closest);
    magnetLoop.wake();
}

// all bars the same again
function restBars() {
    bars.forEach(function (bar) { bar.wanted = 0; });
    nameProject(null);
    magnetLoop.wake();
}

// makes one bar grow without a mouse
function pointAt(bar) {
    const middle = bars.indexOf(bar);
    bars.forEach(function (other, index) { other.wanted = [1, 0.35][Math.abs(index - middle)] || 0; });
    nameProject(bar);
    magnetLoop.wake();
}

// opens one bar and blurs the others
function openProject(bar) {
    openBar = bar;
    magnet.classList.toggle("has-open", Boolean(bar));
    bars.forEach(function (other) {
        const isOpen = other === bar;
        other.wanted = isOpen ? 2 : 0;
        other.button.classList.toggle("is-open", isOpen);
        other.button.setAttribute("aria-pressed", String(isOpen));
    });
    nameProject(bar);
    magnetLoop.wake();
}

onMouse(magnet, "pointermove", function (e) {
    if (!openBar) pullBars(e.clientX - magnet.getBoundingClientRect().left);
});

magnet.addEventListener("pointerleave", function () {
    if (!openBar) restBars();
});

bars.forEach(function (bar) {
    // the first click opens the bar, the second one goes to the project
    bar.button.addEventListener("click", function (e) {
        e.stopPropagation();
        if (openBar === bar) bar.row.click();
        else openProject(bar);
    });
    bar.button.addEventListener("focus", function () {
        if (openBar || !bar.button.matches(":focus-visible")) return;
        pointAt(bar);
        // with the name and the story under it
        magnet.parentElement.scrollIntoView({ block: "nearest" });
    });
    bar.button.addEventListener("blur", function () { if (!openBar) restBars(); });
});

document.addEventListener("click", function (e) {
    if (openBar && !e.target.closest(".work-row")) openProject(null);
});
document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && openBar) openProject(null);
});

nameProject(null);
new ResizeObserver(layoutMagnet).observe(magnet);

// the big pictures come once the page has opened; phones don't show the bars, so there they never do
const magnetObserver = new IntersectionObserver(function (entries) {
    if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
    magnetObserver.disconnect();
    bars.forEach(function (bar) {
        bar.image.src = bar.row.dataset.picture;
        bar.button.style.setProperty("--tall", `url("${new URL(bar.row.dataset.tall, location.href)}")`);
    });
}, { rootMargin: "100%" });
pageShown.then(function () { setTimeout(function () { magnetObserver.observe(magnet); }, 1500); });
