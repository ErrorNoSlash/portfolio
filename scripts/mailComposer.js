/*the mail window: updates the command and opens your own mail app*/
const mailForm = document.querySelector("#mail-composer");
const subjectField = mailForm.querySelector("[name='subject']");
const messageField = mailForm.querySelector("[name='body']");
const commandSubject = mailForm.querySelector("#compose-preview");
const defaultSubject = subjectField.dataset.default;

subjectField.addEventListener("input", function () {
    commandSubject.textContent = subjectField.value.trim() || defaultSubject;
});

mailForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const subject = subjectField.value.trim() || defaultSubject;
    const body = messageField.value.trim();
    let mailLink = `mailto:${mailForm.dataset.mail}?subject=${encodeURIComponent(subject)}`;
    if (body) mailLink += `&body=${encodeURIComponent(body)}`;

    window.location.href = mailLink;
    watchMailOpen();
});
