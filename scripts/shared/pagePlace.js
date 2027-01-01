/*where you are on the page, read once for every script that moves along*/
const pagePlace = { y: 0, length: 0, height: 0 };

function measurePage() {
    pagePlace.y = window.scrollY;
    pagePlace.height = window.innerHeight;
    pagePlace.length = Math.max(document.documentElement.scrollHeight - pagePlace.height, 0);
}

window.addEventListener("scroll", function () { pagePlace.y = window.scrollY; }, { passive: true });
window.addEventListener("resize", measurePage);
new ResizeObserver(measurePage).observe(document.body);
measurePage();
