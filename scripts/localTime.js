/*my local time on the contact screen*/
const localTimeField = document.querySelector("#local-time");
const localTimeZone = "Europe/Brussels";

let belgianClock = null;

// writes the time and the part of the day
function showLocalTime() {
    belgianClock = belgianClock || new Intl.DateTimeFormat("nl-BE", { timeZone: localTimeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const parts = belgianClock.formatToParts(new Date());
    const hour = Number(parts.find(function (part) { return part.type === "hour"; }).value);
    const minute = Number(parts.find(function (part) { return part.type === "minute"; }).value);
    const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

    let partOfDay = "nacht";
    if (hour >= 6) partOfDay = "ochtend";
    if (hour >= 12) partOfDay = "middag";
    if (hour >= 18) partOfDay = "avond";

    localTimeField.textContent = `${time} (${partOfDay})`;
}

// again when the next minute starts
function tickLocalTime() {
    showLocalTime();
    setTimeout(tickLocalTime, 60000 - (Date.now() % 60000) + 50);
}

if ("requestIdleCallback" in window) requestIdleCallback(tickLocalTime, { timeout: 2000 });
else setTimeout(tickLocalTime, 0);
