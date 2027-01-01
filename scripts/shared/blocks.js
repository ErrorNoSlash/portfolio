/*the name and the portrait appear block by block, and sections crumble into each other*/
const buildTime = 450;
const edgeCell = 16;
const edgeRows = 8;

// a random moment for every block, a bit earlier on the left
function blockOrder(columns, rows) {
    const order = [];
    for (let index = 0; index < columns * rows; index++) {
        order.push((index % columns) / columns * 0.5 + Math.random() * 0.5);
    }
    return order;
}

// colours between two others, ready to write into the pixels of a picture
function mixPixels(from, to, amounts) {
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    return amounts.map(function (amount) {
        probe.globalAlpha = 1;
        probe.fillStyle = from;
        probe.fillRect(0, 0, 1, 1);
        probe.globalAlpha = amount;
        probe.fillStyle = to;
        probe.fillRect(0, 0, 1, 1);
        const [red, green, blue] = probe.getImageData(0, 0, 1, 1).data;
        return ((255 << 24) | (blue << 16) | (green << 8) | red) >>> 0;
    });
}

// covers an element and takes the blocks away one by one
function buildFromBlocks(element) {
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const cell = Math.max(14, Math.round(width / 40));
    const columns = Math.ceil(width / cell);
    const rows = Math.ceil(height / cell);
    const order = blockOrder(columns, rows);
    const cover = document.createElement("canvas");
    const context = cover.getContext("2d");
    cover.className = "build-cover";
    cover.width = width;
    cover.height = height;
    context.fillStyle = getComputedStyle(element).getPropertyValue("--background");
    context.fillRect(0, 0, width, height);
    element.append(cover);
    element.classList.add("is-built");

    const isGone = new Uint8Array(order.length);
    playFor(buildTime, function (amount) {
        order.forEach(function (moment, index) {
            if (isGone[index] || moment > amount) return;
            isGone[index] = 1;
            context.clearRect((index % columns) * cell, Math.floor(index / columns) * cell, cell, cell);
        });
    }, function () { cover.remove(); });
}

Promise.all([document.fonts.ready, pageShown]).then(function () {
    onceInView(document.querySelectorAll("[data-build]"), 0.2, buildFromBlocks);
});

// the edges between two sections
const blockEdges = [...document.querySelectorAll(".block-edge")].map(function (canvas) {
    const section = canvas.parentElement;
    const main = document.querySelector("main");
    const before = section.previousElementSibling === main ? main.lastElementChild : section.previousElementSibling;
    return { canvas: canvas, section: section, before: before, seeds: [], progress: 0.5 };
});

// one moment of an edge, scroll.js sets the progress
function drawBlockEdge(edge) {
    const columns = Math.ceil(edge.canvas.width / edgeCell);
    const context = edge.canvas.getContext("2d");
    const front = edgeRows + 2.5 - edge.progress * (edgeRows + 3);
    context.clearRect(0, 0, edge.canvas.width, edge.canvas.height);
    for (let row = 0; row < edgeRows; row++) {
        const isAbove = row < edgeRows / 2;
        context.fillStyle = isAbove ? edge.colorAfter : edge.colorBefore;
        for (let column = 0; column < columns; column++) {
            const isNew = row + (edge.seeds[column * edgeRows + row] - 0.5) * 5 > front;
            if (isNew !== isAbove) continue;
            // one pixel over the border, so no line shows between the sections
            const isBorder = row === edgeRows / 2 - 1;
            context.fillRect(column * edgeCell, row * edgeCell, edgeCell, edgeCell + (isBorder ? 1 : 0));
        }
    }
}

// reads the size and the colours again
function measureBlockEdges() {
    blockEdges.forEach(function (edge) {
        const width = edge.canvas.clientWidth;
        while (edge.seeds.length < Math.ceil(width / edgeCell) * edgeRows) edge.seeds.push(Math.random());
        edge.canvas.width = width;
        edge.canvas.height = edgeRows * edgeCell;
        edge.colorBefore = getComputedStyle(edge.before).getPropertyValue("--background");
        edge.colorAfter = getComputedStyle(edge.section).getPropertyValue("--background");
        drawBlockEdge(edge);
    });
}

measureBlockEdges();
onNewWidth(measureBlockEdges);
window.addEventListener("themechange", measureBlockEdges);
