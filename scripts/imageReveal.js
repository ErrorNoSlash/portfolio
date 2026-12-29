/*the picture of a project floats along with the mouse in the list*/
const revealRows = [...document.querySelectorAll(".project-row")];
const revealList = document.querySelector(".list-wide");
const revealFollow = 0.13;
const revealOffset = 190;
const revealFits = window.matchMedia("(min-width: 961px) and (hover: hover)");

let floatX = 0, floatY = 0, wantedX = 0, wantedY = 0;
let shownIndex = -1;

const floating = document.createElement("div");
floating.className = "reveal-window";
floating.setAttribute("aria-hidden", "true");
const revealPictures = revealRows.map(function (row) {
    const picture = document.createElement("div");
    picture.append(...row.querySelector(".work-picture").cloneNode(true).childNodes);
    const image = picture.querySelector("img");
    image.sizes = "30rem";
    const name = row.querySelector(".work-name");
    const label = document.createElement("span");
    label.textContent = name.textContent;
    name.replaceChildren(label);
    floating.append(picture);
    return picture;
});
document.body.append(floating);

// slides to the picture, up or down like the list
function showReveal(index) {
    const isNew = shownIndex === -1;
    if (isNew) floating.classList.add("is-still");
    revealPictures.forEach(function (picture, other) {
        picture.style.transform = `translateY(${Math.sign(other - index) * 101}%)`;
    });
    if (isNew) {
        void floating.offsetWidth;
        floating.classList.remove("is-still");
    }
    shownIndex = index;
    floating.classList.add("is-shown");
}

// closes the window
function hideReveal() {
    shownIndex = -1;
    floating.classList.remove("is-shown");
}

// next to the mouse, never over the text
function aimReveal(x, y) {
    const width = floating.offsetWidth, height = floating.offsetHeight;
    const text = revealRows.find(function (row) { return !row.hidden; }).querySelector(".work-about").getBoundingClientRect();
    wantedX = Math.min(x + revealOffset, text.left - width / 2 - 24);
    wantedY = Math.min(Math.max(y, height / 2 + 72), window.innerHeight - height / 2 - 16);
    floatLoop.wake();
}

const floatLoop = makeLoop(function (now, frames) {
    const moveX = (wantedX - floatX) * glideStep(revealFollow, frames), moveY = (wantedY - floatY) * glideStep(revealFollow, frames);
    floatX += moveX;
    floatY += moveY;
    floating.style.translate = `calc(${floatX}px - 50%) calc(${floatY}px - 50%)`;
    return Math.abs(moveX) + Math.abs(moveY) > 0.05;
});

revealRows.forEach(function (row, index) {
    onMouse(row, "pointerenter", function (e) {
        if (!revealFits.matches) return;
        if (shownIndex === -1) {
            aimReveal(e.clientX, e.clientY);
            floatX = wantedX;
            floatY = wantedY;
        }
        showReveal(index);
    });
    row.addEventListener("focus", function () {
        if (!row.matches(":focus-visible") || !revealFits.matches) return;
        const box = row.getBoundingClientRect();
        showReveal(index);
        aimReveal(box.left + box.width * 0.4, box.top + box.height / 2);
    });
    row.addEventListener("blur", hideReveal);
});

onMouse(revealList, "pointermove", function (e) {
    if (revealFits.matches) aimReveal(e.clientX, e.clientY);
});
revealList.addEventListener("pointerleave", hideReveal);
