/*a project page while you scroll: the story and the steps light up word by word, a big number counts along*/
const storyBand = document.querySelector(".story");
const stepList = document.querySelector(".steps");
const stepItems = [...stepList.children];
const stepCount = document.createElement("div");
const stepProgress = stepItems.map(function () { return 0; });

// lights the words up, a few at the same time
function lightWords(words, progress) {
    words.forEach(function (word, index) {
        word.style.opacity = 0.16 + 0.84 * clamp(progress * (words.length + 5) / 5 - index / 5);
    });
}

const storyWords = splitText(storyBand.querySelector("p"));
onScrollThrough(storyBand, 0.55, -0.6, function (progress) { lightWords(storyWords, progress); });

document.querySelectorAll(".features li").forEach(function (line) {
    const lineWords = splitText(line);
    onScrollThrough(line, 0.85, 0.5, function (progress) { lightWords(lineWords, progress); });
});

// one column with every number, it rolls to the step you are at
stepCount.className = "step-count";
stepCount.setAttribute("aria-hidden", "true");
const stepReel = document.createElement("div");
stepItems.forEach(function (item, index) {
    const number = document.createElement("span");
    number.textContent = "0" + (index + 1);
    stepReel.append(number);
});
stepCount.append(stepReel);
document.querySelector(".steps-side").append(stepCount);

stepItems.forEach(function (item, index) {
    const itemWords = [item.querySelector("h3"), ...splitText(item.querySelector("p"))];
    onScrollThrough(item, 0.8, 0.35, function (progress) {
        lightWords(itemWords, progress);
        stepProgress[index] = progress;
        const now = stepProgress.reduce(function (last, amount, place) { return amount > 0.35 ? place : last; }, 0);
        stepReel.style.setProperty("--step", now);
    });
});

document.querySelectorAll(".details > div").forEach(function (part) {
    const partWords = splitText(part.querySelector("p"));
    onScrollThrough(part, 0.9, 0.55, function (progress) { lightWords(partWords, progress); });
});

// the way back goes to where you came from: the projects on the home page or the list
if (new RegExp("/(index\\.html)?(#.*)?$").test(document.referrer) && !document.referrer.includes("/pages/")) {
    document.querySelectorAll(".is-back").forEach(function (link) { link.href = "../../index.html#projecten"; });
}

measureEffects();
