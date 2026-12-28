// Estrellas reales, visibles a simple vista y que desde España nunca se ponen (dec > +54°)
// [HD, AR, DEC, magnitud, años luz, clase]
const ESTRELLAS = [
 [95689,"11h 03m 44s","+61° 45'",1.79,123,"K0"],[95418,"11h 01m 50s","+56° 23'",2.37,80,"A1"],
 [112185,"12h 54m 02s","+55° 58'",1.77,83,"A1"],[116656,"13h 23m 56s","+54° 56'",2.23,83,"A2"],
 [106591,"12h 15m 26s","+57° 02'",3.31,81,"A3"],[131873,"14h 50m 42s","+74° 09'",2.08,131,"K4"],
 [137422,"15h 20m 44s","+71° 50'",3.00,487,"A3"],[432,"00h 09m 11s","+59° 09'",2.28,55,"F2"],
 [3712,"00h 40m 30s","+56° 32'",2.24,228,"K0"],[5394,"00h 56m 43s","+60° 43'",2.47,550,"B0"],
 [8538,"01h 25m 49s","+60° 14'",2.68,99,"A5"],[11415,"01h 54m 24s","+63° 40'",3.37,410,"B3"],
 [203280,"21h 18m 35s","+62° 35'",2.45,49,"A8"],[222404,"23h 39m 21s","+77° 38'",3.21,45,"K1"],
 [205021,"21h 28m 40s","+70° 34'",3.23,690,"B1"],[123299,"14h 04m 23s","+64° 23'",3.65,303,"A0"],
 [155763,"17h 08m 47s","+65° 43'",3.17,330,"B6"],[180711,"19h 12m 33s","+67° 40'",3.07,97,"G9"],
 [137759,"15h 24m 56s","+58° 58'",3.29,101,"K2"],[100029,"11h 31m 24s","+69° 20'",3.85,330,"M0"]
];
// Líneas de constelación (por número HD): Osa Mayor y Casiopea
const LINEAS = [[95689,95418],[95689,106591],[106591,112185],[112185,116656],[432,3712],[3712,5394],[5394,8538],[8538,11415]];

function elegirEstrella() {
    return datosEstrella(Math.floor(Math.random() * ESTRELLAS.length));
}

// Estrellas vendidas antes (coordenadas al azar): a cada código le toca siempre la misma estrella real.
// No cambia nada en la base de datos, solo lo que se muestra.
function estrellaReal(star) {
    if (ESTRELLAS.some(e => e[1] === star.ra && e[2] === star.dec)) return star;
    const n = [...String(star.id)].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 100003, 0);
    return { ...star, ...datosEstrella(n % ESTRELLAS.length) };
}

function datosEstrella(i) {
    const [hd, ra, dec, mag, al, clase] = ESTRELLAS[i];
    const temps = { B: 15000, A: 8500, F: 7000, G: 5000, K: 4400, M: 3800 };
    const lum = Math.pow(10, (4.83 - (mag - 5 * Math.log10(al / 32.6))) / 2.5);
    return { official: "HD " + hd, ra, dec, distance: al + " A.L.", spectral: clase,
             temp: temps[clase[0]] + " K", appMag: mag.toFixed(2), lum: Math.round(lum) + " Soles" };
}

