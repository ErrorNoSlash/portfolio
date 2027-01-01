/*words that melt into the next one, the list is in data-words*/
const morphTime = 900;
const morphHold = 2600;

function startMelting(mark, order) {
    const words = mark.dataset.words.split(",").map(function (word) { return word.trim(); });
    const spoken = document.createElement("span"), stage = document.createElement("span");
    let index = 0, timer = null, shown = makeWord(words[0]);
    spoken.className = "sr-only";
    spoken.textContent = words.join(", ");
    stage.className = "morph-stage";
    stage.setAttribute("aria-hidden", "true");
    stage.append(shown);
    mark.replaceChildren(spoken, stage);

    function makeWord(text) {
        const word = document.createElement("span");
        word.className = "morph-word";
        word.textContent = text;
        return word;
    }

    // the old word melts away while the next one comes together
    function showNext() {
        const old = shown, from = stage.offsetWidth;
        index = (index + 1) % words.length;
        shown = makeWord(words[index]);
        old.classList.add("is-old");
        stage.append(shown);
        stage.classList.add("is-melting");
        const timing = { duration: morphTime, easing: "ease-in-out", fill: "both" };
        stage.animate([{ width: from + "px" }, { width: shown.offsetWidth + "px" }], { duration: morphTime, easing: "cubic-bezier(0.6, 0, 0.2, 1)" });
        old.animate([{ opacity: 1, filter: "blur(0)", transform: "none" }, { opacity: 0, filter: "blur(0.35em)", transform: "scale(1.15)" }], timing);
        shown.animate([{ opacity: 0, filter: "blur(0.35em)", transform: "scale(0.85)" }, { opacity: 1, filter: "blur(0)", transform: "none" }], timing).onfinish = function (e) {
            e.target.cancel();
            old.remove();
            stage.classList.remove("is-melting");
        };
        timer = setTimeout(showNext, morphTime + morphHold);
    }

    watchView(mark, function (isInView) {
        clearTimeout(timer);
        if (isInView) timer = setTimeout(showNext, morphHold + order * (morphTime + morphHold) / 2);
    });
}

document.querySelectorAll("[data-words]").forEach(startMelting);
