// --- INICIALIZACIÓN, COOKIES Y FASE 1 (CRO) ---
document.addEventListener("DOMContentLoaded", () => {
    // 1. Gestión de Cookies
    if (!localStorage.getItem("cookiesAccepted")) {
        document.getElementById("cookieBanner").style.display = "flex";
    }

    // 2. FASE 1: LÓGICA DEL BUSCADOR (Micro-compromiso)
    const btnBuscar = document.getElementById('btn-buscar-estrella'); 
    if (btnBuscar) {
        btnBuscar.addEventListener('click', function(e) {
            const inputNombre = document.getElementById('nombre-estrella') || document.getElementById('inputStarName'); 
            
            if(inputNombre && inputNombre.value.trim() === '') {
                pedirNombre();
                return;
            }

            e.preventDefault(); 
            medir('buscar_coordenadas');

            const loader = document.getElementById('loader-estrella');
            if(loader) {
                this.style.display = 'none'; 
                loader.style.display = 'block'; 

                setTimeout(() => {
                    loader.style.display = 'none';
                    document.getElementById('banner-urgencia').style.display = 'block';
                }, 2500); 
            }
        });
    }
});

function acceptCookies() {
    localStorage.setItem("cookiesAccepted", "true");
    document.getElementById("cookieBanner").style.display = "none";
    cargarClarity();
}

function rejectCookies() {
    localStorage.setItem("cookiesAccepted", "false");
    document.getElementById("cookieBanner").style.display = "none";
}

const legalTexts = {
    'Aviso Legal': `
        <strong style="color: var(--gold-main);">1. Datos Identificativos</strong><br>
        En cumplimiento del artículo 10 de la Ley 34/2002, de 11 de julio, de Servicios de la Sociedad de la Información y Comercio Electrónico (LSSI-CE), le informamos que este sitio web es operado por Carlos Martínez Serrano, con NIF 25095321K, domicilio en calle Doctor Rodríguez Fornos, 21. Contacto: suport.novaregistry@gmail.com.<br><br>
        <strong style="color: var(--gold-main);">2. Naturaleza del Servicio</strong><br>
        NovaRegistry ofrece un servicio de archivo astrométrico de carácter conmemorativo. Los nombres asignados a los cuerpos celestes a través de nuestra plataforma se archivan en nuestra base de datos privada. Este servicio <strong>NO</strong> cuenta con reconocimiento oficial por parte de la Unión Astronómica Internacional (IAU).
        <br><br>
        <strong style="color: var(--gold-main);">3. Preguntas frecuentes</strong><br>
        <b>¿Es un nombre oficial?</b> No. Es un regalo simbólico en nuestro registro privado.<br>
        <b>¿Cuánto tarda?</b> El PDF, al momento. El envío físico, de 7 a 9 días laborables.<br>
        <b>¿Puedo devolverlo?</b> Es un producto personalizado y no admite desistimiento. Si llega dañado o con errores, lo solucionamos.
    `,
    'Política de Privacidad': `
        <strong style="color: var(--gold-main);">1. Responsable del Tratamiento</strong><br>
        En cumplimiento con el Reglamento (UE) 2016/679 (RGPD), le informamos que Carlos Martínez Serrano es el responsable del tratamiento. Tratamos los datos que facilitas (nombre elegido, datos de envío y contacto) para gestionar tu pedido. Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a suport.novaregistry@gmail.com, y reclamar ante la Agencia Española de Protección de Datos.<br><br>
        <strong style="color: var(--gold-main);">2. Cookies y Análisis</strong><br>
        Utilizamos cookies de terceros (como Stripe) estrictamente necesarias para procesar pagos seguros en la plataforma. Además, usamos Microsoft Clarity para analizar cómo se usa la web (clics, desplazamiento y grabaciones de sesión).
    `,
    'Términos y Condiciones': `
        <strong style="color: var(--gold-main);">1. Objeto y Desistimiento</strong><br>
        De acuerdo con el artículo 103 de la Ley General para la Defensa de los Consumidores y Usuarios, el derecho de desistimiento <strong>NO es aplicable</strong> a bienes confeccionados conforme a las especificaciones del consumidor (artículos personalizados). No se admiten devoluciones ni cambios de opinión una vez realizado el pedido.<br><br>
        <strong style="color: var(--gold-main);">2. Productos defectuosos o erróneos</strong><br>
        Lo anterior no afecta a tu garantía legal. Si el producto llega dañado, defectuoso o no coincide con lo que pediste, escríbenos a suport.novaregistry@gmail.com y lo solucionaremos.
    `
};

