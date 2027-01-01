/*the signature that writes itself*/
function sign(signature) {
    signature.classList.remove("is-signing");
    void signature.offsetWidth;
    signature.classList.add("is-signing");
}

const signatures = document.querySelectorAll(".signature");
document.documentElement.classList.add("can-sign");
signatures.forEach(function (signature) {
    signature.addEventListener("click", function () { sign(signature); });
});
onceInView(signatures, 0.7, function (signature) {
    setTimeout(sign, document.querySelector(".appear") ? 1500 : 200, signature);
});
