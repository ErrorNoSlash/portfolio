/*the astronaut on the landing page, made of thousands of blocks*/
const particleCanvas = document.querySelector("#particles");
const particleContext = particleCanvas.getContext("2d");
// the flag waves on its own: a strip of pictures that the browser plays
const flagBoard = document.createElement("div");
const flagCanvas = document.createElement("canvas");
const flagContext = flagCanvas.getContext("2d");
const flagPictures = 32; // the same number as in the css
const flagTime = 260 * Math.PI * 2;
const heroFoot = document.querySelector(".hero-foot");
const particleReach = 95;
const particleForce = 9;
const particleReturn = 0.93;
const particleArriveTime = 1500;
// the head, the top of the moon and the flag in the picture, 0 to 1
const pictureHead = 0.362;
const pictureMoon = 0.592;
const pictureFlag = { left: 0.338, right: 0.418, top: 0.418, bottom: 0.482 };

let particleTotal = 0;
let homeX, homeY, awayX, awayY, sizes, seeds, waves;
let startX, startY;
let particleWidth = 0, particleHeight = 0;
let particleSharp = 1, particleRatio = 0;
let particleStart = 0;
let particlesApart = isInsidePreview ? 0 : 1, particlesLeave = 0;
let particleMouse = null, mouseGlideX = 0, mouseGlideY = 0, mouseSpeed = 0;
let particlesAwake = 0;
let flagBox = null, flagParticles = [], isFlagAlone = false;

const astronaut = new Image();

// the box around the flag and every particle in it
function measureFlag(gap) {
    const flag = [...waves.keys()].filter(function (index) { return waves[index] > 0; });
    const xs = flag.map(function (index) { return homeX[index]; }), ys = flag.map(function (index) { return homeY[index]; });
    const left = Math.floor(Math.min(...xs) - gap / 2), top = Math.floor(Math.min(...ys) - gap / 2) - 3;
    flagBox = flag.length ? { left: left, top: top, width: Math.ceil(Math.max(...xs) + gap / 2 - left), height: Math.ceil(Math.max(...ys) + gap / 2 - top) + 3 } : null;
    flagParticles = flagBox ? [...homeX.keys()].filter(function (index) {
        return Math.abs(homeX[index] - left - flagBox.width / 2) < flagBox.width / 2 + gap && Math.abs(homeY[index] - top - flagBox.height / 2) < flagBox.height / 2 + gap;
    }) : [];
}

// one round of the wind, all pictures under each other
function drawFlag(ratio) {
    const { left, top, width, height } = flagBox;
    flagBoard.style.cssText = `inset: ${top}px auto auto ${left}px; width: ${width}px; height: ${height}px`;
    flagCanvas.width = Math.round(width * ratio);
    flagCanvas.height = Math.round(height * ratio) * flagPictures;
    flagContext.fillStyle = "#fff";
    for (let picture = 0; picture < flagPictures; picture++) {
        flagContext.setTransform(ratio, 0, 0, ratio, -left * ratio, picture * flagCanvas.height / flagPictures - top * ratio);
        flagParticles.forEach(function (index) {
            const size = sizes[index];
            flagContext.fillRect(homeX[index] - size / 2, homeY[index] + waveOf(index, picture / flagPictures * flagTime) - size / 2, size, size);
        });
    }
}

// the flag gets its own place once everything else stands still
function moveFlag(isAlone, now) {
    isFlagAlone = isAlone && Boolean(flagBox);
    flagBoard.hidden = !isFlagAlone;
    if (!isFlagAlone) return;
    flagCanvas.style.animationDelay = -(now % flagTime) + "ms";
    particleContext.clearRect(flagBox.left, flagBox.top, flagBox.width, flagBox.height);
}

// how far the wind moves a particle of the flag
function waveOf(index, now) {
    return waves[index] ? Math.sin(now / flagTime * Math.PI * 2 + waves[index] * 5) * 2.6 * waves[index] : 0;
}