function openLegalModal(type) {
    document.getElementById('legalTitle').innerText = type;
    document.getElementById('legalContent').innerHTML = legalTexts[type];
    document.getElementById('legalModal').style.display = 'flex';
}

// --- FIREBASE INICIALIZACIÓN ---
const firebaseConfig = {
    apiKey: "AIzaSyD5F10FeOf1cAO_6j3v_OR8WHIxw-lQo6w",
    authDomain: "novagetristy.firebaseapp.com",
    projectId: "novagetristy",
    storageBucket: "novagetristy.firebasestorage.app",
    messagingSenderId: "428175556961",
    appId: "1:428175556961:web:2f227bdd521a8994b34520"
};
// Si Firebase no carga, la compra debe seguir funcionando
let db = null;
try {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
} catch (e) {
    console.warn('Firebase no disponible', e);
}
async function downloadPDF() {
    const certificado = document.getElementById('pdf-content');
    const contenedor = document.querySelector('.cert-scroll-container');
    const btn = document.getElementById('downloadPdfBtn');
    const starCode = document.getElementById('certId').innerText || "Documento";

    // 1. Efecto en el botón
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-sync fa-spin"></i> Procesando...';
    btn.style.pointerEvents = 'none';

    // 2. CREAMOS UNA "CORTINA" ELEGANTE PARA OCULTAR EL PARPADEO
    const cortina = document.createElement('div');
    cortina.innerHTML = `
        <div class="spinner" style="margin: 0 auto 20px auto; width: 50px; height: 50px; border-top-color: #d4af37;"></div>
        <h3 style="color: #d4af37; font-family: 'Cinzel', serif; font-size: 1.2rem; margin-bottom: 10px;">Preparando tu certificado</h3>
        <p style="color: #fff; font-family: 'Montserrat', sans-serif; font-size: 0.9rem;">Compilando coordenadas astrométricas en alta resolución...</p>
    `;
    cortina.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(2,4,10,0.95); backdrop-filter:blur(10px); z-index:99999; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:20px;';
    document.body.appendChild(cortina);

    try {
        // 3. Oculto tras la cortina, estiramos el certificado a tamaño real
        certificado.style.setProperty('zoom', '1', 'important');
        contenedor.style.setProperty('height', 'auto', 'important');
        contenedor.style.setProperty('overflow', 'visible', 'important');

        // Pausa de 0.3s para que el navegador aplique el tamaño
        await new Promise(resolve => setTimeout(resolve, 300));

        const options = {
            margin: 0,
            filename: `Certificado_NovaRegistry_${starCode}.pdf`,
            image: { type: 'jpeg', quality: 1.0 },
            html2canvas: { scale: 2, useCORS: true, logging: false, scrollY: 0 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        // Generamos el PDF
        await html2pdf().set(options).from(certificado).save();

    } catch (error) {
        console.error("Error crítico en PDF:", error);
        alert("Hubo un error al generar el archivo. Por favor, inténtelo de nuevo.");
    } finally {
        // 4. Volvemos a encoger el certificado a su vista de móvil
        certificado.style.removeProperty('zoom');
        contenedor.style.removeProperty('height');
        contenedor.style.removeProperty('overflow');

        // 5. Retiramos la cortina visual y restauramos el botón
        document.body.removeChild(cortina);
        btn.innerHTML = originalText;
        btn.style.pointerEvents = 'auto';
    }
}
function toggleMenu() { document.querySelector('.nav-links').classList.toggle('active'); }

function showSection(sectionId) {
    document.querySelectorAll('section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.nav-links a').forEach(link => link.classList.remove('active-link'));
    document.getElementById(sectionId).classList.add('active');
    document.querySelector('.nav-links').classList.remove('active');
    
    // CAMBIO EFECTUADO: Llevamos el scroll arriba del todo instantáneamente
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    
    if(sectionId === 'home') document.getElementById('link-home').classList.add('active-link');
    if(sectionId === 'firmamento') {
        document.getElementById('link-firm').classList.add('active-link');
        if(!canvasInitialized) initBackgroundSky();
    }
    if(sectionId === 'mystar') document.getElementById('link-mystar').classList.add('active-link');
    if(sectionId === 'ia-locator') document.getElementById('link-ia').classList.add('active-link');
}

// --- SISTEMA VR / PARALLAX ---
const canvas = document.getElementById('skyCanvas');
const ctx = canvas.getContext('2d');
let backgroundStars = [];
let canvasInitialized = false;
let rotAngle = 0, targetOffsetX = 0, targetOffsetY = 0, currentOffsetX = 0, currentOffsetY = 0;

window.addEventListener('mousemove', (e) => {
    const centerX = window.innerWidth / 2; const centerY = window.innerHeight / 2;
    targetOffsetX = (e.clientX - centerX) * 0.05; targetOffsetY = (e.clientY - centerY) * 0.05;
});

function initBackgroundSky() {
    canvasInitialized = true; resizeCanvas(); window.addEventListener('resize', resizeCanvas);
    const spectralColors = ['#9bb0ff', '#aabfff', '#ffffff', '#ffebca', '#ffcc6f', '#ff9632', '#ff2a00'];
    for(let i=0; i<800; i++) {
        let size = Math.random() * 2 + 0.2; let color = spectralColors[Math.floor(Math.random() * spectralColors.length)];
        backgroundStars.push({ x: Math.random() * 3000 - 1500, y: Math.random() * 3000 - 1500, z: Math.random() * 2 + 0.1, size: size, baseColor: color, alpha: Math.random() * 0.8 + 0.2 });
    }
    renderAmbientSky();
}

function resizeCanvas() { if(canvas.parentElement) { canvas.width = canvas.parentElement.clientWidth; canvas.height = canvas.parentElement.clientHeight; } }
function renderAmbientSky() {
    ctx.fillStyle = 'rgba(1, 2, 5, 0.4)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width / 2; const cy = canvas.height / 2;
    rotAngle += 0.00015; const sinA = Math.sin(rotAngle); const cosA = Math.cos(rotAngle);
    currentOffsetX += (targetOffsetX - currentOffsetX) * 0.05; currentOffsetY += (targetOffsetY - currentOffsetY) * 0.05;

    backgroundStars.forEach(star => {
        const rotX = star.x * cosA - star.y * sinA; const rotY = star.y * cosA + star.x * sinA;
        const screenX = rotX + cx + (currentOffsetX * star.z); const screenY = rotY + cy + (currentOffsetY * star.z);
        
        if(screenX > -10 && screenX < canvas.width + 10 && screenY > -10 && screenY < canvas.height + 10) {
            let flicker = star.alpha + Math.sin(Date.now() * 0.001 * star.z) * 0.3;
            flicker = Math.max(0.1, Math.min(1, flicker));
            ctx.beginPath(); ctx.arc(screenX, screenY, star.size, 0, Math.PI * 2); 
            let r = parseInt(star.baseColor.slice(1, 3), 16); let g = parseInt(star.baseColor.slice(3, 5), 16); let b = parseInt(star.baseColor.slice(5, 7), 16);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${flicker})`; ctx.fill();
        }
    });
    requestAnimationFrame(renderAmbientSky);
}

// === LÓGICA DE STRIPE ===
let checkoutPackage = "";
let starNamePending = "";

// Ponlo en true SOLO cuando Stripe pida dirección y teléfono en los enlaces de 40 € y 60 €
const DIRECCION_EN_STRIPE = false;

const STRIPE_LINKS = {
    'Estrella Digital': "https://buy.stripe.com/aFadR93lJeZz3Kv9zw14402",
    'Paquete Físico Premium': "https://buy.stripe.com/9B6fZhaOb2cN4Oz27414401",
    'Pack Supernova VIP': "https://buy.stripe.com/14AeVd1dB6t33Kv8vs14403"
};

function openPayment(packageName) {
    let rawInput = document.getElementById('inputStarName').value;
    starNamePending = rawInput.replace(/[^\w\s\u00C0-\u024F]/gu, '').trim();
    
    if(starNamePending === "") { 
        pedirNombre();
        return; 
    }
    
    checkoutPackage = packageName;
    medir('modal_abierto');
    window.clarity?.('set', 'pack', packageName);
    restaurarBotonPago();
    const legalCheckbox = document.getElementById('legalConsent');
    if (legalCheckbox) legalCheckbox.checked = false; 

    const formEnvio = document.getElementById('shipping-form');
    formEnvio.style.display = !DIRECCION_EN_STRIPE && (packageName.includes("Premium") || packageName.includes("VIP")) ? 'block' : 'none';

    document.getElementById('checkoutDesc').innerText = "Registro: " + packageName;
    document.getElementById('btn-proceder-pago').onclick = () => procesarPagoStripe(packageName);
    document.getElementById('paymentModal').style.display = 'flex';
}

function procesarPagoStripe(packageName) {
    if(!document.getElementById('legalConsent').checked) {
        medir('falta_aceptar_terminos');
        alert("Por favor, acepta los términos de venta.");
        return;
    }

    const formEnvio = document.getElementById('shipping-form');
    let datosEnvio = null;
    
    // Validación de envío
    if (formEnvio.style.display === 'block') {
        const sName = document.getElementById('shipName').value.trim();
        const sAddress = document.getElementById('shipAddress').value.trim();
        if (!sName || !sAddress) {
            medir('envio_incompleto');
            alert("Por favor, rellena los datos de envío completo.");
            return;
        }
        datosEnvio = {
            name: sName,
            address: sAddress,
            city: document.getElementById('shipCity').value,
            zip: document.getElementById('shipZip').value,
            phone: document.getElementById('shipPhone').value
        }
    }

    // Guardamos los datos en localStorage antes de ir a Stripe
    const datosPedido = {
        nombre: starNamePending,
        paquete: packageName,
        envio: datosEnvio,
        fecha: new Date().toISOString()
    };
    localStorage.setItem('temp_nova_order', JSON.stringify(datosPedido));
    guardarCopiaPedido(JSON.stringify(datosPedido), 7200);

    // Redirigimos al enlace de pago real de Stripe
    const btn = document.getElementById('btn-proceder-pago');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Abriendo pago…';
    medir('ir_a_stripe');
    // Pequeña pausa para que el móvil pinte el aviso antes de salir
    setTimeout(() => { window.location.href = STRIPE_LINKS[packageName]; }, 150);
}


// --- GESTIÓN DE GUARDADO EN BASE DE DATOS ---
async function guardarRegistroEnBD(pedidoStripe, stripeTransactionId = null) {
    const overlay = document.getElementById('processingOverlay');
    overlay.style.display = 'flex';
    document.getElementById('paymentModal').style.display = 'none';

    try {
        const newId = "NOVA-" + Math.floor(10000 + Math.random() * 90000);
        const fecha = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });

        const mitologias = [
            "Conocida como el faro eterno, esta estrella ha guiado a exploradores a través de los siglos, representando la luz constante en el cosmos.",
            "Una joya radiante en el tejido cósmico que simboliza la sabiduría y la inmortalidad en las leyendas de antiguas civilizaciones.",
            "Dice la leyenda que esta estrella nació de un suspiro divino, destinada a brillar perpetuamente como guardiana de los sueños.",
            "Situada en las coordenadas sagradas, es el símbolo de la esperanza para aquellos que buscan su destino bajo el manto de la noche.",
            "Una gigante de luz pura cuya energía primordial ha moldeado el destino de las constelaciones desde el inicio de los tiempos."
        ];
        const loreSeleccionado = mitologias[Math.floor(Math.random() * mitologias.length)];

        // Determinamos de dónde vienen los datos (Stripe vs Admin)
        let finalName = pedidoStripe ? pedidoStripe.nombre : starNamePending.toUpperCase();
        let finalPack = pedidoStripe ? pedidoStripe.paquete : checkoutPackage;
        let finalEnvio = pedidoStripe ? pedidoStripe.envio : null;

        // Si es Admin (sin pedidoStripe), sacamos los datos de envío directamente de la pantalla
        if (!pedidoStripe) {
            const formEnvio = document.getElementById('shipping-form');
            if (formEnvio.style.display === 'block') {
                finalEnvio = {
                    name: document.getElementById('shipName').value,
                    address: document.getElementById('shipAddress').value,
                    city: document.getElementById('shipCity').value,
                    zip: document.getElementById('shipZip').value,
                    phone: document.getElementById('shipPhone').value
                };
            }
        }

        const starData = {
            id: newId,
            name: finalName.toUpperCase(),
            date: fecha,
            pack: finalPack,
            official: "HD " + Math.floor(Math.random() * 200000),
            ra: (Math.floor(Math.random() * 24)) + "h " + (Math.floor(Math.random() * 60)) + "m " + (Math.floor(Math.random() * 60)) + "s",
            dec: (Math.random() > 0.5 ? "+" : "-") + Math.floor(Math.random() * 90) + "° " + Math.floor(Math.random() * 60) + "'",
            distance: (Math.floor(Math.random() * 1000) + 10) + " A.L.",
            spectral: "A0 V",
            temp: (Math.floor(Math.random() * 5000) + 5000) + " K",
            appMag: (Math.random() * 5 + 1).toFixed(2),
            lum: Math.floor(Math.random() * 100) + " Soles",
            ...(typeof elegirEstrella === 'function' ? elegirEstrella() : {}), // datos de una estrella real (sustituye a los aleatorios)
            lore: loreSeleccionado,
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            shippingInfo: finalEnvio
        };

        if (pedidoStripe) {
            starData.payerName = finalEnvio ? finalEnvio.name : "Cliente Online";
            starData.stripeTransactionId = stripeTransactionId;
            const precios = { 'Estrella Digital': '20.00', 'Paquete Físico Premium': '40.00', 'Pack Supernova VIP': '60.00' };
            starData.expectedAmount = precios[finalPack] || "20.00";
        } else {
            starData.payerName = "Admin";
            starData.expectedAmount = "0.00";
        }

        // Guardamos en Firebase
        await db.collection("estrellas").doc(newId).set(starData);

        overlay.style.display = 'none';
        
        // Limpiamos formulario
        document.getElementById('shipName').value = '';
        document.getElementById('shipAddress').value = '';
        document.getElementById('shipCity').value = '';
        document.getElementById('shipZip').value = '';
        document.getElementById('shipPhone').value = '';

        // Cargamos el certificado en pantalla
        document.getElementById('myStarInput').value = newId;
        loadMyStar(); 

    } catch (e) {
        overlay.style.display = 'none';
        console.error("Error al guardar:", e);
        alert("Error al conectar con la base de datos: " + e.message);
    }
}

// === FUNCIÓN DEL BUSCADOR (IA TRACKER) ===
async function loadMyStar() {
    const inputField = document.getElementById('myStarInput');
    if(!inputField) return;
    
    const input = inputField.value.toUpperCase().replace(/\s+/g, '');
    if(!input) return alert("Introduce un código NOVA.");

    try {
        const docRef = await db.collection("estrellas").doc(input).get();

        if (docRef.exists) {
            const star = typeof estrellaReal === 'function' ? estrellaReal(docRef.data()) : docRef.data();
            
            showSection('mystar'); 
            document.getElementById('loginStar').style.display = 'none';
            document.getElementById('certificatePanel').style.display = 'flex';

            document.getElementById('certId').innerText = star.id;
            document.getElementById('certOfficialCodeTop').innerText = star.official || "--"; 
            document.getElementById('certDate').innerText = star.date;
            document.getElementById('certName').innerText = star.name;
            document.getElementById('certOfficial').innerText = star.official || "--";
            document.getElementById('certRA').innerText = star.ra || "--";
            document.getElementById('certDEC').innerText = star.dec || "--";
            document.getElementById('certDist').innerText = star.distance || "--";
            document.getElementById('certClass').innerText = star.spectral || "--";
            document.getElementById('certTemp').innerText = star.temp || "--";
            document.getElementById('certAppMag').innerText = star.appMag || "--";
            document.getElementById('certLum').innerText = star.lum || "--";
            document.getElementById('certLore').innerText = star.lore || "";

            const qrImage = document.getElementById('certQR');
            qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent("https://novaregistry.net/?verify=" + star.id)}`;

        } else {
            alert('Código no encontrado.');
        }
    } catch (error) {
        console.error("Error buscando estrella:", error);
        alert("Fallo al conectar con la base de datos.");
    }
}
      
function getAltAz(lat, lon, raDeg, decDeg) {
    let now = new Date();
    let d = Math.round((now.getTime() - new Date("2000-01-01T12:00:00Z").getTime()) / 86400000);
    let lst = (100.46 + 0.985647 * d + lon + 15 * (now.getUTCHours() + now.getUTCMinutes()/60)) % 360;
    if (lst < 0) lst += 360;

    let ha = lst - raDeg; let rad = Math.PI / 180;
    let sinAlt = Math.sin(lat*rad)*Math.sin(decDeg*rad) + Math.cos(lat*rad)*Math.cos(decDeg*rad)*Math.cos(ha*rad);
    let alt = Math.asin(sinAlt) / rad;
    let cosA = (Math.sin(decDeg*rad) - Math.sin(alt*rad)*Math.sin(lat*rad)) / (Math.cos(alt*rad)*Math.cos(lat*rad));
    cosA = Math.max(-1, Math.min(1, cosA)); 
    let az = Math.acos(cosA) / rad;
    if (Math.sin(ha*rad) > 0) az = 360 - az;
    return { alt: parseFloat(alt.toFixed(1)), az: parseFloat(az.toFixed(1)) };
}

function getCardinalPoint(az) {
    const directions = ["Norte", "Noreste", "Este", "Sureste", "Sur", "Suroeste", "Oeste", "Noroeste", "Norte"];
    return directions[Math.round(az / 45)];
}

async function triggerAILocator() {
    const input = document.getElementById('aiInput').value.toUpperCase().replace(/\s+/g, '');
    const outputArea = document.getElementById('aiOutput');
    if(!input) { outputArea.innerHTML = 'Escribe tu código NOVA.'; return; }
    outputArea.innerHTML = 'Buscando tu estrella… Permite la ubicación para afinar.';

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => processTracking(input, position.coords.latitude, position.coords.longitude, outputArea),
            () => {
                outputArea.innerHTML += '<br>Sin ubicación: usamos Madrid como referencia.';
                processTracking(input, 40.4168, -3.7038, outputArea); 
            }
        );
    } else { processTracking(input, 40.4168, -3.7038, outputArea); }
}

