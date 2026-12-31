/*the name from edge to edge, letters get wider under the mouse and move a tiny bit without it*/
const nameArt = document.querySelector("#name-art");
const nameWords = ["DIAS", "STAS"];
const nameWidths = [62, 94, 125];
const nameGap = 0.055;
const nameWordSpace = 0.2;
const nameGlide = 0.09;
const nameLetters = [];

let nameRows = 1, nameWidth = 0, rowHeight = 0, nameFontSize = 0, capHeight = 0.7;
let nameMouseX = null, nameMouseY = 0;
let nameLeave = 0;
let drawnLeave = 0;
let isNameResting = false;

nameWords.forEach(function (characters, word) {
    [...characters].forEach(function (character, index) {
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.textContent = character;
        nameArt.append(text);
        nameLetters.push({ text: text, word: word, index: index, size: 0.4 });
    });
});

// how wide every letter is when narrow, normal and wide
function measureLetters() {
    nameLetters.forEach(function (letter) {
        letter.text.removeAttribute("transform");
        letter.text.style.fontSize = "200px";
        letter.ink = nameWidths.map(function (width) {
            letter.text.style.fontStretch = width + "%";
            return letter.text.getComputedTextLength() / 200;
        });
    });
    const context = document.createElement("canvas").getContext("2d");
    context.font = "900 200px Archivo";
    capHeight = context.measureText("I").actualBoundingBoxAscent / 200;
}

// fits the name to the screen, two rows on phones
function sizeName() {
    const box = nameArt.getBoundingClientRect();
    nameWidth = box.width;
    nameRows = window.innerWidth <= 760 ? 2 : 1;
    const gap = nameRows === 2 ? box.width * 0.02 : 0;
    rowHeight = (box.height - gap) / nameRows;
    nameFontSize = rowHeight / capHeight;
    nameArt.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    nameLetters.forEach(function (letter) {
        letter.text.style.fontSize = nameFontSize + "px";
        letter.row = nameRows === 2 ? letter.word : 0;
        letter.place = nameRows === 2 ? letter.index : letter.word * 4 + letter.index;
        letter.bottom = letter.row === 0 ? rowHeight : box.height;
    });
    drawName();
}

// the font width that makes a letter this wide
function fitLetter(letter, width) {
    const wanted = width / nameFontSize;
    const [narrow, middle, wide] = letter.ink;
    let stretch = 125;
    if (wanted <= narrow) stretch = 62;
    else if (wanted <= middle) stretch = 62 + 32 * (wanted - narrow) / (middle - narrow);
    else if (wanted <= wide) stretch = 94 + 31 * (wanted - middle) / (wide - middle);
    const own = wanted <= narrow ? narrow : Math.min(wanted, wide);
    return { stretch: stretch, scale: wanted / own };
}

// gives every letter its share of the row
function drawName() {
    for (let row = 0; row < nameRows; row++) {
        const letters = nameLetters.filter(function (letter) { return letter.row === row; });
        const tuck = nameFontSize * nameGap;
        const space = nameRows === 1 ? nameFontSize * nameWordSpace : 0;
        const shares = letters.map(function (letter) { return letter.ink[1] * (0.55 + 1.1 * letter.size); });
        const total = shares.reduce(function (sum, share) { return sum + share; }, 0);
        const room = nameWidth + tuck - space;
        let x = -tuck / 2;
        letters.forEach(function (letter, index) {
            const width = room * shares[index] / total;
            const fit = fitLetter(letter, width);
            const left = x + (letter.word === 1 ? space : 0) + (letter.word === 0 ? -1 : 1) * nameLeave * nameWidth * 0.55;
            letter.text.style.fontStretch = fit.stretch.toFixed(1) + "%";
            letter.text.setAttribute("transform", `translate(${left.toFixed(1)} ${letter.bottom.toFixed(1)}) scale(${fit.scale.toFixed(3)} 1)`);
            x += width;
        });
    }
}

// a small slow wave without a mouse, at half the frames but never under 30 a second
const nameLoop = makeLoop(function (now, frames) {
    if (document.documentElement.classList.contains("theme-switching")) return;
    isNameResting = nameMouseX === null && !isNameResting && frames < 1.1;
    if (isNameResting && nameLeave === drawnLeave) return;
    const x = nameMouseX === null ? nameWidth * (0.5 + 0.46 * Math.sin(now / 1500)) : nameMouseX;
    const activeRow = nameRows === 1 || nameMouseX === null || nameMouseY < rowHeight ? 0 : 1;
    const count = nameRows === 1 ? 8 : 4;
    const glide = glideStep(nameGlide, nameMouseX === null && frames < 1.1 ? frames * 2 : frames);
    let biggestStep = 0;
    nameLetters.forEach(function (letter) {
        const rest = (letter.place + 0.5) / count * nameWidth;
        const point = letter.row === activeRow ? x : nameWidth - x;
        const distance = (point - rest) / (nameWidth / count);
        const near = Math.exp(-distance * distance);
        const step = ((nameMouseX === null ? 0.32 + near * 0.14 : near) - letter.size) * glide;
        letter.size += step;
        biggestStep = Math.max(biggestStep, Math.abs(step));
    });
    if (biggestStep > 0.0004 || nameLeave !== drawnLeave) drawName();
    drawnLeave = nameLeave;
});

document.fonts.load("900 200px Archivo").then(function () {
    measureLetters();
    sizeName();
    new ResizeObserver(sizeName).observe(nameArt);
    if (isInsidePreview) return;
    watchView(nameArt, function (isInView) {
        if (isInView) nameLoop.wake();
        else nameLoop.stop();
    });
});

const nameTitle = nameArt.parentElement;
onMouse(nameTitle, "pointermove", function (e) {
    const box = nameArt.getBoundingClientRect();
    nameMouseX = e.clientX - box.left;
    nameMouseY = e.clientY - box.top;
});
nameTitle.addEventListener("pointerleave", function () { nameMouseX = null; });
