/*the folding row of pictures on the projects page*/
const glitch = document.querySelector("#glitch");
const glitchStage = glitch.querySelector(".glitch-stage");
const glitchLink = glitch.querySelector(".glitch-link");
const glitchName = glitchLink.querySelector("b");
const glitchCount = glitch.querySelector(".glitch-count");

const foldStart = 0.66, foldEnd = 2.05, foldDrop = 0.305, foldRise = 0.058, foldWiden = 0.2;
const blockColumns = 5.5;
const hoverCoverage = 0.28;
const resolveTime = 0.65, hoverTime = 0.6, clearTime = 0.3, colorTime = 0.4;
const glideTime = 0.22, dragTime = 0.035;
const autoplayTime = 2.6;

// the cards come from the list below
const glitchProjects = [...document.querySelectorAll(".project-row")].map(function (row) {
    const image = row.querySelector(".work-picture img");
    return {
        href: row.href,
        target: row.target,
        name: row.querySelector(".work-name").textContent,
        source: image.srcset.split(",").pop().trim().split(" ")[0],
        focus: Number(row.dataset.focus || 50) / 100,
        image: null, picture: null, veil: null
    };
});

let cardWidth = 0, cardHeight = 0, cardPitch = 0, stageWidth = 0, glitchRatio = 1;
const glitchCards = new Map();
let rowAt = 0, rowTarget = 0;
let glitchTimer = null, quietTime = 0;
let entranceTime = -1;
let isGlitchInView = false, isPointerOnRow = false, isRowDragging = false, hasDragged = false;
let dragPointer = null, dragStartX = 0, dragStartTarget = 0, dragSamples = [];
let shownProject = -1;

// draws a picture in colour, in grey and as a dark blur
function prepareProject(project) {
    if (!cardWidth || !project.image) return;
    const width = Math.round(cardWidth * glitchRatio), height = Math.round(cardHeight * glitchRatio);
    const picture = document.createElement("canvas");
    picture.width = width;
    picture.height = height;
    const context = picture.getContext("2d");
    context.fillStyle = "#040507";
    context.fillRect(0, 0, width, height);
    const scale = Math.max(width / project.image.naturalWidth, height / project.image.naturalHeight);
    const wide = project.image.naturalWidth * scale, high = project.image.naturalHeight * scale;
    context.imageSmoothingQuality = "high";
    context.drawImage(project.image, (width - wide) * project.focus, 0, wide, high);
    project.color = document.createElement("canvas");
    project.color.width = width;
    project.color.height = height;
    project.color.getContext("2d").drawImage(picture, 0, 0);
    context.globalCompositeOperation = "saturation";
    context.fillStyle = "#808080";
    context.fillRect(0, 0, width, height);

    const small = document.createElement("canvas");
    small.width = 6;
    small.height = 9;
    small.getContext("2d").drawImage(picture, 0, 0, 6, 9);
    const veil = document.createElement("canvas");
    veil.width = width;
    veil.height = height;
    const veilContext = veil.getContext("2d");
    veilContext.imageSmoothingQuality = "high";
    veilContext.drawImage(small, 0, 0, width, height);
    veilContext.fillStyle = "rgba(0, 0, 0, 0.5)";
    veilContext.fillRect(0, 0, width, height);
    project.picture = picture;
    project.veil = veil;
}

// one card with its blocks
function drawCard(card) {
    const project = card.project;
    if (!project.picture) return;
    const canvas = card.canvas, context = card.context;
    if (canvas.width !== project.picture.width || canvas.height !== project.picture.height) {
        canvas.width = project.picture.width;
        canvas.height = project.picture.height;
    }
    context.drawImage(project.picture, 0, 0);
    if (card.color > 0 && project.color) {
        context.globalAlpha = card.color;
        context.drawImage(project.color, 0, 0);
        context.globalAlpha = 1;
    }
    const reveal = Math.max(card.reveal, 0);
    if (reveal >= 1 && card.hover <= 0) return;

    const cell = canvas.width / blockColumns;
    context.fillStyle = "rgba(3, 3, 5, 0.84)";
    card.blocks.forEach(function (block) {
        const x = Math.round(block.column * cell), y = Math.round(block.row * cell);
        const wide = Math.min(Math.round((block.column + 1) * cell), canvas.width) - x;
        const high = Math.min(Math.round((block.row + 1) * cell), canvas.height) - y;
        if (wide <= 0 || high <= 0) return;
        if (reveal < block.start) context.drawImage(project.veil, x, y, wide, high, x, y, wide, high);
        else if (reveal < block.start + 0.15 && reveal < 1) context.fillRect(x, y, wide, high);
        else if (block.pick < hoverCoverage && block.moment < card.hover) context.fillRect(x, y, wide, high);
    });
}