// Cúpula del cielo: centro = encima de ti, borde = horizonte
function dibujarCielo(lat, lon, objetivo) {
    const pos = (a) => {
        const r = (90 - a.alt) / 90 * 140, z = a.az * Math.PI / 180;
        return [160 - r * Math.sin(z), 160 - r * Math.cos(z)];
    };
    const puntos = {};
    ESTRELLAS.forEach(([hd, ra, dec, mag]) => {
        const c = getAltAz(lat, lon, parseCoordToDeg(ra, true), parseCoordToDeg(dec, false));
        if (c.alt > 0) puntos[hd] = [...pos(c), mag];
    });
    let svg = '<svg class="cielo" viewBox="0 0 320 320" role="img" aria-label="Mapa del cielo con tu estrella marcada">'
            + '<circle cx="160" cy="160" r="140" fill="#050a1c" stroke="#d4af37" stroke-opacity=".6"/>';
    for (let i = 0; i < 180; i++) { // polvo de estrellas de fondo (decorativo)
        const r = 138 * Math.sqrt(Math.random()), t = Math.random() * 6.283;
        svg += `<circle cx="${160 + r * Math.cos(t)}" cy="${160 + r * Math.sin(t)}" r="${Math.random() * .8 + .2}" fill="#fff" opacity="${Math.random() * .5 + .1}"/>`;
    }
    LINEAS.forEach(([a, b]) => {
        if (puntos[a] && puntos[b]) svg += `<line x1="${puntos[a][0]}" y1="${puntos[a][1]}" x2="${puntos[b][0]}" y2="${puntos[b][1]}" stroke="#8fb4ff" stroke-opacity=".35"/>`;
    });
    Object.values(puntos).forEach(([x, y, m]) => svg += `<circle cx="${x}" cy="${y}" r="${5 - m}" fill="#eaf1ff"/>`);
    const [x, y] = pos(objetivo);
    svg += `<line x1="160" y1="160" x2="${x}" y2="${y}" stroke="#d4af37" stroke-dasharray="3 5"/>`
         + `<circle class="pulso" cx="${x}" cy="${y}" r="12" fill="none" stroke="#f5d76e" stroke-width="2"/>`
         + `<circle cx="${x}" cy="${y}" r="5" fill="#ffe9a3"/>`;
    [["N",160,14],["S",160,315],["E",8,164],["O",312,164]].forEach(([t, tx, ty]) =>
        svg += `<text x="${tx}" y="${ty}" fill="#d4af37" font-size="13" text-anchor="middle">${t}</text>`);
    return svg + '</svg>';
}

// ===== MODO APUNTAR: el cielo se mueve con el móvil =====
let pararVisor = null;

