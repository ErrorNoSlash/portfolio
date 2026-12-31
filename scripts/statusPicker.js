/*the dot on the portrait that opens into three things: save my contact, open the mail app, copy the address or the mail*/
const statusPicker = document.querySelector("#status-picker");
const statusButtons = [...statusPicker.querySelectorAll("button, a")];
const statusTip = statusPicker.querySelector(".status-tip");
const [statusLine, statusHint] = document.querySelector("#status-text").children;
const statusSubject = document.querySelector("#mail-subject");
const statusMessage = document.querySelector("#mail-body");
const statusAddress = document.querySelector("#mail-composer").dataset.mail;
const statusOpenDelay = 120;
const statusCloseDelay = 350;

let statusTimer = null;
let isStatusLocked = false;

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

// a day from now, the way you would say it here
function answerTime() {
    const time = new Date(Date.now() + 86400000).toLocaleTimeString("nl-BE", { timeZone: localZone, hour: "2-digit", minute: "2-digit" });
    return "schrijf nu, dan antwoord ik vóór morgen " + time;
}

function hasMail() {
    return Boolean(statusSubject.value.trim() || statusMessage.value.trim());
}

// copying takes the whole mail once there is one
function followMail() {
    statusPicker.querySelector("[data-does='copy']").setAttribute("aria-label", hasMail() ? "kopieer de mail" : "kopieer het adres");
}

const statusFirst = statusLine.textContent;
function greetStatus() {
    sayStatus(statusFirst, answerTime());
}

document.querySelector("#mail-composer").addEventListener("input", function () {
    followMail();
    if (!hasMail()) greetStatus();
});

// the label slides to a button
function nameStatus(button) {
    statusTip.textContent = button.getAttribute("aria-label");
    statusPicker.style.setProperty("--tip", statusButtons.indexOf(button));
    statusPicker.classList.add("has-tip");
}

function sayStatus(line, hint) {
    statusLine.textContent = line;
    statusHint.textContent = hint;
}

function sayCopied(isMail) {
    if (isMail) sayStatus("je mail is gekopieerd", "met mijn adres erbij, plak hem waar je wil");
    else sayStatus(statusAddress, "gekopieerd");
}

// for who writes mail in the browser: address, subject and text to paste
function copyMail() {
    const isMail = hasMail(), text = isMail ? `${statusAddress}\n${statusSubject.value}\n\n${statusMessage.value}` : statusAddress;
    function showError() { sayStatus(statusAddress, "kopiëren lukte niet, selecteer het hier"); }
    if (!navigator.clipboard) return showError();
    navigator.clipboard.writeText(text).then(function () { sayCopied(isMail); }, showError);
}

// the same as the button under the message
function openMail() {
    document.querySelector("#mail-composer").requestSubmit();
    sayStatus("je mail-app gaat open", hasMail() ? "je tekst staat er al in" : "mijn adres staat er al in");
}

const statusActions = {
    copy: copyMail,
    mail: openMail,
    save: function () { sayStatus("open het bestand", "dan sta ik in je contacten"); }
};

function pickStatus(button) {
    statusButtons.forEach(function (one) { one.classList.toggle("is-current", one === button); });
    statusPicker.classList.remove("is-picked");
    void statusPicker.offsetWidth;
    statusPicker.classList.add("is-picked");
    statusActions[button.dataset.does]();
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
    const button = e.target.closest("button, a");
    if (!statusPicker.classList.contains("is-open")) {
        e.preventDefault();
        isStatusLocked = false;
        openStatus();
        return;
    }
    if (!button) return;
    pickStatus(button);
    isStatusLocked = true;
    closeStatus();
});
document.addEventListener("pointerdown", function (e) {
    if (!statusPicker.contains(e.target)) closeStatus();
});

statusButtons.forEach(function (button) {
    button.addEventListener("pointermove", function () { if (statusPicker.classList.contains("is-open")) nameStatus(button); });
});

statusPicker.addEventListener("focusin", function (e) {
    if (!e.target.matches(":focus-visible")) return;
    openStatus();
    nameStatus(e.target);
});
statusPicker.addEventListener("focusout", function (e) { if (!statusPicker.contains(e.relatedTarget)) closeStatus(); });
statusPicker.addEventListener("keydown", function (e) { if (e.key === "Escape") closeStatus(); });

greetStatus();
followMail();
// the time in it stays right
document.addEventListener("visibilitychange", function () {
    if (!document.hidden && statusLine.textContent === statusFirst) greetStatus();
});