async function processTracking(input, lat, lon, outputArea) {
    try {
        const docRef = await db.collection("estrellas").doc(input).get();
        if (docRef.exists) {
            const star = typeof estrellaReal === 'function' ? estrellaReal(docRef.data()) : docRef.data();
            const raDeg = star.ra ? parseCoordToDeg(star.ra, true) : 0; 
            const decDeg = star.dec ? parseCoordToDeg(star.dec, false) : 0;
            const coords = getAltAz(lat, lon, raDeg, decDeg);
            const cardinal = getCardinalPoint(coords.az);
            outputArea.innerHTML = `<div class="result"><p>La estrella de</p><p class="big"></p>` + (coords.alt > 0
                ? `<p>Ahora mismo, mira hacia el</p><p class="big">${cardinal}</p><p>a ${Math.round(coords.alt)}° sobre el horizonte (90° es justo encima de ti).</p>${typeof dibujarCielo === 'function' ? dibujarCielo(lat, lon, coords) + botonVisor(lat, lon, raDeg, decDeg) : ''}`
                : `<p>Ahora está bajo el horizonte. Vuelve a probar en unas horas.</p>`) + `</div>`;
            outputArea.querySelector('.big').textContent = star.name;
            medir('estrella_localizada');
        } else { outputArea.innerHTML = 'No encontramos ese código. Revísalo y prueba otra vez.'; }
    } catch (error) { outputArea.innerHTML = 'No hemos podido conectar. Inténtalo de nuevo.'; }
}

