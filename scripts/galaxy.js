/*a galaxy of loose stars with space around it, galaxyAmount is how far you flew in*/
const galaxyCanvas = document.querySelector(".galaxy-stars");
// the shape of the galaxy
const galaxyArms = 5, galaxyAcross = 8, galaxyAlong = 784;
const galaxyFar = 1100; // the stars in the space around it
const galaxyCount = galaxyArms * galaxyAcross * galaxyAlong + galaxyFar;
const galaxyRadius = 1560, galaxyVoid = 0.14;
const galaxyTwist = Math.tan(9 * Math.PI / 180);
const galaxyAngle = Math.log(1 / galaxyVoid) / galaxyTwist;
const galaxyTilt = 26 * Math.PI / 180, galaxyTop = 78 * Math.PI / 180, galaxyRoll = 8 * Math.PI / 180;
const galaxyDistance = 3540, galaxyStart = 15000, galaxyView = Math.tan(17.5 * Math.PI / 180);
const galaxySpeed = 0.075, galaxyMouseSpeed = 0.136;

let galaxyGl = null, galaxyPlaces = {};
let galaxyAmount = 0, galaxyStream = 0, galaxyHover = 0, galaxyPress = 0, isGalaxyHovered = false, isGalaxyPressed = false;
let galaxyMouseX = 0, galaxyMouseY = 0, galaxyLookX = 0, galaxyLookY = 0;
let galaxySink = 0; // how far it hangs under the middle of the screen, 1 is the bottom

// stars stream along their arm and rise under the mouse, the ones without an arm stand far away
const galaxyVertex = `
precision highp float;
attribute vec2 path;
attribute vec4 offset;
uniform vec2 size;
uniform float focal, stream, camera, tilt, roll, sink, away, time, sharpness;
uniform vec2 look;
uniform vec3 mouse, near, far;
varying vec4 color;
void main() {
    if (path.y < 0.0) {
        // close ones move more
        float close = offset.z * offset.z;
        vec2 spot = offset.xy * mix(1.0, 0.25 + 0.3 * close, away) - look * (0.012 + 0.05 * close);
        spot.x = mod(spot.x + time * (0.0015 + 0.005 * close) + 1.15, 2.3) - 1.15;
        gl_Position = vec4(spot, 0.0, 1.0);
        gl_PointSize = floor(1.0 + close * 2.6) * sharpness;
        float shine = (0.25 + 0.75 * close) * (0.7 + 0.3 * sin(time * (0.6 + 2.0 * offset.w) + offset.w * 40.0));
        color = vec4(mix(far, near, 0.3 + 0.7 * close) * shine, shine);
        return;
    }
    float along = fract(path.x + stream);
    float turn = along * ${galaxyAngle.toFixed(5)};
    float radius = ${(galaxyRadius * galaxyVoid).toFixed(3)} * exp(${galaxyTwist.toFixed(6)} * turn);
    float angle = turn + path.y * ${(Math.PI * 2 / galaxyArms).toFixed(6)};
    float c = cos(angle), s = sin(angle), twist = ${galaxyTwist.toFixed(6)};
    vec2 side = vec2(-(twist * s + c), twist * c - s) / sqrt(1.0 + twist * twist);
    vec2 place = radius * vec2(c, s) + side * offset.x * 34.0 * mix(0.4, 1.7, along);
    float gap = length(place - mouse.xy);
    float lift = exp(-gap * gap / 117800.0) * mouse.z;
    float height = offset.y * 16.0 + lift * 90.0;
    float glow = pow(lift, 8.0);
    float up = height * cos(tilt) + place.y * sin(tilt);
    float depth = camera - height * sin(tilt) + place.y * cos(tilt);
    if (depth < 30.0) {
        gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
        gl_PointSize = 0.0;
        color = vec4(0.0);
        return;
    }
    vec2 turned = vec2(place.x * cos(roll) - up * sin(roll), place.x * sin(roll) + up * cos(roll));
    gl_Position = vec4(turned * focal / depth / (size * 0.5) - vec2(0.0, sink), 0.0, 1.0);
    gl_PointSize = clamp(2.0 * focal / depth * (0.55 + offset.z * 1.7) * (1.0 + glow * 0.42), 1.0, 40.0);
    float edge = smoothstep(0.0, 0.1, along) * (1.0 - smoothstep(0.86, 1.0, along));
    float fog = 1.0 - smoothstep(camera * 1.1, camera * 2.1, depth) * 0.55;
    float light = (0.32 + offset.z * 0.68) * mix(1.3, 0.8, along);
    float alpha = min(light * edge * fog * (1.0 + glow * 0.72), 1.0);
    color = vec4(mix(far, near, clamp(offset.w + pow(light, 5.0) * 0.5, 0.0, 1.0)) * alpha, alpha);
}`;

const galaxyFragment = `
precision mediump float;
varying vec4 color;
void main() { gl_FragColor = color; }`;

