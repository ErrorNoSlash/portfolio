/*shows the socials on a first tap, the second one opens the link page*/
const socials = document.querySelector(".footer-links");
const socialsLink = socials.querySelector(".footer-links-word");
let isSocialsTouch = false;

socials.addEventListener("pointerdown", function (e) { isSocialsTouch = e.pointerType !== "mouse"; });

socialsLink.addEventListener("click", function (e) {
    if (!isSocialsTouch || socials.classList.contains("is-open")) return;
    e.preventDefault();
    socials.classList.add("is-open");
});

document.addEventListener("pointerdown", function (e) {
    if (!socials.contains(e.target)) socials.classList.remove("is-open");
});
document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    socials.classList.remove("is-open");
    if (socials.contains(document.activeElement)) document.activeElement.blur();
});
