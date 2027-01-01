/*the two fields: opens your own mail app with what you wrote*/
const mailForm = document.querySelector("#mail-composer");
const subjectField = mailForm.querySelector("[name='subject']");
const messageField = mailForm.querySelector("[name='body']");
const defaultSubject = subjectField.dataset.default;

mailForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const subject = subjectField.value.trim() || defaultSubject;
    const body = messageField.value.trim();
    let mailLink = `mailto:${mailForm.dataset.mail}?subject=${encodeURIComponent(subject)}`;
    if (body) mailLink += `&body=${encodeURIComponent(body.replace(/\n/g, "\r\n"))}`;

    window.location.href = mailLink;
    watchMailOpen();
});