// other dark blocks every time
function shuffleHover(card) {
    card.blocks.forEach(function (block) {
        block.pick = Math.random();
        block.moment = Math.random();
    });
}

// a card for one place in the row
function makeGlitchCard(index) {
    const project = glitchProjects[((index % glitchProjects.length) + glitchProjects.length) % glitchProjects.length];
    const element = document.createElement("a");
    element.className = "glitch-card";
    element.href = project.href;
    if (project.target) {
        element.target = project.target;
        element.rel = "noopener";
    }
    element.tabIndex = -1;
    element.draggable = false;
    const canvas = document.createElement("canvas");
    element.append(canvas);

    const card = { index: index, project: project, element: element, canvas: canvas, context: canvas.getContext("2d"), blocks: [], reveal: -1, wait: 0, hover: 0, color: 0, isHovered: false, isDirty: true };
    for (let row = 0; row < Math.ceil(blockColumns * cardHeight / cardWidth); row++) {
        for (let column = 0; column < Math.ceil(blockColumns); column++) card.blocks.push({ column: column, row: row, start: Math.random() * 0.7, pick: 1, moment: 1 });
    }
    onMouse(element, "pointerenter", function () {
        if (isRowDragging) return;
        if (card.hover <= 0) shuffleHover(card);
        card.isHovered = true;
        wakeGlitch();
    });
    element.addEventListener("pointerleave", function () {
        card.isHovered = false;
        wakeGlitch();
    });
    glitchStage.append(element);
    glitchCards.set(index, card);
    return card;
}

// past the fold the cards get wider
function spreadRow(place) {
    const from = foldEnd * 0.83, to = foldEnd * 1.27, far = Math.abs(place) / cardPitch;
    let extra = 0;
    if (far >= to) extra = (to - from) / 2 + far - to;
    else if (far > from) {
        const part = (far - from) / (to - from);
        extra = (to - from) * (part * part * part - part * part * part * part / 2);
    }
    return place + Math.sign(place) * cardPitch * foldWiden * extra;
}

// the matrix that puts a flat card on four corners
function foldMatrix(left, right, topLeft, topRight, bottom) {
    const sumY = topLeft - topRight;
    const g = -sumY / (topRight - bottom);
    const a = right - left + g * right, d = topRight - topLeft + g * topRight, e = bottom - topLeft;
    const w = cardWidth, h = cardHeight;
    return `matrix3d(${a / w},${d / w},0,${g / w},0,${e / h},0,0,0,0,1,0,${left},${topLeft},0,1)`;
}

