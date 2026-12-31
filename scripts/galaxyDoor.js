/*the black sun is the door to the galaxy, the mail form lies behind it*/
const galaxyBox = document.querySelector("#galaxy");
const galaxyBack = galaxyBox.querySelector(".galaxy-back");
const galaxyDoor = document.querySelector(".moon-door");
let isGalaxyOpen = false;

const galaxyFlight = makeFlight({
    door: galaxyDoor,
    scene: document.querySelector(".night-scene"),
    layer: galaxyBox,
    timeIn: 2200,
    timeOut: 1700,
    move: function (amount) { galaxyAmount = amount; },
    land: function (isInside) {
        if (isInside) return nightLoop.stop();
        galaxyBox.classList.remove("is-shown");
        document.body.classList.remove("popup-open");
        galaxyLoop.stop();
        galaxyDoor.focus({ preventScroll: true });
        // only now, the browser may not move the page while it flies
        if (history.state && history.state.galaxy) history.back();
    }
});

function showGalaxy(isOpen) {
    if (isOpen === isGalaxyOpen) return;
    isGalaxyOpen = isOpen;
    galaxyBox.classList.toggle("is-open", isOpen);
    galaxyBox.inert = !isOpen;
    document.querySelector(".sheet").inert = isOpen;
    if (isOpen) {
        galaxyBox.classList.add("is-shown");
        document.body.classList.add("popup-open");
        startGalaxy();
        galaxyBack.focus({ preventScroll: true });
    } else {
        isGalaxyHovered = isGalaxyPressed = false;
        nightLoop.wake();
    }
    galaxyFlight.go(isOpen);
}

galaxyDoor.addEventListener("click", function () {
    // the back button of the browser leaves the galaxy too
    if (!history.state || !history.state.galaxy) history.pushState({ galaxy: true }, "");
    showGalaxy(true);
});
galaxyBack.addEventListener("click", function () { showGalaxy(false); });
window.addEventListener("popstate", function () { showGalaxy(false); });
window.addEventListener("keydown", function (e) { if (e.key === "Escape") showGalaxy(false); });

onMouse(galaxyBox, "pointermove", function (e) {
    galaxyMouseX = e.clientX;
    galaxyMouseY = e.clientY;
    isGalaxyHovered = isOnSky(e.target);
});
galaxyBox.addEventListener("pointerdown", function (e) { isGalaxyPressed = isOnSky(e.target); });
galaxyBox.addEventListener("pointerleave", function () { isGalaxyHovered = false; });
["pointerup", "pointercancel"].forEach(function (name) { window.addEventListener(name, function () { isGalaxyPressed = false; }); });
document.addEventListener("visibilitychange", function () {
    if (document.hidden) galaxyLoop.stop();
    else if (isGalaxyOpen) galaxyLoop.wake();
});

// not while you are busy with the form
function isOnSky(target) {
    return !target.closest(".mail, .status, button");
}
