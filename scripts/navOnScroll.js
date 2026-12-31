/*the nav types the command of the screen you are on*/
const navCommand = document.querySelector("#nav-command");
const screens = [...document.querySelectorAll(".screen")];
const screenPills = [...document.querySelectorAll(".nav-tabs a[href^='#']:not(.nav-menu)")];
const commandTypeDelay = 35;

let screenTops = [];
let currentScreen = null;
let commandTimer = null;

// types letter by letter
function typeCommand(command) {
    let length = 0;
    clearTimeout(commandTimer);

    function typeNext() {
        navCommand.textContent = command.slice(0, length);
        if (length < command.length) {
            length++;
            commandTimer = setTimeout(typeNext, commandTypeDelay);
        }
    }

    typeNext();
}

// the last screen that passed the middle is the active one
const navLoop = makeLoop(function () {
    let activeScreen = screens[0];
    screens.forEach(function (screen, index) {
        if (screenTops[index] - pagePlace.y < pagePlace.height / 2) activeScreen = screen;
    });

    if (activeScreen === currentScreen) return false;
    currentScreen = activeScreen;
    typeCommand(activeScreen.dataset.command);
    screenPills.forEach(function (pill) {
        pill.classList.toggle("is-active", pill.hash === `#${activeScreen.id}`);
    });
    return false;
});

window.addEventListener("scroll", navLoop.wake, { passive: true });
window.addEventListener("resize", navLoop.wake);
new ResizeObserver(function () {
    screenTops = screens.map(function (screen) { return screen.getBoundingClientRect().top + window.scrollY; });
    navLoop.wake();
}).observe(document.body);