// puts every card in its place and drops the ones that left
function layGlitch() {
    const half = stageWidth / 2;
    const reach = Math.ceil(half / cardPitch) + 1;
    const middle = Math.round(rowAt / cardPitch);
    const top = cardHeight * foldRise * 0.5 + (glitchStage.clientHeight - cardHeight) / 2;
    const seen = new Set();
    for (let index = middle - reach; index <= middle + reach; index++) {
        const place = index * cardPitch - rowAt;
        const left = spreadRow(place - cardWidth / 2), right = spreadRow(place + cardWidth / 2);
        if (Math.min(Math.abs(left), Math.abs(right)) > half + 4 && left * right > 0) continue;
        seen.add(index);
        const card = glitchCards.get(index) || makeGlitchCard(index);
        const far = Math.abs(place) / cardPitch;
        const part = clamp((far - foldStart) / (foldEnd - foldStart), 0, 1);
        const fold = part * part * (3 - 2 * part);
        const rise = cardHeight * Math.min(foldRise * fold * fold + 0.02 * Math.max(far - foldEnd, 0), 0.12);
        card.far = far;
        card.element.style.transform = foldMatrix(half + left, half + right, top - (place < 0 ? rise : 0), top - (place > 0 ? rise : 0), top + cardHeight * (1 - foldDrop * fold));
        card.element.classList.toggle("is-middle", index === Math.round(rowTarget / cardPitch));
    }
    glitchCards.forEach(function (card, index) {
        if (seen.has(index)) return;
        card.element.remove();
        glitchCards.delete(index);
    });

    const count = glitchProjects.length, project = ((middle % count) + count) % count;
    if (project === shownProject) return;
    shownProject = project;
    glitchName.textContent = glitchProjects[project].name;
    glitchLink.href = glitchProjects[project].href;
    glitchLink.target = glitchProjects[project].target;
    glitchCount.textContent = String(project + 1).padStart(2, "0") + " / " + String(count).padStart(2, "0");
}

// one frame of the row, it rests when nothing moves
const glitchLoop = makeLoop(function (now, frames) {
    const time = frames / 60;
    let isMoving = isRowDragging;
    if (entranceTime >= 0) entranceTime += time;

    const isSettled = !isRowDragging && Math.abs(rowTarget - rowAt) < 0.5;
    if (isSettled) {
        rowAt = rowTarget;
        if (canAutoplay()) {
            quietTime += time;
            if (quietTime >= autoplayTime) {
                quietTime = 0;
                rowTarget += cardPitch;
            }
        } else quietTime = 0;
    } else {
        quietTime = 0;
        rowAt += (rowTarget - rowAt) * (1 - Math.exp(-time / (isRowDragging ? dragTime : glideTime)));
        isMoving = true;
    }
    layGlitch();

    glitchCards.forEach(function (card) {
        if (card.reveal < 0 && card.project.picture && entranceTime >= 0) {
            card.wait += time;
            if (entranceTime > 0.4 + card.far * 0.12 && card.wait > 0.3) card.reveal = 0;
            card.isDirty = true;
            isMoving = true;
        } else if (card.reveal >= 0 && card.reveal < 1) {
            card.reveal = Math.min(card.reveal + time / resolveTime, 1);
            card.isDirty = isMoving = true;
        }
        const wanted = card.isHovered && !isRowDragging ? 1 : 0;
        if (card.hover !== wanted) {
            card.hover = clamp(card.hover + (wanted ? time / hoverTime : -time / clearTime), 0, 1);
            card.isDirty = isMoving = true;
        }
        const wantedColor = card.index === Math.round(rowTarget / cardPitch) ? 1 : 0;
        if (card.color !== wantedColor) {
            card.color = clamp(card.color + (wantedColor ? time : -time) / colorTime, 0, 1);
            card.isDirty = isMoving = true;
        }
        if (card.isDirty) drawCard(card);
        card.isDirty = false;
    });

    if (isMoving || rowTarget !== rowAt) return true;
    if (canAutoplay()) {
        glitchTimer = setTimeout(function () {
            quietTime = autoplayTime;
            wakeGlitch();
        }, Math.max(autoplayTime - quietTime, 0.05) * 1000);
    }
    return false;
});

// waits while someone points at it
function canAutoplay() {
    return entranceTime >= 0 && !isPointerOnRow && !glitch.contains(document.activeElement);
}

// starts the loop
function wakeGlitch() {
    clearTimeout(glitchTimer);
    if (cardWidth && isGlitchInView) glitchLoop.wake();
}

