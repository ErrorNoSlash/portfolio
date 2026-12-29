/*the dot on the portrait that opens into three subjects*/
const statusPicker = document.querySelector("#status-picker");
const statusButtons = [...statusPicker.querySelectorAll("[role='radio']")];
const statusTip = statusPicker.querySelector(".status-tip");
const statusText = document.querySelector("#status-text");
const statusSubject = document.querySelector("#mail-subject");
const statusOpenDelay = 120;
const statusCloseDelay = 350;

let statusTimer = null;
let isStatusLocked = false;
// only a subject filled in here may be replaced
let filledSubject = "";

// opens the pill
function openStatus() {
    clearTimeout(statusTimer);
    statusPicker.classList.add("is-open");
}

// closes it again
function closeStatus() {
    clearTimeout(statusTimer);
    statusPicker.classList.remove("is-open", "has-tip");
}

// the label slides to a button
function nameStatus(button) {
    statusTip.textContent = button.getAttribute("aria-label");
    statusPicker.style.setProperty("--tip", statusButtons.indexOf(button));
    statusPicker.classList.add("has-tip");
}

// picks a subject and fills it in
function checkStatus(button) {
    statusButtons.forEach(function (one) {
        one.setAttribute("aria-checked", String(one === button));
        one.tabIndex = one === button ? 0 : -1;
    });
    statusText.textContent = button.dataset.line;
    if (!statusSubject.value || statusSubject.value === filledSubject) {
        filledSubject = button.dataset.subject;
        statusSubject.value = filledSubject;
        statusSubject.dispatchEvent(new Event("input"));
    }
    statusPicker.classList.remove("is-picked");
    void statusPicker.offsetWidth;
    statusPicker.classList.add("is-picked");
}

statusPicker.addEventListener("pointerenter", function (e) {
    if (e.pointerType !== "mouse" || isStatusLocked) return;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(openStatus, statusOpenDelay);
});
statusPicker.addEventListener("pointerleave", function (e) {
    if (e.pointerType !== "mouse") return;
    isStatusLocked = false;
    clearTimeout(statusTimer);
    statusPicker.classList.remove("has-tip");
    statusTimer = setTimeout(closeStatus, statusCloseDelay);
});

statusPicker.addEventListener("click", function (e) {
    const button = e.target.closest("[role='radio']");
    if (!statusPicker.classList.contains("is-open")) {
        isStatusLocked = false;
        openStatus();
        return;
    }
    if (!button) return;
    checkStatus(button);
    isStatusLocked = true;
    closeStatus();
});
document.addEventListener("pointerdown", function (e) {
    if (!statusPicker.contains(e.target)) closeStatus();
});

statusButtons.forEach(function (button) {
    button.addEventListener("pointerenter", function () { if (statusPicker.classList.contains("is-open")) nameStatus(button); });
    button.addEventListener("pointermove", function () { if (statusPicker.classList.contains("is-open")) nameStatus(button); });
});

statusPicker.addEventListener("focusin", function (e) {
    if (!e.target.matches(":focus-visible")) return;
    openStatus();
    nameStatus(e.target);
});
statusPicker.addEventListener("focusout", function (e) { if (!statusPicker.contains(e.relatedTarget)) closeStatus(); });
// the arrows move and pick
statusPicker.addEventListener("keydown", function (e) {
    const steps = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (e.key === "Escape") closeStatus();
    if (!steps[e.key]) return;
    e.preventDefault();
    const next = statusButtons[(statusButtons.indexOf(document.activeElement) + steps[e.key] + statusButtons.length) % statusButtons.length];
    checkStatus(next);
    next.focus();
    openStatus();
    nameStatus(next);
});
