/*my local time and how far it is from yours*/
const localTime = document.querySelector("#local-time");
const localPart = document.querySelector("#local-part");
const localAhead = document.querySelector("#local-ahead");
const localZone = "Europe/Brussels";
// the numbers get thin under the mouse like the title
const localWave = makeThinTitle(localTime);
const localFormat = new Intl.DateTimeFormat("en-GB", { timeZone: localZone, year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

// how many hours my clock is ahead of the one of the visitor
function hoursAhead(now, parts) {
    const mine = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    const yours = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes());
    return Math.round((mine - yours) / 900000) / 4;
}

// writes the time
function showLocalTime() {
    const now = new Date();
    const parts = Object.fromEntries(localFormat.formatToParts(now).map(function (part) { return [part.type, Number(part.value)]; }));
    const ahead = hoursAhead(now, parts), hours = String(Math.abs(ahead)).replace(".", ",");
    localWave.write(`${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`);
    localPart.textContent = ["nacht", "ochtend", "middag", "avond"][Math.floor(parts.hour / 6)] + " in belgië";
    localAhead.textContent = ahead === 0 ? "zelfde uur als bij jou" : `${hours} uur ${ahead > 0 ? "later" : "vroeger"} dan bij jou`;
}

// again when the next minute starts
function tickLocalTime() {
    showLocalTime();
    setTimeout(tickLocalTime, 60000 - Date.now() % 60000 + 50);
}

tickLocalTime();
document.addEventListener("visibilitychange", function () { if (!document.hidden) showLocalTime(); });
