/*star pictures: draws the figure of [data-stars] around its box, lines from star to star*/
const constellationSpace = "http://www.w3.org/2000/svg";
const constellationGap = 9; // how far a line stays away from a star

// stars as x and y in percents of the box and a size, lines as names of stars and a group to light up
const constellations = {
    // two people next to each other: you write on their long bodies
    twins: {
        stars: { castor: [4, 13, 8], tau: [15, 24, 4], theta: [13, 4, 3], epsilon: [52, 26.5, 5], mu: [81, 24.5, 4.5], eta: [91, 26.5, 3.5], one: [98, 23, 2.5], nu: [90, 36, 3], iota: [11, 43, 3], pollux: [3, 58, 9], upsilon: [10, 64, 3.5], kappa: [2, 73, 3], delta: [24, 80, 4.5], zeta: [50, 82.5, 5], gamma: [82, 80.5, 7], lambda: [33, 93, 3.5], xi: [62, 98, 4] },
        lines: [["castor tau epsilon mu eta one", 1], ["tau theta", 1], ["mu nu", 1], ["tau iota upsilon", 0], ["pollux upsilon delta zeta gamma", 2], ["upsilon kappa", 2], ["delta lambda xi", 2]]
    },
    // a body with three arms, one for every thing the portrait can do
    crab: {
        stars: { iota: [40, 4, 6], gamma: [34, 22, 4], alpha: [14, 90, 6], beta: [78, 94, 6] },
        body: [36, 48],
        lines: [["iota gamma body", 1], ["body alpha", 2], ["body beta", 3]]
    },
    // the edge of a button, a star on every corner
    button: {
        stars: { a: [2, 10, 4], b: [44, 1, 2.5], c: [99, 12, 4.5], d: [96, 58, 2.5], e: [93, 95, 4], f: [48, 99, 2.5], g: [3, 88, 4.5] },
        lines: [["a b c d e f g a", 0]]
    },
    bear: {
        stars: { a: [2, 20, 3.5], b: [21, 8, 4], c: [36, 18, 3.5], d: [52, 32, 3], e: [55, 62, 4], f: [88, 66, 4], g: [97, 30, 4.5] },
        lines: [["a b c d e f g d", 0]]
    },
    goat: {
        stars: { a: [3, 8, 4], b: [9, 18, 4], c: [33, 62, 3], d: [55, 92, 3.5], e: [70, 78, 3], f: [97, 22, 4.5], g: [80, 24, 3.5], h: [50, 30, 3] },
        lines: [["a b c d e f g h b", 0]]
    }
};

// a star with four points
function starPath(x, y, size) {
    const waist = size * 0.2;
    return `M${x} ${y - size}L${x + waist} ${y - waist}L${x + size} ${y}L${x + waist} ${y + waist}L${x} ${y + size}L${x - waist} ${y + waist}L${x - size} ${y}L${x - waist} ${y - waist}Z`;
}

function addShape(parent, name, values) {
    const shape = document.createElementNS(constellationSpace, name);
    Object.entries(values).forEach(function ([key, value]) { shape.setAttribute(key, value); });
    parent.append(shape);
    return shape;
}

// the shape of a button for its hover, a css image that stretches along (radialReveal.js)
function starMask(figure) {
    const corners = figure.lines[0][0].split(" ").map(function (name) { return figure.stars[name].slice(0, 2).join(" "); }).join("L");
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='${constellationSpace}' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='M${corners}Z'/></svg>`)}")`;
}

function drawConstellation(box, picture) {
    const figure = constellations[box.dataset.stars], width = box.offsetWidth, height = box.offsetHeight, isButton = box.matches("button"), body = box.querySelector("[data-body]");
    if (!width || !height) return;
    function placeOf(name) {
        const [x, y] = name === "body" ? figure.body : figure.stars[name];
        return { x: x / 100 * width, y: y / 100 * height, gap: name === "body" ? body.offsetWidth * 0.5 + 14 : isButton ? 6 : constellationGap };
    }
    // a star lights up together with the lines it is on
    function groupsOf(name) {
        return figure.lines.filter(function ([names]) { return names.split(" ").includes(name); }).map(function ([, group]) { return "is-" + group; }).join(" ");
    }
    picture.replaceChildren();
    picture.setAttribute("viewBox", `0 0 ${width} ${height}`);
    let count = 0;
    figure.lines.forEach(function ([names, group]) {
        const places = names.split(" ").map(placeOf);
        if (isButton) addShape(picture, "path", { d: "M" + places.map(function (place) { return `${place.x} ${place.y}`; }).join("L"), class: "constellation-fill" });
        places.slice(1).forEach(function (to, index) {
            const from = places[index], length = Math.hypot(to.x - from.x, to.y - from.y);
            if (length <= from.gap + to.gap) return;
            const stepX = (to.x - from.x) / length, stepY = (to.y - from.y) / length;
            const line = addShape(picture, "path", { d: `M${from.x + stepX * from.gap} ${from.y + stepY * from.gap}L${to.x - stepX * to.gap} ${to.y - stepY * to.gap}`, pathLength: 1, class: `constellation-line is-${group}` });
            line.style.setProperty("--i", count++);
        });
        // the light that travels along the body while you write on it
        if (box.dataset.stars === "twins" && places.length > 4) addShape(picture, "path", { d: "M" + places.map(function (place) { return `${place.x} ${place.y}`; }).join("L"), pathLength: 1, class: `constellation-light is-${group}` });
    });
    Object.entries(figure.stars).forEach(function ([name, star], index) {
        const place = placeOf(name);
        addShape(picture, "path", { d: starPath(place.x, place.y, star[2] * (width < 420 ? 1.15 : 1.5)), class: `constellation-star ${groupsOf(name)}` }).style.setProperty("--i", index);
    });
}

document.querySelectorAll("[data-stars]").forEach(function (box) {
    const picture = document.createElementNS(constellationSpace, "svg");
    picture.setAttribute("class", "constellation");
    picture.setAttribute("aria-hidden", "true");
    box.prepend(picture);
    if (box.matches("button")) box.style.setProperty("--star-shape", starMask(constellations[box.dataset.stars]));
    new ResizeObserver(function () { drawConstellation(box, picture); }).observe(box);
});
