/*the last screen: an eclipse over the sea in pixels, the water moves and stirs under the mouse*/
const nightCanvas = document.querySelector(".footer-night");
const nightContext = nightCanvas.getContext("2d");
const nightFooter = nightCanvas.parentElement;
const nightHead = nightFooter.querySelector(".band-head");
const nightWave = 1.1; // how many times a second the water comes back to the same place
const nightRipple = 4; // how far a row of water slides in front, in pixels
const nightWaveStep = 2 * Math.cos(0.15);
const nightSeed = 7;
const nightDither = [0.125, 0.625, 0.875, 0.375];
// how light the bands of the sky and the water are, from top to bottom
const skyBands = [[0, 0.35], [0.05, 0.75], [0.11, 1.05], [0.14, 1.75], [0.2, 2.05], [0.25, 1.7], [0.29, 1.95], [0.33, 1.55], [0.37, 1.1], [0.41, 1.1], [0.45, 1.75], [0.5, 2], [0.53, 1.55], [0.56, 1.05], [0.6, 0.6]];
const waterBands = [[0, 1.4], [0.08, 1.85], [0.2, 1.55], [0.45, 1.15], [0.7, 1.25], [1, 1.35]];
// where there are more clouds: how many, at what height, how thick the band is
const cloudBands = [[0.2, 0.41, 0.05], [0.12, 0.145, 0.015], [0.1, 0.49, 0.012], [0.08, 0.06, 0.02]];

let nightColumns = 0, nightRows = 0, waterStart = 0;
let waterSource = null, waterImage = null, waterPixels = null;
let nightMouse = 0.5, nightStir = 0, isNightHovered = false, nightPress = 0, isNightPressed = false, nightTime = 0;

