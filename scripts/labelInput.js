/*cuts the labels of the fields into letters and measures them*/
const labelFields = [...document.querySelectorAll(".label-field")];

function measureLabels() {
    labelFields.forEach(function (field) {
        field.style.setProperty("--label-width", field.querySelector("label").offsetWidth + "px");
    });
}

labelFields.forEach(function (field) {
    const label = field.querySelector("label");
    const letters = [...label.textContent].map(function (letter, index) {
        const span = document.createElement("span");
        span.textContent = letter;
        span.style.setProperty("--i", index);
        return span;
    });
    label.replaceChildren(...letters);
});

measureLabels();
document.fonts.ready.then(measureLabels);
window.addEventListener("resize", measureLabels);
