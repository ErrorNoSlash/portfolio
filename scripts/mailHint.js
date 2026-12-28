/*mail links: if nothing opens after a click (no mail app set up), a small card (card.js) offers mail.html,
  with the address and a few open-source mail apps. a mail app opening takes the focus away from
  the page or hides it; if neither happens within a moment, the card shows*/

const mailHintText = {
    head: "Opende er niets?",
    body: "Misschien staat er geen mail-app ingesteld op dit toestel.",
    go: "Andere manieren om te mailen",
    close: "Sluiten",
    page: "mail.html"
};
let mailHint = null;
let mailHintTimer = 0;
let stopWatchingMail = function () { };

// the card (card.js): close it, or go to the page with other ways to mail (the suggested answer)
function showMailHint() {
    mailHint = mailHint || makeCard("mail", "status", mailHintText.head, mailHintText.body, [
        cardAnswer(mailHintText.close, function () { hideCard(mailHint); }),
        cardAnswer(mailHintText.go, mailHintText.page, true)
    ]);
    showCard(mailHint);
}

// call after a mail link was opened (the shell and the mail window open mail themselves, so they call it too)
function watchMailOpen() {
    // a second click starts over: the listeners of the first one go
    stopWatchingMail();
    hideCard(mailHint);
    function opened() {
        clearTimeout(mailHintTimer);
        window.removeEventListener("blur", opened);
        document.removeEventListener("visibilitychange", hidden);
    }
    function hidden() { if (document.hidden) opened(); }
    stopWatchingMail = opened;
    window.addEventListener("blur", opened);
    document.addEventListener("visibilitychange", hidden);
    mailHintTimer = setTimeout(function () {
        opened();
        if (document.hasFocus() && !document.hidden) showMailHint();
    }, 1600);
}

/* any mail link on the page */
document.addEventListener("click", function (e) {
    const link = e.target.closest && e.target.closest('a[href^="mailto:"]');
    if (link && !e.defaultPrevented) watchMailOpen();
});
