/*the drawing on top of a project page: four greys in a pattern, light glides over it and follows the mouse*/
const sceneFrame = document.querySelector(".pixel-scene");
const sceneImage = sceneFrame.querySelector("img");
const sceneCanvas = document.createElement("canvas");
const sceneContext = sceneCanvas.getContext("2d");
const scenePattern = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (step) { return (step + 0.5) / 16; });
const sceneReach = 0.16; // how far the light of the mouse reaches, as a part of the width
const sceneBuildTime = 1100;
const sceneStep = 45;

let sceneColumns = 0, sceneRows = 0, sceneLight = null, sceneOrder = null;
let scenePicture = null, scenePixels = null, sceneGreys = [];
let sceneTime = 0, sceneDrawn = 0, sceneBuilt = 0, isSceneShown = false;
const sceneMouse = { x: 0, y: 0, atX: 0, atY: 0, glow: 0, isInside: false };

// from dark to light, in light mode the darkest one is the colour of the text
function pickSceneGreys() {
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), style = getComputedStyle(sceneFrame);
    const isLight = document.documentElement.dataset.theme === "light";
    sceneGreys = [0, 0.2, 0.55, 1].map(function (amount) {
        probe.globalAlpha = 1;
        probe.fillStyle = isLight ? style.color : style.backgroundColor;
        probe.fillRect(0, 0, 1, 1);
        probe.globalAlpha = amount;
        probe.fillStyle = isLight ? style.backgroundColor : style.color;
        probe.fillRect(0, 0, 1, 1);
        const [red, green, blue] = probe.getImageData(0, 0, 1, 1).data;
        return ((255 << 24) | (blue << 16) | (green << 8) | red) >>> 0;
    });
}

// how light the drawing is at every pixel, cut to the shape of the frame
function readScene() {
    const width = sceneFrame.clientWidth, height = sceneFrame.clientHeight;
    if (!width || !height || !sceneImage.naturalWidth) return;
    const cell = Math.max(2, Math.round(width / 240));
    sceneColumns = sceneCanvas.width = Math.ceil(width / cell);
    sceneRows = sceneCanvas.height = Math.ceil(height / cell);
    const scale = Math.max(sceneColumns / sceneImage.naturalWidth, sceneRows / sceneImage.naturalHeight);
    const wide = sceneImage.naturalWidth * scale, high = sceneImage.naturalHeight * scale;
    sceneContext.drawImage(sceneImage, (sceneColumns - wide) / 2, (sceneRows - high) / 2, wide, high);
    const data = sceneContext.getImageData(0, 0, sceneColumns, sceneRows).data;
    sceneLight = new Float32Array(sceneColumns * sceneRows);
    sceneOrder = new Float32Array(sceneColumns * sceneRows);
    for (let index = 0; index < sceneLight.length; index++) {
        sceneLight[index] = data[index * 4] / 255 * 3;
        // blocks of four come in together
        const block = Math.floor(index % sceneColumns / 4) * 127.1 + Math.floor(Math.floor(index / sceneColumns) / 4) * 311.7;
        sceneOrder[index] = Math.abs(Math.sin(block) * 43758.5453) % 1;
    }
    scenePicture = sceneContext.createImageData(sceneColumns, sceneRows);
    scenePixels = new Uint32Array(scenePicture.data.buffer);
    drawScene();
}

function drawScene() {
    const reach = sceneReach * sceneColumns, way = sceneColumns + sceneRows + 160, band = sceneTime * 0.03 % way - 80;
    for (let y = 0; y < sceneRows; y++) {
        for (let x = 0; x < sceneColumns; x++) {
            const index = y * sceneColumns + x;
            let light = 0;
            if (sceneOrder[index] < sceneBuilt) {
                light = sceneLight[index];
                const glide = (x + y * 0.6 - band) / 26, dx = (x - sceneMouse.atX) / reach, dy = (y - sceneMouse.atY) / reach;
                if (glide > -2 && glide < 2) light += 0.42 * Math.exp(-glide * glide);
                if (sceneMouse.glow > 0.01) light += sceneMouse.glow * 1.1 * Math.exp(-(dx * dx + dy * dy)) * (0.35 + light / 3);
            }
            scenePixels[index] = sceneGreys[Math.max(0, Math.min(3, Math.floor(light + scenePattern[(y & 3) * 4 + (x & 3)])))];
        }
    }
    sceneContext.putImageData(scenePicture, 0, 0);
}

const sceneLoop = makeLoop(function (now, frames) {
    if (!scenePixels || !isSceneShown) return false;
    if (document.documentElement.classList.contains("theme-switching")) return;
    sceneTime += frames * 16.7;
    sceneBuilt = Math.min(sceneBuilt + frames * 16.7 / sceneBuildTime, 1.01);
    sceneMouse.glow += ((sceneMouse.isInside ? 1 : 0) - sceneMouse.glow) * glideStep(0.1, frames);
    sceneMouse.atX += (sceneMouse.x - sceneMouse.atX) * glideStep(0.16, frames);
    sceneMouse.atY += (sceneMouse.y - sceneMouse.atY) * glideStep(0.16, frames);
    if (now - sceneDrawn < sceneStep) return;
    sceneDrawn = now;
    drawScene();
});

onMouse(sceneFrame, "pointermove", function (e) {
    const box = sceneCanvas.getBoundingClientRect();
    sceneMouse.x = (e.clientX - box.left) / box.width * sceneColumns;
    sceneMouse.y = (e.clientY - box.top) / box.height * sceneRows;
    if (!sceneMouse.isInside) Object.assign(sceneMouse, { atX: sceneMouse.x, atY: sceneMouse.y, isInside: true });
});
sceneFrame.addEventListener("pointerleave", function () { sceneMouse.isInside = false; });

sceneCanvas.setAttribute("aria-hidden", "true");
pickSceneGreys();
sceneImage.decode().then(function () {
    sceneFrame.append(sceneCanvas);
    new ResizeObserver(readScene).observe(sceneFrame);
    window.addEventListener("themechange", function () {
        pickSceneGreys();
        if (scenePixels) drawScene();
    });
    watchView(sceneFrame, function (isInView) {
        if (isInView) sceneLoop.wake();
        else sceneLoop.stop();
    });
    return pageShown;
}).then(function () {
    isSceneShown = true;
    sceneLoop.wake();
}, function () { });
