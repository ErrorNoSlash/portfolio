/*the name from edge to edge, letters get wider under the mouse and move a tiny bit without it*/
const nameArt = document.querySelector("#name-art");
const nameWords = ["DIAS", "STAS"];
const nameWidths = [62, 94, 125];
const nameGap = 0.055;
const nameWordSpace = 0.2;
const nameGlide = 0.09;
const nameWaveTime = 1500 * Math.PI * 2;
const nameWaveSteps = 48;
const nameWaveLag = 170; // the letters glide this far behind the wave
const nameLetters = [];

let nameRows = 1, nameWidth = 0, rowHeight = 0, nameFontSize = 0, capHeight = 0.7;
let nameMouseX = null, nameMouseY = 0;
let isNameInView = false;

nameWords.forEach(function (characters, word) {
    [...characters].forEach(function (character, index) {
        const box = document.createElementNS("http://www.w3.org/2000/svg", "svg"), text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.textContent = character;
        box.append(text);
        nameArt.append(box);
        nameLetters.push({ box: box, text: text, word: word, index: index, size: 0.4, wave: null });
    });
});

// how wide every letter is when narrow, normal and wide
function measureLetters() {
    nameLetters.forEach(function (letter) {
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
    stopWave();
    const box = nameArt.getBoundingClientRect();
    nameWidth = box.width;
    nameRows = window.innerWidth <= 760 ? 2 : 1;
    const gap = nameRows === 2 ? box.width * 0.02 : 0;
    rowHeight = (box.height - gap) / nameRows;
    nameFontSize = rowHeight / capHeight;
    nameLetters.forEach(function (letter) {
        letter.text.style.fontSize = nameFontSize + "px";
        letter.row = nameRows === 2 ? letter.word : 0;
        letter.place = nameRows === 2 ? letter.index : letter.word * 4 + letter.index;
        letter.bottom = letter.row === 0 ? rowHeight : box.height;
    });
    drawName();
    if (isNameInView) startWave();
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
function shareRows(sizeOf, place) {
    for (let row = 0; row < nameRows; row++) {
        const letters = nameLetters.filter(function (letter) { return letter.row === row; });
        const tuck = nameFontSize * nameGap;
        const space = nameRows === 1 ? nameFontSize * nameWordSpace : 0;
        const shares = letters.map(function (letter) { return letter.ink[1] * (0.55 + 1.1 * sizeOf(letter)); });
        const total = shares.reduce(function (sum, share) { return sum + share; }, 0);
        const room = nameWidth + tuck - space;
        let x = -tuck / 2;
        letters.forEach(function (letter, index) {
            const width = room * shares[index] / total;
            place(letter, x + (letter.word === 1 ? space : 0), width);
            x += width;
        });
    }
}

function letterPlace(letter, left, scale) {
    return `translate(${left.toFixed(2)}px, ${letter.bottom.toFixed(1)}px) scale(${scale.toFixed(4)}, 1)`;
}

function drawName() {
    shareRows(function (letter) { return letter.size; }, function (letter, left, width) {
        const fit = fitLetter(letter, width);
        letter.own = width / fit.scale;
        letter.text.style.fontStretch = fit.stretch.toFixed(1) + "%";
        letter.box.style.transform = letterPlace(letter, left, fit.scale);
    });
}

// how big a letter gets with the mouse or the wave at x
function sizeAt(letter, x, rest, more) {
    const count = nameRows === 1 ? 8 : 4;
    const distance = (x - (letter.place + 0.5) / count * nameWidth) / (nameWidth / count);
    return rest + Math.exp(-distance * distance) * more;
}

function waveSize(letter, time) {
    const x = nameWidth * (0.5 + 0.46 * Math.sin(time / nameWaveTime * Math.PI * 2));
    return sizeAt(letter, letter.row === 0 ? x : nameWidth - x, 0.32, 0.14);
}

// one round of the slow wave for the browser to play, so it costs the page nothing
function startWave() {
    if (isInsidePreview || nameLetters[0].wave) return;
    // 30 pictures a second are enough for a phone
    const easing = isTouchScreen() ? "steps(6)" : "linear";
    const frames = new Map(nameLetters.map(function (letter) { return [letter, []]; }));
    for (let step = 0; step <= nameWaveSteps; step++) {
        shareRows(function (letter) { return waveSize(letter, step / nameWaveSteps * nameWaveTime); }, function (letter, left, width) {
            frames.get(letter).push({ transform: letterPlace(letter, left, width / letter.own), easing: easing });
        });
    }
    const time = (performance.now() - nameWaveLag) % nameWaveTime;
    nameLetters.forEach(function (letter) {
        letter.wave = letter.box.animate(frames.get(letter), { duration: nameWaveTime, iterations: Infinity });
        letter.wave.currentTime = time;
    });
}

// the letters go on from where the wave left them
function stopWave() {
    if (!nameLetters[0].wave) return;
    const time = nameLetters[0].wave.currentTime;
    nameLetters.forEach(function (letter) {
        letter.size = waveSize(letter, time);
        letter.wave.cancel();
        letter.wave = null;
    });
}

// both words slide off while you scroll away
function leaveName(progress) {
    nameLetters.forEach(function (letter) {
        letter.box.style.translate = (letter.word === 0 ? -1 : 1) * progress * nameWidth * 0.55 + "px";
    });
}

// follows the mouse, and glides back into the wave after it
const nameLoop = makeLoop(function (now, frames) {
    if (document.documentElement.classList.contains("theme-switching")) return true;
    const isWaving = nameMouseX === null;
    const activeRow = nameRows === 1 || nameMouseY < rowHeight ? 0 : 1;
    let biggestStep = 0;
    nameLetters.forEach(function (letter) {
        const goal = isWaving ? waveSize(letter, now) : sizeAt(letter, letter.row === activeRow ? nameMouseX : nameWidth - nameMouseX, 0, 1);
        const step = (goal - letter.size) * glideStep(nameGlide, frames);
        letter.size += step;
        biggestStep = Math.max(biggestStep, Math.abs(step));
    });
    if (biggestStep > 0.0004) drawName();
    if (!isWaving || biggestStep > 0.004) return true;
    startWave();
    return false;
});

document.fonts.load("900 200px Archivo").then(function () {
    measureLetters();
    sizeName();
    new ResizeObserver(sizeName).observe(nameArt);
    watchView(nameArt, function (isInView) {
        isNameInView = isInView;
        nameLoop.stop();
        if (!isInView) stopWave();
        else if (nameMouseX === null) startWave();
        else nameLoop.wake();
    });
});

const nameTitle = nameArt.parentElement;
onMouse(nameTitle, "pointermove", function (e) {
    const box = nameArt.getBoundingClientRect();
    nameMouseX = e.clientX - box.left;
    nameMouseY = e.clientY - box.top;
    stopWave();
    nameLoop.wake();
});
nameTitle.addEventListener("pointerleave", function () { nameMouseX = null; });
