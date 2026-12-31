/*flies through a round door into a layer: the scene comes closer until the door fills the screen, and back*/
const flightFade = 0.13; // the layer appears in the door first, this part of the way
const flightArrive = 0.72; // from here on the door fills the screen
const flightEdge = 0.955; // the layer is a bit smaller than the door, so its edge stays visible

// a lighter start and end
function softStep(value) {
    return value * value * (3 - 2 * value);
}

// move gets how far you are from 0 to 1, land gets on which side you are
function makeFlight({ door, scene, layer, timeIn, timeOut, move, land }) {
    let flight = null, path = 0;

    function go(isGoingIn) {
        if (flight) flight.stop();
        const box = door.getBoundingClientRect(), sceneBox = scene.getBoundingClientRect();
        const zoom = sceneBox.width / scene.offsetWidth, radius = box.width / 2 / zoom * flightEdge;
        const x = box.left + box.width / 2, y = box.top + box.height / 2;
        const most = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) / radius * 1.05;
        const start = path, way = (isGoingIn ? 1 : 0) - start;
        scene.style.transformOrigin = `${(x - sceneBox.left) / zoom}px ${(y - sceneBox.top) / zoom}px`;
        document.body.classList.remove("is-landing");
        document.body.classList.add("is-flying");

        function fly(time) {
            path = start + way * time;
            const scale = Math.pow(most, softStep(clamp((path - flightFade) / (flightArrive - flightFade))));
            scene.style.transform = `scale(${scale.toFixed(4)})`;
            layer.style.clipPath = `circle(${(radius * scale).toFixed(2)}px at ${x.toFixed(2)}px ${y.toFixed(2)}px)`;
            layer.style.opacity = clamp(path / flightFade).toFixed(3);
            move(softStep(clamp((path - flightFade) / (1 - flightFade))));
        }

        fly(0);
        flight = playFor(Math.max(1, (isGoingIn ? timeIn : timeOut) * Math.abs(way)), fly, function () {
            flight = null;
            document.body.classList.remove("is-flying");
            document.body.classList.toggle("is-landing", !isGoingIn);
            land(isGoingIn);
            scene.style.transform = layer.style.clipPath = layer.style.opacity = "";
        });
    }

    return { go: go };
}