// fits the cards to the screen
function sizeGlitch() {
    const style = getComputedStyle(glitchStage);
    const height = parseFloat(style.getPropertyValue("height")) / 1.1;
    const width = glitchStage.clientWidth;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (width === stageWidth && Math.abs(height - cardHeight) < 0.5 && ratio === glitchRatio) return;
    const step = cardPitch ? Math.round(rowTarget / cardPitch) : 0;
    stageWidth = width;
    glitchRatio = ratio;
    cardHeight = height;
    cardWidth = Math.round(height * 0.68);
    cardPitch = cardWidth + Math.max(cardWidth * 0.04, 6);
    rowAt = rowTarget = step * cardPitch;
    glitchStage.style.setProperty("--card-width", cardWidth + "px");
    glitchStage.style.setProperty("--card-height", cardHeight + "px");
    glitchProjects.forEach(prepareProject);
    glitchCards.forEach(function (card) { card.isDirty = true; });
    wakeGlitch();
}

glitchStage.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    dragPointer = e.pointerId;
    dragStartX = e.clientX;
    dragStartTarget = rowTarget;
    hasDragged = false;
    dragSamples = [{ time: performance.now(), at: rowTarget }];
});
glitchStage.addEventListener("pointermove", function (e) {
    if (e.pointerId !== dragPointer) return;
    const moved = e.clientX - dragStartX;
    if (!isRowDragging && Math.abs(moved) > 5) {
        isRowDragging = hasDragged = true;
        glitchStage.setPointerCapture(e.pointerId);
    }
    if (!isRowDragging) return;
    rowTarget = dragStartTarget - moved;
    const now = performance.now();
    dragSamples.push({ time: now, at: rowTarget });
    while (dragSamples.length > 2 && now - dragSamples[0].time > 100) dragSamples.shift();
    wakeGlitch();
});
// a flick goes on a little and ends on a card
function endRowDrag(e) {
    if (e.pointerId !== dragPointer) return;
    dragPointer = null;
    if (!isRowDragging) return;
    isRowDragging = false;
    const first = dragSamples[0], last = dragSamples[dragSamples.length - 1];
    if (last.time > first.time && performance.now() - last.time < 80) rowTarget += (last.at - first.at) / (last.time - first.time) * 200;
    rowTarget = Math.round(rowTarget / cardPitch) * cardPitch;
    wakeGlitch();
}
window.addEventListener("pointerup", endRowDrag);
window.addEventListener("pointercancel", endRowDrag);

// a side card comes to the middle, the middle one opens
glitchStage.addEventListener("click", function (e) {
    const element = e.target.closest(".glitch-card");
    if (hasDragged) {
        e.preventDefault();
        hasDragged = false;
        return;
    }
    if (!element || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const card = [...glitchCards.values()].find(function (one) { return one.element === element; });
    if (!card || card.index === Math.round(rowTarget / cardPitch)) return;
    e.preventDefault();
    rowTarget = card.index * cardPitch;
    wakeGlitch();
});

let wheelTimer = null;
// sideways moves the row, up and down scrolls the page
glitchStage.addEventListener("wheel", function (e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    rowTarget += e.deltaX;
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(function () {
        rowTarget = Math.round(rowTarget / cardPitch) * cardPitch;
        wakeGlitch();
    }, 140);
    wakeGlitch();
}, { passive: false });

glitch.querySelectorAll("[data-step]").forEach(function (button) {
    button.addEventListener("click", function () {
        rowTarget = (Math.round(rowTarget / cardPitch) + Number(button.dataset.step)) * cardPitch;
        wakeGlitch();
    });
});

glitch.addEventListener("pointerenter", function (e) { isPointerOnRow = e.pointerType === "mouse"; });
glitch.addEventListener("pointerleave", function () {
    isPointerOnRow = false;
    wakeGlitch();
});
glitch.addEventListener("focusout", wakeGlitch);

glitchProjects.forEach(function (project) {
    const image = new Image();
    image.addEventListener("load", function () {
        project.image = image;
        prepareProject(project);
        wakeGlitch();
    });
    image.src = project.source;
});
new ResizeObserver(sizeGlitch).observe(glitchStage);
watchView(glitchStage, function (isInView) {
    isGlitchInView = isInView;
    if (isInView) wakeGlitch();
    else glitchLoop.stop();
});
sizeGlitch();
pageShown.then(function () {
    entranceTime = 0;
    wakeGlitch();
});