// always the same random number for the same place
function placeNoise(x, y, seed) {
    let value = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
    value = Math.imul(value ^ (value >>> 13), 1274126177);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

function softNoise(x, y, seed) {
    const left = Math.floor(x), top = Math.floor(y), dx = x - left, dy = y - top;
    const u = dx * dx * (3 - 2 * dx), v = dy * dy * (3 - 2 * dy);
    const a = placeNoise(left, top, seed), b = placeNoise(left + 1, top, seed), c = placeNoise(left, top + 1, seed), d = placeNoise(left + 1, top + 1, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function cloudNoise(x, y, seed) {
    return 0.5 * softNoise(x, y, seed) + 0.3 * softNoise(x * 2, y * 2, seed + 1) + 0.2 * softNoise(x * 4, y * 4, seed + 2);
}

function bandAt(bands, place) {
    const next = bands.findIndex(function (band) { return place <= band[0]; });
    if (next < 0) return bands[bands.length - 1][1];
    if (next === 0) return bands[0][1];
    const [from, before] = bands[next - 1], [to, after] = bands[next];
    return before + (after - before) * (place - from) / (to - from);
}

// how much of the text colour is in every grey, from dark to light
const nightGreys = [0, 0.022, 0.045, 0.075, 0.115, 0.16, 0.215, 0.29, 0.38, 0.5];

// one of the greys, with a pattern between two of them
function shadeOf(light, x, y) {
    return clamp(Math.floor(light * 3 + nightDither[(x & 1) + ((y & 1) << 1)]), 0, nightGreys.length - 1);
}

// colours between the background and the text of the footer
function nightColors(amounts) {
    const style = getComputedStyle(nightFooter);
    return mixPixels(style.backgroundColor, style.color, amounts);
}

// draws everything once, only the water changes after that
function paintNight() {
    // as big as in a picture of 240 rows, so the pixels stay easy to see
    const cell = Math.max(3, Math.round(nightCanvas.clientHeight / 240));
    nightColumns = Math.ceil(nightCanvas.clientWidth / cell);
    nightRows = Math.ceil(nightCanvas.clientHeight / cell);
    if (!nightColumns || !nightRows) return;
    nightCanvas.width = nightColumns;
    nightCanvas.height = nightRows;
    const picture = nightContext.createImageData(nightColumns, nightRows), pixels = new Uint32Array(picture.data.buffer);
    const greys = nightColors(nightGreys), [empty, middle, light, dim, bright] = nightColors([0, 0.2, 0.5, 0.68, 1]);
    const scale = 200 / nightRows, headEnd = (nightHead.getBoundingClientRect().bottom - nightCanvas.getBoundingClientRect().top) / cell;
    // the moon hangs high, just under the words
    const radius = Math.min(0.165 * nightRows, 0.36 * nightColumns);
    const moonX = nightColumns / 2, moonY = headEnd + radius + 0.025 * nightRows;
    // the door in the moon and the clock in its reflection stand in the right place
    nightFooter.style.setProperty("--moon-x", moonX * cell + "px");
    nightFooter.style.setProperty("--moon-y", moonY * cell + "px");
    nightFooter.style.setProperty("--moon-size", radius * 2 * cell + "px");
    const horizon = clamp((moonY + radius) / nightRows + 0.1, 0.64, 0.8);
    const reflectionY = (horizon + 0.05) * nightRows + radius * 1.08;
    nightFooter.style.setProperty("--water-top", (reflectionY - radius * 1.08) * cell + "px");
    const horizonTop = Math.round((horizon - 0.025) * nightRows), stretch = 0.61 / horizon;
    waterStart = Math.round((horizon + 0.022) * nightRows);

    // how many more clouds a row has
    function cloudsIn(y) {
        const height = y / nightRows * stretch;
        return cloudBands.reduce(function (sum, [amount, middleAt, thick]) { return sum + amount * Math.exp(-Math.pow((height - middleAt) / thick, 2)); }, 0);
    }

    function cloudAt(x, y, more) { return cloudNoise(x * scale * 0.03, y * scale * 0.16, nightSeed + 3) - 0.702 + more; }

    // the cloud one pixel higher, for its lit edge
    const above = cloudsIn(-1), cloudAbove = Array.from({ length: nightColumns }, function (nothing, x) { return cloudAt(x, -1, above); });
    for (let y = 0; y < waterStart; y++) {
        const band = bandAt(skyBands, y / nightRows * stretch), more = cloudsIn(y);
        for (let x = 0; x < nightColumns; x++) {
            const side = Math.max(0, 14 - Math.min(x, nightColumns - 1 - x) * scale);
            const hill = side ? (side * 0.3 + placeNoise(Math.floor(x * scale / 2), 3, nightSeed) * 1.2) / scale : 0;
            let color = empty;
            if (y < horizonTop - hill) {
                const cloud = cloudAt(x, y, more), isUnder = cloudAbove[x] <= 0;
                cloudAbove[x] = cloud;
                const dx = x + 0.5 - moonX, dy = y + 0.5 - moonY, distance = Math.hypot(dx, dy);
                // the moon lights the sky and the edges of the clouds around it
                const glow = Math.exp(-Math.max(0, distance - radius) / (radius * 0.85));
                let shine = band + (cloudNoise(x * scale * 0.02, y * scale * 0.2, nightSeed) - 0.5) * 1.7 + glow * 0.75;
                if (cloud > 0) shine = isUnder ? 2.1 + glow * 0.8 : 1.35 - cloud * 13 + glow * 0.45;
                color = greys[shadeOf(shine, x, y)];
                if (distance <= radius) {
                    const angle = Math.atan2(dy, dx), degrees = angle * 180 / Math.PI;
                    const thick = 1 + 1.5 * Math.max(0, Math.cos(angle + 1.745));
                    const isGap = (degrees > 4 && degrees < 50) || (degrees > 140 && degrees < 158);
                    // the edges of the clouds go on over it, as loose dots
                    color = (cloud > 0) === isUnder && (x & 1) === 0 ? middle : empty;
                    if (distance > radius - thick && !isGap) color = (thick > 1.6 && distance < radius - thick + 1) || (dy / distance > 0.5 && placeNoise(x, y, nightSeed + 21) < 0.4) ? dim : bright;
                }
            }
            pixels[y * nightColumns + x] = color;
        }
    }

    // stars, never over the moon, one of them a small cross
    function addStar(x, y, color) {
        const column = Math.round(x), row = Math.round(y);
        if (column < 0 || row < 0 || column >= nightColumns || row >= horizonTop || Math.hypot(column + 0.5 - moonX, row + 0.5 - moonY) <= radius + 1) return;
        pixels[row * nightColumns + column] = color;
    }
    const crossX = moonX - 0.3 * nightRows, crossY = 0.3 * nightRows;
    addStar(moonX + 0.36 * nightRows, 0.27 * nightRows, bright);
    [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function ([x, y]) { addStar(crossX + x, crossY + y, light); });
    for (let index = 0; index < 8; index++) addStar(placeNoise(index, 1, nightSeed) * nightColumns, placeNoise(index, 2, nightSeed) * 0.3 * nightRows, index % 3 ? middle : light);

    const rows = nightRows - waterStart;
    waterSource = new Uint32Array(rows * nightColumns);
    for (let row = 0; row < rows; row++) {
        const y = waterStart + row, band = bandAt(waterBands, row / Math.max(1, rows - 1)), offset = Math.floor(placeNoise(y, 1, nightSeed) * 4);
        for (let x = 0; x < nightColumns; x++) {
            const ex = (x + 0.5 - moonX) / radius, ey = (y + 0.5 - reflectionY) / (radius * 1.08), edge = Math.hypot(ex, ey);
            let shine = band + (softNoise(x * scale * 0.07, y + 0.5, nightSeed + 5) - 0.5) * 1.9 - (row & 1 ? 0.45 : 0);
            // a road of moonlight, wider towards you
            const road = (x + 0.5 - moonX) / (radius * (1.5 + 0.9 * row / rows));
            shine += 0.7 * Math.exp(-road * road);
            if (edge > 1 && edge < 1.6) shine += 0.6 * (1 - (edge - 1) / 0.6) * (ey > -0.3 ? 1 : 0.4);
            let color = greys[shadeOf(shine, x, y)];
            if (edge < 1.02) {
                // the ring in the water, in short dashes
                const down = ey / Math.max(0.001, edge), inside = 1.02 - edge, deepness = 0.18 * (down < 0 ? 1 + 0.75 * down : 1 + 0.6 * down);
                const chance = (down < 0 ? 0.45 + 0.25 * down : 0.45 + 0.21 * down) * (ex > 0 ? 0.75 : 1) * (1 - 0.6 * inside / deepness);
                const dash = Math.floor((x + offset) / Math.max(1, Math.round(4 * (down < 0 ? 1 + 0.75 * down : 1))));
                color = empty;
                if (inside < deepness && placeNoise(dash, y, nightSeed + 9) < chance) color = placeNoise(dash, y, nightSeed + 11) < 0.25 ? dim : bright;
            }
            waterSource[row * nightColumns + x] = color;
        }
    }
    nightContext.putImageData(picture, 0, 0);
    waterImage = nightContext.createImageData(nightColumns, rows);
    waterPixels = new Uint32Array(waterImage.data.buffer);
    drawWater();
}

// every row of the water slides a few whole pixels
function drawWater() {
    const rows = nightRows - waterStart, turn = nightTime * nightWave * Math.PI * 2, mouse = nightMouse * nightColumns, width = 0.12 * nightColumns;
    for (let row = 0; row < rows; row++) {
        const y = waterStart + row, size = nightRipple * (0.4 + 0.6 * row / rows);
        const slide = size * (Math.sin(y * 2.4 + turn) + 0.5 * Math.sin(y * 1.1 - 2 * turn + 1.3)), start = y * 0.7 - 3 * turn;
        // a wave along the row: every next point follows from the two before it, much cheaper than a sine each
        let before = Math.sin(start - 0.15), here = Math.sin(start);
        for (let x = 0; x < nightColumns; x++) {
            let shift = slide + size * 0.4 * here;
            const next = nightWaveStep * here - before;
            before = here;
            here = next;
            if (nightStir > 0.01) shift *= 1 + 3 * nightStir * (1 + 0.8 * nightPress) * Math.exp(-Math.pow((x - mouse) / width, 2));
            waterPixels[row * nightColumns + x] = waterSource[row * nightColumns + clamp(x - Math.round(shift), 0, nightColumns - 1)];
        }
    }
    nightContext.putImageData(waterImage, 0, waterStart);
}

let lastNight = 0;
// thirty times a second is enough for pixels this big
const nightLoop = makeLoop(function (now) {
    if (now - lastNight < 30) return;
    if (!waterPixels || document.documentElement.classList.contains("theme-switching")) return;
    const time = Math.min(now - lastNight, 100), step = glideStep(0.08, time / 16.7);
    nightStir += ((isNightHovered ? 1 : 0) - nightStir) * step;
    nightPress += ((isNightPressed ? 1 : 0) - nightPress) * step;
    nightTime += time / 1000;
    lastNight = now;
    drawWater();
});

// it is far down, so it waits until the astronaut stands
let isNightWatched = false;
function watchNight() {
    if (isNightWatched) return;
    isNightWatched = true;
    new ResizeObserver(paintNight).observe(nightCanvas);
    window.addEventListener("themechange", paintNight);
}
pageShown.then(function () { setTimeout(whenQuiet, 2000, watchNight); });
watchView(nightCanvas, function (isInView) {
    if (isInView) watchNight();
    nightFooter.classList.toggle("is-awake", isInView);
    if (isInView) nightLoop.wake();
    else nightLoop.stop();
});
onMouse(nightFooter, "pointermove", function (e) {
    isNightHovered = true;
    nightMouse = (e.clientX - nightCanvas.getBoundingClientRect().left) / nightCanvas.clientWidth;
});
nightFooter.addEventListener("pointerleave", function () { isNightHovered = false; });
onMouse(nightFooter, "pointerdown", function () { isNightPressed = true; });
window.addEventListener("pointerup", function () { isNightPressed = false; });
