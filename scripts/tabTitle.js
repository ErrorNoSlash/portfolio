/*controls the typing and deleting terminal text in the browser tab*/
const tabCommands = ["hallo, wereld", "ls ./projecten", "cat over.txt", "sudo zeg hallo", "ping dias"];
// the name stays in front, so bookmarks, history and search results always say whose page it is
const tabName = "Dias Stas \u00b7 ";
const tabPrompt = "~$ ";
const tabCursor = "\u2588";

const typingDelay = 110;
const deletingDelay = 55;
const blinkDelay = 500;
const blinksAfterTyping = 4;
const blinksAfterDeleting = 2;

let commandIndex = 0;
let typedLength = 0;
let isDeleting = false;
let blinksLeft = 0;
let isCursorVisible = true;

// writes the prompt, the typed part of the command and the cursor in the tab
function showTabTitle() {
    const typedText = tabCommands[commandIndex].slice(0, typedLength);
    document.title = tabName + tabPrompt + typedText + (isCursorVisible ? tabCursor : "");
}

// one step: blink, type a letter, delete a letter or go to the next command
function tick() {
    const command = tabCommands[commandIndex];
    let delay = blinkDelay;

    if (blinksLeft > 0) {
        blinksLeft--;
        isCursorVisible = !isCursorVisible;
    } else {
        isCursorVisible = true;

        if (!isDeleting && typedLength < command.length) {
            typedLength++;
            delay = typingDelay;
        } else if (!isDeleting) {
            isDeleting = true;
            blinksLeft = blinksAfterTyping;
        } else if (typedLength > 0) {
            typedLength--;
            delay = deletingDelay;
        } else {
            isDeleting = false;
            commandIndex = (commandIndex + 1) % tabCommands.length;
            blinksLeft = blinksAfterDeleting;
        }
    }

    showTabTitle();
    setTimeout(tick, delay);
}

/* start typing in the tab title (not inside the small live preview: that page has no tab of its own) */
if (window.self === window.top && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) tick();