// makes a particle for every spot of the picture that is light enough
function buildParticles() {
    const width = particleCanvas.clientWidth, height = particleCanvas.clientHeight;
    if (!astronaut.naturalWidth || !width || !height) return;
    const isPhone = width <= 760;
    const gap = Math.max(isPhone ? 4 : 6, Math.round(width / 250));
    let side = Math.max(width, height * 0.95), moon = height * 0.71;
    // on phones he stands under the buttons
    if (isPhone) {
        const under = heroFoot.offsetTop + heroFoot.offsetHeight + 14, tall = pictureMoon - pictureHead;
        side = clamp((height * 0.86 - under) / tall, width, side);
        moon = Math.max(height * 0.86, under + side * tall);
    }
    const left = width / 2 - side * 0.5;
    const top = moon - side * pictureMoon;
    const columns = Math.ceil(width / gap), rows = Math.ceil(height / gap);

    const sample = document.createElement("canvas");
    sample.width = columns;
    sample.height = rows;
    const context = sample.getContext("2d", { willReadFrequently: true });
    context.imageSmoothingQuality = "high";
    context.drawImage(astronaut, left / gap, top / gap, side / gap, side / gap);
    let pixels;
    try {
        pixels = context.getImageData(0, 0, columns, rows).data;
    } catch (error) {
        return;
    }

    const found = [];
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            const index = (row * columns + column) * 4;
            const light = clamp((pixels[index] - 46) / 125) * pixels[index + 3] / 255;
            if (light < 0.06) continue;
            const x = (column + 0.5) * gap, y = (row + 0.5) * gap;
            const u = (x - left) / side, v = (y - top) / side;
            const depth = Math.max(0, (v - pictureMoon - 0.01) * side / (height - (top + pictureMoon * side)));
            const isGround = depth > 0;
            const size = gap * (0.2 + 0.68 * light) * (isGround ? 0.78 - 0.42 * Math.min(depth, 1) : 1);
            const isFlag = u > pictureFlag.left && u < pictureFlag.right && v > pictureFlag.top && v < pictureFlag.bottom;
            found.push([x, y, Math.max(size, 1), isFlag ? (pictureFlag.right - u) / (pictureFlag.right - pictureFlag.left) : 0]);
        }
    }

    particleTotal = found.length;
    homeX = Float32Array.from(found, function (spot) { return spot[0]; });
    homeY = Float32Array.from(found, function (spot) { return spot[1]; });
    sizes = Float32Array.from(found, function (spot) { return spot[2]; });
    waves = Float32Array.from(found, function (spot) { return spot[3]; });
    seeds = Float32Array.from(found, Math.random);
    awayX = new Float32Array(particleTotal);
    awayY = new Float32Array(particleTotal);
    startX = Float32Array.from(found, function () { return Math.random() * width; });
    startY = Float32Array.from(found, function () { return Math.random() * height; });
    particleWidth = width;
    particleHeight = height;
    measureFlag(gap);

    // half the pixels of a very sharp phone, the blocks look the same
    const sharp = window.devicePixelRatio || 1, ratio = sharp > 2 ? sharp / 2 : sharp;
    particleSharp = ratio;
    sharpenParticles(ratio);
    if (flagBox) drawFlag(ratio);
    moveFlag(false);
    particlesAwake = 1;
    drawParticles(0, 1);
    if (!isInsidePreview) particleLoop.wake();
}

// how many pixels the picture has
function sharpenParticles(ratio) {
    const width = Math.round(particleWidth * ratio), height = Math.round(particleHeight * ratio);
    if (ratio === particleRatio && particleCanvas.width === width && particleCanvas.height === height) return;
    particleRatio = ratio;
    particleCanvas.width = width;
    particleCanvas.height = height;
    particleContext.setTransform(ratio, 0, 0, ratio, 0, 0);
}

