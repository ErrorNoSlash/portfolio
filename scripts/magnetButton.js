/*the most important buttons lean to the mouse when it comes close and spring back*/
const magnetReach = 110;
const magnetPull = 0.28;
const magnetButtons = [...document.querySelectorAll("[data-magnet]")].map(function (button) {
    return { button: button, x: 0, y: 0, speedX: 0, speedY: 0, goalX: 0, goalY: 0 };
});

const magnetSpring = makeLoop(function (now, frames) {
    let isMoving = false;
    const time = Math.min(frames, 2) / 60;
    magnetButtons.forEach(function (magnet) {
        for (let step = 0; step < 4; step++) {
            magnet.speedX += ((magnet.goalX - magnet.x) * 650 - magnet.speedX * 38) * time / 4;
            magnet.speedY += ((magnet.goalY - magnet.y) * 650 - magnet.speedY * 38) * time / 4;
            magnet.x += magnet.speedX * time / 4;
            magnet.y += magnet.speedY * time / 4;
        }
        const isStill = Math.abs(magnet.goalX - magnet.x) + Math.abs(magnet.goalY - magnet.y) < 0.05 && Math.abs(magnet.speedX) + Math.abs(magnet.speedY) < 1;
        if (isStill) {
            magnet.x = magnet.goalX;
            magnet.y = magnet.goalY;
        } else isMoving = true;
        magnet.button.style.translate = magnet.x || magnet.y ? `${magnet.x.toFixed(2)}px ${magnet.y.toFixed(2)}px` : "";
    });
    return isMoving;
});

function releaseMagnets() {
    magnetButtons.forEach(function (magnet) { magnet.goalX = magnet.goalY = 0; });
    magnetSpring.wake();
}

onMouse(window, "pointermove", function (e) {
    magnetButtons.forEach(function (magnet) {
        const box = magnet.button.getBoundingClientRect();
        // from the middle of the button where it stands without the pull
        const dx = e.clientX - (box.left + box.width / 2 - magnet.x), dy = e.clientY - (box.top + box.height / 2 - magnet.y);
        const gap = Math.hypot(Math.max(0, Math.abs(dx) - box.width / 2), Math.max(0, Math.abs(dy) - box.height / 2));
        const near = clamp(1 - gap / magnetReach);
        if (!near && !magnet.goalX && !magnet.goalY) return;
        magnet.goalX = dx * magnetPull * near;
        magnet.goalY = dy * magnetPull * near;
        magnetSpring.wake();
    });
});
document.documentElement.addEventListener("pointerleave", releaseMagnets);
window.addEventListener("scroll", releaseMagnets, { passive: true });
