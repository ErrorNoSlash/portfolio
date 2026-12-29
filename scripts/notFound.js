/*shows the path that does not exist*/
let missingPath = location.pathname;

try {
    missingPath = decodeURIComponent(missingPath);
} catch (error) { }

if (missingPath && missingPath !== "/") {
    document.querySelector("#missing-path").textContent = `.${missingPath}`;
    document.querySelector("#nav-command").textContent = `cd .${missingPath}`;
    document.querySelector(".page-head").dataset.command = `cd .${missingPath}`;
}
