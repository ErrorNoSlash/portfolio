/*the mouse drags through the pixels of a picture*/
const distortCell = 2;
const distortReach = 160;
const distortPush = 15;
const distortRelax = 0.9225;
const distortDisplace = 0.02;

const distortVertex = `#version 300 es
in vec2 spot;
out vec2 at;
void main() { at = spot * 0.5 + 0.5; gl_Position = vec4(spot, 0.0, 1.0); }`;
// every cell looks up its colour a bit further away
const distortFragment = `#version 300 es
precision highp float;
uniform sampler2D picture;
uniform sampler2D field;
uniform vec2 crop;
in vec2 at;
out vec4 color;
void main() {
    vec2 spot = (at - 0.5) * crop + 0.5;
    color = vec4(texture(picture, spot - ${distortDisplace} * texture(field, at).rg).rgb, 1.0);
}`;

function addDistortion(frame) {
    const image = frame.querySelector("img");
    const canvas = document.createElement("canvas");
    canvas.className = "distort-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.hidden = true;
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) return;

    let source = image;
    let columns = 0, rows = 0, field = null;
    let width = 0, height = 0;
    let isReady = false, isInView = false, hasOpened = false;
    const mouse = { x: 0, y: 0, speedX: 0, speedY: 0, isKnown: false };

    const program = makeProgram(gl, distortVertex, distortFragment);
    if (!program) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const spot = gl.getAttribLocation(program, "spot");
    gl.enableVertexAttribArray(spot);
    gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(gl.getUniformLocation(program, "picture"), 0);
    gl.uniform1i(gl.getUniformLocation(program, "field"), 1);
    const cropPlace = gl.getUniformLocation(program, "crop");

    function makeTexture(unit, smoothing) {
        gl.activeTexture(unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smoothing);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smoothing);
    }
    makeTexture(gl.TEXTURE0, gl.LINEAR);
    makeTexture(gl.TEXTURE1, gl.NEAREST);

    // puts the picture in the canvas
    function usePicture() {
        gl.activeTexture(gl.TEXTURE0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        try {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
        } catch (error) {
            if (source === image) loadCopy();
            return;
        }
        isReady = true;
        cropPicture();
        openPicture();
    }

    // loads the picture from its text
    function useCopy(text) {
        source = new Image();
        source.addEventListener("load", usePicture);
        source.src = text;
    }

    // opened from a folder the browser only accepts a copy in a script
    function loadCopy() {
        if (!frame.dataset.distort) return useCopy(particlePicture);
        const script = document.createElement("script");
        script.src = frame.dataset.distort;
        script.addEventListener("load", function () {
            useCopy(window.distortCopy);
        });
        document.head.append(script);
    }

    // the same crop as object-fit: cover
    function cropPicture() {
        const wide = source.naturalWidth / source.naturalHeight, box = width / height;
        gl.uniform2f(cropPlace, Math.min(box / wide, 1), Math.min(wide / box, 1));
    }

    // one cell for every two pixels
    function sizeField() {
        const box = frame.getBoundingClientRect();
        if (!box.width || !box.height) return;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = box.width;
        height = box.height;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        gl.viewport(0, 0, canvas.width, canvas.height);
        columns = Math.ceil(width / distortCell);
        rows = Math.ceil(height / distortCell);
        field = new Float32Array(columns * rows * 2);
        if (isReady) cropPicture();
    }

    // the first time it falls into place
    function openPicture() {
        if (hasOpened || !isReady || !isInView || !field || htmlElement.classList.contains("is-covered")) return;
        hasOpened = true;
        for (let index = 0; index < field.length; index++) field[index] = Math.random() * 60 - 30;
        flowLoop.wake();
    }

    // the field flows back and the mouse pushes it
    const flowLoop = makeLoop(function (now, time) {
        if (!isReady || !field) return false;
        const relax = Math.pow(distortRelax, time);
        let most = 0;
        for (let index = 0; index < field.length; index++) {
            const value = field[index] *= relax;
            if (value > most) most = value;
            else if (-value > most) most = -value;
        }

        const speed = Math.abs(mouse.speedX) + Math.abs(mouse.speedY);
        if (speed > 0.00005) {
            const middleColumn = mouse.x * columns, middleRow = (1 - mouse.y) * rows;
            const cellWidth = width / columns, cellHeight = height / rows;
            const reachColumns = Math.ceil(distortReach / cellWidth), reachRows = Math.ceil(distortReach / cellHeight);
            const push = distortPush * time;
            for (let row = Math.max(Math.floor(middleRow - reachRows), 0); row <= Math.min(Math.ceil(middleRow + reachRows), rows - 1); row++) {
                const y = (middleRow - row) * cellHeight;
                for (let column = Math.max(Math.floor(middleColumn - reachColumns), 0); column <= Math.min(Math.ceil(middleColumn + reachColumns), columns - 1); column++) {
                    const x = (middleColumn - column) * cellWidth;
                    const distance = Math.sqrt(x * x + y * y);
                    if (distance >= distortReach) continue;
                    const power = Math.min(distortReach / Math.max(distance, 1), 10);
                    const index = (row * columns + column) * 2;
                    field[index] += push * mouse.speedX * power;
                    field[index + 1] -= push * mouse.speedY * power;
                }
            }
            most = 1;
        }
        mouse.speedX *= Math.pow(0.9, time);
        mouse.speedY *= Math.pow(0.9, time);

        if (most < 0.03 || !isInView) {
            field.fill(0);
            canvas.hidden = true;
            return false;
        }
        gl.activeTexture(gl.TEXTURE1);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, columns, rows, 0, gl.RG, gl.FLOAT, field);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        canvas.hidden = false;
        return true;
    });

    frame.addEventListener("pointermove", function (e) {
        const box = frame.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
        if (mouse.isKnown) {
            mouse.speedX = x - mouse.x;
            mouse.speedY = y - mouse.y;
        }
        mouse.x = x;
        mouse.y = y;
        mouse.isKnown = true;
        flowLoop.wake();
    }, { passive: true });
    frame.addEventListener("pointerleave", function () { mouse.isKnown = false; });
    canvas.addEventListener("webglcontextlost", function () {
        isReady = false;
        canvas.hidden = true;
    });

    image.after(canvas);
    new ResizeObserver(sizeField).observe(frame);
    watchView(frame, function (isVisible) {
        isInView = isVisible;
        openPicture();
    });
    pageShown.then(openPicture);
    image.addEventListener("load", function () { if (source === image) usePicture(); });
    if (image.complete && image.naturalWidth) usePicture();
}

// a picture further down gets its canvas when you come near, in a quiet moment so the scroll goes on
const distortObserver = new IntersectionObserver(function (entries) {
    entries.filter(function (entry) { return entry.isIntersecting; }).forEach(function (entry) {
        distortObserver.unobserve(entry.target);
        whenQuiet(function () { addDistortion(entry.target); });
    });
}, { rootMargin: "100%" });
document.querySelectorAll("[data-distort]").forEach(function (frame) { distortObserver.observe(frame); });