function parseCoordToDeg(coordStr, isRA) {
    if (!coordStr) return 0;
    const matches = coordStr.match(/[-+]?\d+(\.\d+)?/g);
    if (!matches || matches.length === 0) return 0;

    const val1 = parseFloat(matches[0]) || 0;
    const val2 = parseFloat(matches[1]) || 0;
    const val3 = parseFloat(matches[2]) || 0;

    if (isRA) {
        return (val1 + val2 / 60 + val3 / 3600) * 15;
    } else {
        const sign = coordStr.trim().startsWith('-') ? -1 : 1;
        const absoluteDegrees = Math.abs(val1) + val2 / 60 + val3 / 3600;
        return absoluteDegrees * sign;
    }
}

/* =========================================
   FASE 2: TRÁFICO VIRAL Y RETORNO DE STRIPE (BLINDADO)
========================================= */
window.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const verifyCode = urlParams.get('verify');
    const pagoStatus = urlParams.get('pago');
    
    // 1. Lógica de lectura de QR
    if (verifyCode) {
        showSection('mystar');
        const inputVerificar = document.getElementById('myStarInput');
        if (inputVerificar) {
            inputVerificar.value = verifyCode;
            setTimeout(() => { loadMyStar(); }, 600);
        }
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    // 2. Lógica de retorno exitoso tras pagar en Stripe
    if (pagoStatus && pagoStatus.startsWith('ok_')) {
        medir('vuelta_pago_ok');
        
        // Forzamos que se muestre la pantalla de carga para que el cliente sepa que el pago ha ido bien y estamos procesando
        const overlay = document.getElementById('processingOverlay');
        if(overlay) overlay.style.display = 'flex';

        const datosGuardados = localStorage.getItem('temp_nova_order') || leerCopiaPedido();
        const transaccionId = "pi_" + Math.random().toString(36).substr(2, 14);
        
        if (datosGuardados) {
            // FLUJO NORMAL: Los dominios coinciden y la memoria está intacta
            const pedido = JSON.parse(datosGuardados);
            await guardarRegistroEnBD(pedido, transaccionId);
            
            localStorage.removeItem('temp_nova_order');
            guardarCopiaPedido('', 0);
            window.history.replaceState({}, document.title, window.location.pathname);
            
        } else {
            // FLUJO DE RESCATE: La memoria se ha borrado por cambio de dominio (www a sin www). ¡Salvamos la venta!
            if(overlay) overlay.style.display = 'none';
            
            let paqueteRecuperado = "Estrella Digital";
            if(pagoStatus === "ok_premium") paqueteRecuperado = "Paquete Físico Premium";
            if(pagoStatus === "ok_vip") paqueteRecuperado = "Pack Supernova VIP";

            alert("¡Pago confirmado con éxito! 🎉\n\nTu transacción se ha procesado correctamente. Sin embargo, por un salto de seguridad del navegador, necesitamos confirmar el nombre de tu estrella.");
            
            // Le pedimos el nombre directamente
            let nombreManual = prompt("Por favor, introduce de nuevo el nombre exacto de la estrella que quieres registrar para generar tu certificado ahora mismo:");
            
            if(nombreManual && nombreManual.trim() !== "") {
                if(overlay) overlay.style.display = 'flex';
                
                const pedidoRescate = {
                    nombre: nombreManual.trim(),
                    paquete: paqueteRecuperado,
                    envio: null, // Si es físico, lo verás en Stripe y le puedes contactar
                    fecha: new Date().toISOString()
                };
                
                await guardarRegistroEnBD(pedidoRescate, transaccionId);
                window.history.replaceState({}, document.title, window.location.pathname);
                
            } else {
                alert("No has introducido el nombre. Tu pago está a salvo, por favor contacta con soporte para que te enviemos el certificado manualmente.");
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        }
    }
});