// one frame of all the particles
function drawParticles(now, frames) {
    // on phones less sharp while they fly, that keeps the scroll smooth
    sharpenParticles(particlesLeave > 0 && isTouchScreen() ? 1 : particleSharp);
    particleContext.clearRect(0, 0, particleWidth, particleHeight);
    particleContext.fillStyle = "#fff";
    const reach = particleReach * Math.max(1, particleWidth / 1440);
    const leave = particlesLeave * particlesLeave;
    const back = Math.pow(particleReturn, frames);
    const pull = glideStep(0.09, frames);
    let furthest = 0;
    for (let index = 0; index < particleTotal; index++) {
        const seed = seeds[index];
        let x = homeX[index], y = homeY[index] + waveOf(index, now);

        if (particlesApart > 0) {
            const own = clamp((1 - particlesApart) * 1.6 - seed * 0.6);
            const far = Math.pow(1 - own, 3);
            x += (startX[index] - x) * far;
            y += (startY[index] - y) * far;
        }

        if (particleMouse) {
            const dx = x - mouseGlideX, dy = y - mouseGlideY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance > 0 && distance < reach) {
                const push = (1 - distance / reach) * mouseSpeed * particleForce * 0.05 * (0.4 + seed) * frames;
                const room = (reach - distance) * (0.5 + seed * 0.7);
                awayX[index] += dx / distance * push + (dx / distance * room - awayX[index]) * pull;
                awayY[index] += dy / distance * push + (dy / distance * room - awayY[index]) * pull;
            }
        }
        x += awayX[index];
        y += awayY[index];
        awayX[index] *= back;
        awayY[index] *= back;
        furthest = Math.max(furthest, Math.abs(awayX[index]), Math.abs(awayY[index]));

        if (leave > 0) {
            if (seed < leave * 1.3 - 0.25) continue;
            x += (seed - 0.5) * leave * particleWidth * 0.8;
            y -= leave * particleHeight * (0.1 + ((seed * 7) % 1) * 0.6);
        }
        const size = sizes[index];
        particleContext.fillRect(x - size / 2, y - size / 2, size, size);
    }
    particlesAwake = furthest > 0.2 ? 1 : 0;
}

// they blow away while you scroll
function leaveParticles(progress) {
    particlesLeave = progress;
    particleLoop.wake();
}

const particleLoop = makeLoop(function (now, frames) {
    if (!particleTotal) return false;
    if (htmlElement.classList.contains("theme-switching")) return true;
    if (particlesApart > 0) {
        if (htmlElement.classList.contains("is-covered")) return true; // nobody sees them yet
        particleStart = particleStart || now;
        particlesApart = clamp(1 - (now - particleStart) / particleArriveTime);
    }
    if (particleMouse) {
        mouseGlideX += (particleMouse.x - mouseGlideX) * glideStep(0.3, frames);
        mouseGlideY += (particleMouse.y - mouseGlideY) * glideStep(0.3, frames);
    }
    mouseSpeed *= Math.pow(0.88, frames);
    if (isFlagAlone) moveFlag(false);
    drawParticles(now, frames);
    if (particlesApart > 0 || particleMouse || particlesAwake) return true;
    moveFlag(particlesLeave === 0, now);
    return false;
});

flagBoard.className = "hero-particles hero-flag";
flagBoard.hidden = true;
flagBoard.append(flagCanvas);
particleCanvas.after(flagBoard);

astronaut.addEventListener("load", function () {
    const sizeObserver = new ResizeObserver(buildParticles);
    sizeObserver.observe(particleCanvas);
    sizeObserver.observe(heroFoot);
    if (isInsidePreview) return;
    watchView(particleCanvas, function (isInView) {
        if (isInView) particleLoop.wake();
        else particleLoop.stop();
    });
});
astronaut.src = particlePicture;

const landing = document.querySelector("#home");
onMouse(landing, "pointermove", function (e) {
    const box = particleCanvas.getBoundingClientRect();
    const x = e.clientX - box.left, y = e.clientY - box.top;
    if (particleMouse) mouseSpeed = Math.min(Math.hypot(x - particleMouse.x, y - particleMouse.y), 60);
    else {
        mouseGlideX = x;
        mouseGlideY = y;
    }
    particleMouse = { x: x, y: y };
    particleLoop.wake();
});
landing.addEventListener("pointerleave", function () { particleMouse = null; });

// a click throws the particles apart
landing.addEventListener("click", function (e) {
    if (e.target.closest("a")) return;
    const box = particleCanvas.getBoundingClientRect();
    const reach = Math.min(particleWidth, particleHeight) * 0.6;
    for (let index = 0; index < particleTotal; index++) {
        const dx = homeX[index] - (e.clientX - box.left), dy = homeY[index] - (e.clientY - box.top);
        const distance = Math.hypot(dx, dy) || 1;
        if (distance > reach) continue;
        const push = (1 - distance / reach) * reach * (0.35 + seeds[index]);
        awayX[index] += dx / distance * push;
        awayY[index] += dy / distance * push;
    }
    particlesAwake = 1;
    particleLoop.wake();
});