// always the same stars
function galaxyRandom(seed) {
    return function () {
        seed = (seed + 0x6d2b79f5) | 0;
        let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
}

// most of them stay close to the middle of their arm
function galaxySpread(random) {
    return clamp(Math.sqrt(-2 * Math.log(Math.max(1e-9, random()))) * Math.cos(Math.PI * 2 * random()), -3, 3);
}

// without webgl the form simply stands on the dark
function makeGalaxy() {
    const gl = galaxyCanvas.getContext("webgl", { antialias: false, depth: false });
    if (!gl) return;
    const program = makeProgram(gl, galaxyVertex, galaxyFragment);
    if (!program) return;

    const stars = new Float32Array(galaxyCount * 6), random = galaxyRandom(0x9a1a1);
    for (let index = 0; index < galaxyCount; index++) {
        if (index >= galaxyCount - galaxyFar) {
            stars.set([0, -1, random() * 2.3 - 1.15, random() * 2.3 - 1.15, random(), random()], index * 6);
            continue;
        }
        const arm = Math.floor(index / (galaxyAlong * galaxyAcross)), along = Math.floor(index / galaxyAcross) % galaxyAlong;
        stars.set([along / galaxyAlong, arm, galaxySpread(random), galaxySpread(random), random(), random()], index * 6);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, stars, gl.STATIC_DRAW);
    [["path", 2, 0], ["offset", 4, 8]].forEach(function ([name, size, start]) {
        const place = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, size, gl.FLOAT, false, 24, start);
    });
    ["size", "focal", "stream", "camera", "tilt", "roll", "mouse", "near", "far", "sink", "away", "time", "sharpness", "look"].forEach(function (name) {
        galaxyPlaces[name] = gl.getUniformLocation(program, name);
    });
    gl.enable(gl.BLEND);
    gl.uniform1f(galaxyPlaces.roll, galaxyRoll);
    galaxyGl = gl;
    new ResizeObserver(sizeGalaxy).observe(galaxyCanvas);
    sizeGalaxy();
}

function sizeGalaxy() {
    const sharpness = Math.min(window.devicePixelRatio || 1, 1.5);
    galaxyCanvas.width = Math.max(1, Math.round(galaxyCanvas.clientWidth * sharpness));
    galaxyCanvas.height = Math.max(1, Math.round(galaxyCanvas.clientHeight * sharpness));
    galaxySink = window.innerWidth <= 860 ? 0.16 : 0;
    galaxyGl.viewport(0, 0, galaxyCanvas.width, galaxyCanvas.height);
}

// built the first time you go in: light stars on the dark, dark ones in the light theme
function startGalaxy() {
    if (!galaxyGl) makeGalaxy();
    if (!galaxyGl) return;
    const isLight = document.documentElement.dataset.theme === "light", gl = galaxyGl;
    gl.uniform3fv(galaxyPlaces.near, isLight ? [0.03, 0.03, 0.04] : [1, 1, 1]);
    gl.uniform3fv(galaxyPlaces.far, isLight ? [0.36, 0.36, 0.38] : [0.4, 0.4, 0.44]);
    gl.blendFunc(gl.ONE, isLight ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    galaxyLoop.wake();
}

// the place in the galaxy under the mouse
function galaxyPoint(focal, distance, tilt, sink) {
    const scale = galaxyCanvas.width / galaxyCanvas.clientWidth;
    const x = galaxyMouseX * scale - galaxyCanvas.width / 2, y = galaxyCanvas.height / 2 * (1 + sink) - galaxyMouseY * scale;
    const right = (x * Math.cos(galaxyRoll) + y * Math.sin(galaxyRoll)) / focal;
    const up = (y * Math.cos(galaxyRoll) - x * Math.sin(galaxyRoll)) / focal;
    const down = up * Math.cos(tilt) - Math.sin(tilt);
    if (down > -0.0001) return [0, -1e7];
    const far = -distance * Math.sin(tilt) / down;
    return [right * far, (up * Math.sin(tilt) + Math.cos(tilt)) * far - distance * Math.cos(tilt)];
}

const galaxyLoop = makeLoop(function (now, frames) {
    const gl = galaxyGl, away = 1 - galaxyAmount, sharpness = galaxyCanvas.width / galaxyCanvas.clientWidth;
    galaxyHover += ((isGalaxyHovered ? 1 : 0) - galaxyHover) * glideStep(0.07, frames);
    galaxyPress += ((isGalaxyPressed ? 1 : 0) - galaxyPress) * glideStep(0.07, frames);
    // faster while you fly in
    const speed = (galaxySpeed + (galaxyMouseSpeed - galaxySpeed) * galaxyHover) * (1 + 3 * galaxyPress + 5 * away);
    galaxyStream = (galaxyStream + 1 - speed * frames / 60) % 1;
    // from far above to low over the side
    const focal = galaxyCanvas.height / (2 * galaxyView), sink = galaxySink * softStep(galaxyAmount);
    const end = galaxyDistance * clamp(1.5 * galaxyCanvas.height / galaxyCanvas.width, 1, 1.6);
    const distance = galaxyStart * Math.pow(end / galaxyStart, galaxyAmount) * (1 - 0.18 * galaxyPress);
    const tilt = galaxyTilt + (galaxyTop - galaxyTilt) * away;
    gl.uniform2f(galaxyPlaces.size, galaxyCanvas.width, galaxyCanvas.height);
    gl.uniform1f(galaxyPlaces.focal, focal);
    gl.uniform1f(galaxyPlaces.stream, galaxyStream);
    gl.uniform1f(galaxyPlaces.camera, distance);
    gl.uniform1f(galaxyPlaces.tilt, tilt);
    gl.uniform3f(galaxyPlaces.mouse, ...galaxyPoint(focal, distance, tilt, sink), galaxyHover);
    galaxyLookX += (galaxyMouseX / window.innerWidth * 2 - 1 - galaxyLookX) * glideStep(0.04, frames);
    galaxyLookY += (1 - galaxyMouseY / window.innerHeight * 2 - galaxyLookY) * glideStep(0.04, frames);
    gl.uniform2f(galaxyPlaces.look, galaxyLookX, galaxyLookY);
    gl.uniform1f(galaxyPlaces.sink, sink);
    gl.uniform1f(galaxyPlaces.away, away);
    gl.uniform1f(galaxyPlaces.time, now / 1000 % 3600);
    gl.uniform1f(galaxyPlaces.sharpness, sharpness);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, galaxyCount);
});
