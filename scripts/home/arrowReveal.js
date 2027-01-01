/*measures how far the badge of a project button has to grow*/
document.querySelectorAll(".reveal-button").forEach(function (button) {
    const badge = button.querySelector(".reveal-badge");

    function measureReveal() {
        const width = button.offsetWidth, height = button.offsetHeight, size = badge.offsetWidth;
        if (!width || !size) return;
        const x = badge.offsetLeft + size / 2, y = badge.offsetTop + size / 2;
        const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
        button.style.setProperty("--reveal-cover", (reach * 2.04 / size).toFixed(3));
        button.style.setProperty("--reveal-travel", (width / 2 - x).toFixed(1) + "px");
    }

    new ResizeObserver(measureReveal).observe(button);
});
