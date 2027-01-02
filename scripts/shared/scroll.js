/*everything that moves while you scroll*/
const scrollGlide = 0.16;
const scrollEffects = [];
let glidingY = pagePlace.y;

const easeOut = function (value) { return 1 - Math.pow(1 - value, 3); };

// runs update from one height in the window to another
function onScrollThrough(element, from, to, update) {
    if (element) scrollEffects.push({ element: element, from: from, to: to, update: update, top: 0, last: -1 });
}

// the title gets narrower on its way out, but keeps its height
function holdTitle() {
    if (!pageTitle) return;
    pageTitle.style.minHeight = "";
    stretch(pageTitle, 125, 62, 0);
    pageTitle.style.minHeight = pageTitle.offsetHeight + "px";
}

// where everything stands on the page
function measureEffects() {
    holdTitle();
    scrollEffects.forEach(function (effect) {
        const moved = effect.element.style.transform;
        effect.element.style.transform = "";
        effect.top = effect.element.getBoundingClientRect().top + window.scrollY;
        effect.element.style.transform = moved;
        effect.last = -1;
    });
    glideLoop.wake();
}

const glideLoop = makeLoop(function (now, frames) {
    glidingY += (pagePlace.y - glidingY) * glideStep(scrollGlide, frames);
    if (Math.abs(pagePlace.y - glidingY) < 0.3) glidingY = pagePlace.y;

    const height = pagePlace.height;
    scrollEffects.forEach(function (effect) {
        const start = effect.top - height * effect.from;
        const end = Math.min(effect.top - height * effect.to, pagePlace.length);
        const progress = clamp((glidingY - start) / Math.max(end - start, 1));
        if (progress === effect.last) return;
        effect.last = progress;
        effect.update(progress, effect.element);
    });
    return glidingY !== pagePlace.y;
});

// puts every word in its own span
function splitText(element) {
    const parts = [];
    [...element.childNodes].forEach(function (node) {
        if (node.nodeType !== 3) {
            parts.push(node);
            return;
        }
        const pieces = document.createDocumentFragment();
        node.data.split(/(\s+)/).forEach(function (piece) {
            if (!piece) return;
            if (!piece.trim()) return pieces.append(" ");
            const span = document.createElement("span");
            span.textContent = piece;
            pieces.append(span);
            parts.push(span);
        });
        node.replaceWith(pieces);
    });
    return parts;
}

// lights the words up, a few at the same time
function lightWords(words, progress) {
    words.forEach(function (word, index) {
        word.style.opacity = 0.16 + 0.84 * clamp(progress * (words.length + 5) / 5 - index / 5);
    });
}

// the width of the letters, 62 to 125
function stretch(element, from, to, progress) {
    // half a percent is too small to see, every step makes the browser measure the text again
    const width = Math.round((from + (to - from) * progress) * 2) / 2 + "%";
    if (element.style.fontStretch !== width) element.style.fontStretch = width;
}

document.documentElement.classList.add("can-move");

const pageTitle = document.querySelector(".page-head:not(.is-alone) h1");
onScrollThrough(pageTitle, 0.22, -0.45, function (progress) { stretch(pageTitle, 125, 62, progress); });

onScrollThrough(document.querySelector(".hero"), 0.06, -0.8, function (progress) {
    leaveParticles(progress);
    leaveName(progress);
});

blockEdges.forEach(function (edge) {
    onScrollThrough(edge.section, 1, 0.3, function (progress) {
        edge.progress = progress;
        drawBlockEdge(edge);
    });
});

document.querySelectorAll(".band-head h2, .page-links .link-name").forEach(function (title) {
    onScrollThrough(title, 1, 0.45, function (progress) { stretch(title, 62, 125, easeOut(progress)); });
});

const story = document.querySelector(".about-story");
const words = story ? [...splitText(story.querySelector("h2")), ...splitText(story.querySelector("p"))] : [];
onScrollThrough(story, 0.92, 0.36, function (progress) { lightWords(words, progress); });

onceInView(document.querySelectorAll(".rise"), 0.08, function (element, index) {
    element.style.setProperty("--rise-delay", Math.min(index * 60, 240) + "ms");
    element.classList.add("is-in");
});

window.addEventListener("scroll", glideLoop.wake, { passive: true });
new ResizeObserver(measureEffects).observe(document.body);
document.fonts.ready.then(measureEffects);
