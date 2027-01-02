/*the letters of a big title get thin one by one, every letter keeps its place*/
const thinWeight = 400;
const thinStep = 30;
const thinTime = 700;

function makeThinTitle(title) {
    let text = title.textContent;
    let letters = [], timer = null;

    // where every letter stands, before anything changes; the page can be zoomed while you leave the galaxy
    function letterWidths() {
        const range = document.createRange(), style = getComputedStyle(title);
        const em = parseFloat(style.fontSize) * title.getBoundingClientRect().width / parseFloat(style.width);
        return [...text].map(function (letter, index) {
            range.setStart(title.firstChild, index);
            range.setEnd(title.firstChild, index + 1);
            return range.getBoundingClientRect().width / em;
        });
    }

    // every letter once more, to measure it
    function probeLetters(weight) {
        return [...text].map(function (letter) {
            const probe = document.createElement("span");
            probe.className = "letter-probe";
            probe.style.fontWeight = weight;
            probe.textContent = letter;
            return probe;
        });
    }

    // how much wider a thin letter has to be to fill the place of a thick one, all in one go
    function thinScales() {
        const thick = probeLetters(""), thin = probeLetters(thinWeight);
        title.append(...thick, ...thin);
        const scales = thick.map(function (probe, index) { return probe.getBoundingClientRect().width / thin[index].getBoundingClientRect().width; });
        [...thick, ...thin].forEach(function (probe) { probe.remove(); });
        return scales;
    }

    function split() {
        const widths = letterWidths(), scales = thinScales(), pieces = document.createDocumentFragment();
        let word = null;
        [...text].forEach(function (letter, index) {
            if (letter === " ") {
                word = null;
                return pieces.append(" ");
            }
            if (!word) {
                word = document.createElement("span");
                word.className = "title-word";
                pieces.append(word);
            }
            const place = document.createElement("span"), ink = document.createElement("span");
            place.className = "title-letter";
            place.style.width = widths[index].toFixed(4) + "em";
            ink.textContent = letter;
            ink.style.setProperty("--fit", scales[index].toFixed(4));
            place.append(ink);
            word.append(place);
            letters.push(ink);
        });
        title.setAttribute("aria-label", text);
        title.replaceChildren(pieces);
    }

    // back to plain text
    function join() {
        clearTimeout(timer);
        if (!letters.length) return;
        letters = [];
        title.classList.remove("is-thin");
        title.removeAttribute("aria-label");
        title.textContent = text;
    }

    // in a random order under the mouse, from left to right as a wave
    function thin(isWave) {
        if (title.querySelector(".build-cover")) return;
        clearTimeout(timer);
        if (!letters.length) split();
        const order = letters.map(function (letter, index) { return [isWave ? index : Math.random(), index]; }).sort(function (a, b) { return a[0] - b[0]; });
        order.forEach(function (pair, turn) { letters[pair[1]].style.transitionDelay = turn * (isWave ? thinStep * 1.8 : thinStep) + "ms"; });
        title.getBoundingClientRect();
        title.classList.add("is-thin");
    }

    function thick() {
        title.classList.remove("is-thin");
        clearTimeout(timer);
        timer = setTimeout(join, thinTime + text.length * thinStep * 1.8 + 50);
    }

    // on every move, or it stays gone after scrolling with the mouse on it
    onMouse(title, "pointermove", function () { if (!title.classList.contains("is-thin")) thin(false); });
    onMouse(title, "pointerleave", thick);
    onNewWidth(join);
    return {
        join: join,
        // other words, for a clock
        write: function (words) {
            join();
            title.textContent = text = words;
        },
        wave: function () {
            thin(true);
            setTimeout(function () { if (!title.matches(":hover")) thick(); }, thinTime * 0.75);
        }
    };
}

// scrolling changes the width of these titles
document.querySelectorAll(".page-head h1, .band-head h2:not(#contact h2)").forEach(function (title) {
    window.addEventListener("scroll", makeThinTitle(title).join, { passive: true });
});