/* =========================================
   MEDICIÓN (CLARITY) Y ARREGLOS DE CLICS
========================================= */
function medir(evento) {
    window.clarity?.('event', evento);
}

// Lleva al campo del nombre en vez de mostrar una alerta
function pedirNombre() {
    medir('falta_nombre');
    const input = document.getElementById('inputStarName');
    input.placeholder = 'Escribe aquí el nombre de tu estrella';
    input.style.outline = '2px solid #d4af37';
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    input.focus({ preventScroll: true });
    input.addEventListener('input', () => { input.style.outline = ''; }, { once: true });
}

function restaurarBotonPago() {
    const btn = document.getElementById('btn-proceder-pago');
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-lock"></i> Proceder al Pago Seguro';
}
// Si vuelven atrás desde Stripe, el botón no se queda bloqueado
window.addEventListener('pageshow', restaurarBotonPago);

window.addEventListener('DOMContentLoaded', () => {
    // Tocar cualquier parte de la tarjeta equivale a tocar su botón
    document.querySelectorAll('.pack-card').forEach(card => {
        card.style.cursor = 'pointer';
        card.addEventListener('click', e => {
            if (!e.target.closest('button, a, input, label')) {
                card.querySelector('button').click();
            }
        });
    });

    // La foto principal lleva a personalizar la estrella
    const foto = document.querySelector('.hero-image');
    if (foto) {
        foto.style.cursor = 'pointer';
        foto.addEventListener('click', () => { medir('clic_foto_principal'); ejecutarRegistro(); });
    }

    document.querySelector('.hero-section .cta-button')
        ?.addEventListener('click', () => medir('clic_personalizar'));
});

// Copia del pedido en una cookie: sirve aunque se vuelva de Stripe
// a novaregistry.net habiendo empezado en www.novaregistry.net (o al revés)
function guardarCopiaPedido(valor, segundos) {
    const dominio = location.hostname.endsWith('novaregistry.net') ? '; domain=novaregistry.net' : '';
    document.cookie = 'nova_order=' + encodeURIComponent(valor) + '; max-age=' + segundos + '; path=/; SameSite=Lax' + dominio;
}
function leerCopiaPedido() {
    const c = document.cookie.split('; ').find(x => x.startsWith('nova_order='));
    return c ? decodeURIComponent(c.slice(11)) : null;
}
