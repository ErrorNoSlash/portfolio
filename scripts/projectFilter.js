/*the projects page: the pills above the list show every project or one kind (web, systeem, server);
  the line next to them says how many are shown*/
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const projectRows = [...document.querySelectorAll(".project-row")];
const projectsFound = document.querySelector("#projects-found");

function showKind(kind) {
    let shown = 0;
    projectRows.forEach(function (row) {
        const visible = kind === "all" || row.dataset.kind === kind;
        row.hidden = !visible;
        if (visible) shown++;
    });
    filterButtons.forEach(function (button) {
        const active = button.dataset.filter === kind;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
    });
    projectsFound.textContent = "> " + shown + (shown === 1 ? " project" : " projecten") + " gevonden";
}

filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        showKind(button.dataset.filter);
    });
});