async function abrirVisor(boton, lat, lon, raDeg, decDeg) {
    const estado = document.getElementById('visorEstado');
    try { // iPhone exige pedir permiso desde un toque
        if (typeof DeviceOrientationEvent.requestPermission === 'function' &&
            await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0;
    } catch (e) { estado.textContent = 'Sin permiso de movimiento. Guíate con el mapa de arriba.'; return; }
    if (pararVisor) pararVisor();

    const lienzo = document.getElementById('visor'), g = lienzo.getContext('2d'), R = Math.PI / 180;
    lienzo.style.display = 'block'; boton.style.display = 'none';
    estado.textContent = 'Pon el móvil plano un segundo y luego apunta al cielo.';

    const vector = (az, alt) => [Math.cos(alt * R) * Math.sin(az * R), Math.cos(alt * R) * Math.cos(az * R), Math.sin(alt * R)];
    const enCielo = (ra, dec) => { const c = getAltAz(lat, lon, ra, dec); return vector(c.az, c.alt); };
    const meta = enCielo(raDeg, decDeg), estrellas = {};
    ESTRELLAS.forEach(([hd, ra, dec, mag]) => estrellas[hd] = { v: enCielo(parseCoordToDeg(ra, true), parseCoordToDeg(dec, false)), mag });
    const fondo = Array.from({ length: 600 }, () => vector(Math.random() * 360, Math.asin(Math.random() * 2 - 1) / R));

    let giro = null, desfase = null, encontrada = false;
    function mover(e) {
        if (e.beta === null || e.alpha === null) return;
        if (typeof e.webkitCompassHeading === 'number') { // iPhone: calibramos el norte con el móvil plano
            if (Math.abs(e.beta) < 45 && Math.abs(e.gamma) < 45) desfase = 360 - e.webkitCompassHeading - e.alpha;
            if (desfase === null) return;
            giro = [e.alpha + desfase, e.beta, e.gamma];
        } else if (e.absolute) giro = [e.alpha, e.beta, e.gamma];
        else return;
        requestAnimationFrame(pintar);
    }
    function pintar() {
        if (!lienzo.isConnected || lienzo.offsetParent === null) return parar(); // salió del localizador
        const [a, b, c] = giro.map(n => n * R), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
        // Ejes del móvil en el mundo: derecha, arriba y hacia donde mira la cámara trasera
        const ejes = [[ca * cc - sa * sb * sc, sa * cc + ca * sb * sc, -cb * sc], [-sa * cb, ca * cb, sb],
                      [-(ca * sc + sa * sb * cc), -(sa * sc - ca * sb * cc), -cb * cc]];
        const local = v => ejes.map(e => e[0] * v[0] + e[1] * v[1] + e[2] * v[2]);
        const punto = ([x, y, z]) => z > .5 ? [160 + x / z * 260, 160 - y / z * 260] : null;
        const circulo = (p, r, color) => { g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fillStyle = color; g.fill(); };

        g.fillStyle = '#050a1c'; g.fillRect(0, 0, 320, 320);
        fondo.forEach(v => { const p = punto(local(v)); if (p) circulo(p, .9, 'rgba(255,255,255,.45)'); });
        g.strokeStyle = 'rgba(143,180,255,.4)'; g.lineWidth = 1;
        LINEAS.forEach(([i, j]) => {
            const p = punto(local(estrellas[i].v)), q = punto(local(estrellas[j].v));
            if (p && q) { g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }
        });
        Object.values(estrellas).forEach(s => { const p = punto(local(s.v)); if (p) circulo(p, 5.5 - s.mag, '#eaf1ff'); });

        const m = local(meta), p = punto(m), distancia = Math.acos(Math.max(-1, Math.min(1, m[2]))) / R;
        g.strokeStyle = '#f5d76e'; g.lineWidth = 2;
        g.beginPath(); g.arc(160, 160, 30, 0, 7); g.stroke(); // mira central
        if (p && p[0] > 10 && p[0] < 310 && p[1] > 10 && p[1] < 310) {
            circulo(p, 16, 'rgba(245,215,110,.25)'); circulo(p, 6, '#ffe9a3');
        } else { // flecha que señala hacia dónde girar
            g.save(); g.translate(160, 160); g.rotate(Math.atan2(-m[1], m[0])); g.fillStyle = '#f5d76e';
            g.beginPath(); g.moveTo(140, 0); g.lineTo(112, -16); g.lineTo(112, 16); g.fill(); g.restore();
        }
        const ahora = distancia < 7;
        if (ahora && !encontrada && navigator.vibrate) navigator.vibrate([60, 40, 120]);
        encontrada = ahora;
        estado.textContent = ahora ? '✦ ¡Ahí está tu estrella! ✦' : `Sigue la flecha: estás a ${Math.round(distancia)}°`;
    }
    function parar() {
        window.removeEventListener('deviceorientation', mover);
        window.removeEventListener('deviceorientationabsolute', mover);
    }
    window.addEventListener('deviceorientation', mover);
    window.addEventListener('deviceorientationabsolute', mover);
    pararVisor = parar;
    setTimeout(() => { if (!giro && lienzo.isConnected) estado.textContent = 'Si no se mueve, pon el móvil plano unos segundos. Si sigue igual, usa el mapa de arriba.'; }, 4000);
}

function botonVisor(lat, lon, raDeg, decDeg) {
    if (!window.DeviceOrientationEvent || !('ontouchstart' in window)) return '';
    return `<button class="buy" onclick="abrirVisor(this,${lat},${lon},${raDeg},${decDeg})">Buscarla apuntando con el móvil</button>`
         + '<canvas id="visor" width="320" height="320" class="cielo" style="display:none;border-radius:50%;border:1px solid #d4af37"></canvas><p id="visorEstado" aria-live="polite"></p>';
}
