const COORD_PORTERIA = { lat: 10.9685, lng: -74.7813 };
const RADIO_MAX = 50;

let users = [];
let user = {
    nombre: "Willian Rafael",
    estado: "al_dia",
    torre: "2",
    apto: "401",
    placa: "",
    tipoVehiculo: "carro"
};

const pagos = [
    { mes: 'Enero', pagado: true },
    { mes: 'Febrero', pagado: true },
    { mes: 'Marzo', pagado: false },
    { mes: 'Abril', pagado: false },
    { mes: 'Mayo', pagado: false },
    { mes: 'Junio', pagado: false },
    { mes: 'Julio', pagado: false },
    { mes: 'Agosto', pagado: false },
    { mes: 'Septiembre', pagado: false },
    { mes: 'Octubre', pagado: false },
    { mes: 'Noviembre', pagado: false },
    { mes: 'Diciembre', pagado: false }
];

document.addEventListener('DOMContentLoaded', () => {
    loadUsersData();
    showLoginScreen();
    document.getElementById('loginBtn').addEventListener('click', handleLogin);
    document.getElementById('navLogout').addEventListener('click', handleLogout);
});

function initApp() {
    const fecha = new Date();
    document.getElementById('fechaActual').innerText = fecha.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'long' });
    
    // Actualizar nombre, torre y apto
    document.querySelector('.welcome-card h3 span').innerText = user.nombre;
    document.querySelector('.welcome-card p').innerText = `Torre ${user.torre} - Apto ${user.apto}`;
    
    // Actualizar estado basado en pagos
    const currentMonth = new Date().getMonth();
    const deudas = pagos.filter((item, index) => index < currentMonth && !item.pagado).length;
    user.estado = deudas === 0 ? "al_dia" : "mora";

    // Calcular pendiente
    const costoAdmin = 85000;
    const pendiente = deudas * costoAdmin;
    document.getElementById('pendienteTxt').innerText = `$${pendiente.toLocaleString('es-CO')}`;
    
    const banner = document.getElementById('statusBanner');
    const txt = document.getElementById('statusText');
    const btn = document.getElementById('btnAcceso');

    banner.classList.remove('al-dia', 'en-mora');
    btn.style.opacity = "1";
    btn.disabled = false;

    if (user.estado === "al_dia") {
        banner.classList.add('al-dia');
        txt.innerText = "ACCESO PERMITIDO";
    } else {
        banner.classList.add('en-mora');
        txt.innerText = "ACCESO BLOQUEADO POR MORA";
        btn.style.opacity = "0.5";
        btn.disabled = true;
    }
}

function intentarAbrir() {
    const btn = document.getElementById('btnAcceso');
    const originalContent = btn.innerHTML;
    const currentMonth = new Date().getMonth();
    const deudas = pagos.filter((item, index) => index < currentMonth && !item.pagado).length;

    if (deudas >= 2) {
        alert(`ACCESO DENEGADO POR FALTA DE PAGO. Tienes ${deudas} meses pendientes.`);
        return;
    }

    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>VALIDANDO...</span>';
    
    if (!navigator.geolocation) {
        alert("GPS no soportado");
        btn.innerHTML = originalContent;
        return;
    }

    navigator.geolocation.getCurrentPosition((pos) => {
        const d = calcularD(pos.coords.latitude, pos.coords.longitude, COORD_PORTERIA.lat, COORD_PORTERIA.lng);
        
        if (d <= RADIO_MAX) {
            btn.innerHTML = '<i class="fas fa-check-circle" style="color:var(--success)"></i><span>¡EXITO!</span>';
            console.log("Señal enviada al ESP32");
            setTimeout(() => { btn.innerHTML = originalContent; }, 3000);
        } else {
            alert(`Estás muy lejos (${Math.round(d)} metros). Acércate a la entrada.`);
            btn.innerHTML = originalContent;
        }
    }, () => {
        alert("Activa el GPS");
        btn.innerHTML = originalContent;
    });
}

function togglePagosPanel() {
    const pagosPanel = document.getElementById('pagosPanel');
    const settingsPanel = document.getElementById('settingsPanel');
    const pagosBtn = document.getElementById('navPagos');
    const homeBtn = document.getElementById('navHome');
    const settingsBtn = document.getElementById('navSettings');

    if (pagosPanel.classList.contains('hidden')) {
        renderPagosPanel();
        pagosPanel.classList.remove('hidden');
        settingsPanel.classList.add('hidden');
        pagosBtn.classList.add('active');
        homeBtn.classList.remove('active');
        settingsBtn.classList.remove('active');
    } else {
        pagosPanel.classList.add('hidden');
        pagosBtn.classList.remove('active');
        homeBtn.classList.add('active');
    }
}

function setActiveSection(section) {
    const pagosPanel = document.getElementById('pagosPanel');
    const settingsPanel = document.getElementById('settingsPanel');
    const homeBtn = document.getElementById('navHome');
    const pagosBtn = document.getElementById('navPagos');
    const settingsBtn = document.getElementById('navSettings');

    pagosPanel.classList.add('hidden');
    settingsPanel.classList.add('hidden');
    homeBtn.classList.remove('active');
    pagosBtn.classList.remove('active');
    settingsBtn.classList.remove('active');

    if (section === 'home') {
        homeBtn.classList.add('active');
    } else if (section === 'settings') {
        renderSettingsPanel();
        settingsPanel.classList.remove('hidden');
        settingsBtn.classList.add('active');
    }
}

function renderPagosPanel() {
    const container = document.getElementById('pagosMeses');
    container.innerHTML = '';
    const currentMonth = new Date().getMonth();

    pagos.forEach((item, index) => {
        const row = document.createElement('div');
        let statusText = 'Pagado';
        let className = 'pago';
        if (!item.pagado) {
            if (index < currentMonth) {
                statusText = 'Por pagar';
                className = 'debe';
            } else {
                statusText = 'Pendiente';
                className = 'pendiente';
            }
        }
        row.className = `payment-row ${className}`;
        if (index < currentMonth) {
            const buttonText = item.pagado ? 'Revertir' : 'Pagar';
            row.innerHTML = `<span>${item.mes}</span><button class="pay-month-btn" data-index="${index}">${buttonText}</button>`;
        } else {
            row.innerHTML = `<span>${item.mes}</span><strong>${statusText}</strong>`;
        }
        container.appendChild(row);
    });

    // Agregar event listeners a los botones
    document.querySelectorAll('.pay-month-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = e.target.getAttribute('data-index');
            pagarMes(index);
        });
    });
}

function renderSettingsPanel() {
    document.getElementById('nombreInput').value = user.nombre;
    document.getElementById('torreInput').value = user.torre;
    document.getElementById('aptoInput').value = user.apto;
    document.getElementById('placaInput').value = user.placa;
    document.getElementById('tipoVehiculoSelect').value = user.tipoVehiculo;
}

function loadUsersData() {
    const savedData = localStorage.getItem('users');
    if (savedData) {
        users = JSON.parse(savedData);
    }
}

function saveUsersData() {
    localStorage.setItem('users', JSON.stringify(users));
}

function showLoginScreen() {
    const loginScreen = document.getElementById('loginScreen');
    const appContainer = document.getElementById('appContainer');
    loginScreen.classList.remove('hidden');
    appContainer.classList.add('hidden');
    loginScreen.style.display = 'flex';
    appContainer.style.display = 'none';
}

function handleLogin() {
    const torre = document.getElementById('loginTorre').value.trim();
    const apto = document.getElementById('loginApto').value.trim();

    if (!torre || !apto) {
        alert('Por favor ingresa torre y apartamento.');
        return;
    }

    // Buscar usuario existente
    let existingUser = users.find(u => u.torre === torre && u.apto === apto);

    if (!existingUser) {
        // Crear nuevo usuario
        existingUser = {
            nombre: "Nuevo Residente",
            estado: "al_dia",
            torre: torre,
            apto: apto,
            placa: "",
            tipoVehiculo: "carro"
        };
        users.push(existingUser);
        saveUsersData();
    }

    user = existingUser;

    // Ocultar login y mostrar app
    const loginScreen = document.getElementById('loginScreen');
    const appContainer = document.getElementById('appContainer');
    loginScreen.classList.add('hidden');
    appContainer.classList.remove('hidden');
    loginScreen.style.display = 'none';
    appContainer.style.display = 'flex';

    // Inicializar app
    initApp();
    document.getElementById('btnAcceso').addEventListener('click', intentarAbrir);
    document.getElementById('navPagos').addEventListener('click', togglePagosPanel);
    document.getElementById('navHome').addEventListener('click', () => setActiveSection('home'));
    document.getElementById('navSettings').addEventListener('click', () => setActiveSection('settings'));
    document.getElementById('saveSettings').addEventListener('click', saveSettings);
}

function saveSettings() {
    user.nombre = document.getElementById('nombreInput').value;
    user.torre = document.getElementById('torreInput').value;
    user.apto = document.getElementById('aptoInput').value;
    user.placa = document.getElementById('placaInput').value;
    user.tipoVehiculo = document.getElementById('tipoVehiculoSelect').value;
    saveUsersData();
    initApp(); // Actualizar la interfaz
    alert('Configuración guardada.');
}

function handleLogout() {
    saveUsersData();
    const loginScreen = document.getElementById('loginScreen');
    const appContainer = document.getElementById('appContainer');
    loginScreen.classList.remove('hidden');
    appContainer.classList.add('hidden');
    loginScreen.style.display = 'flex';
    appContainer.style.display = 'none';
    document.getElementById('loginTorre').value = '';
    document.getElementById('loginApto').value = '';
    setActiveSection('home');
}

function pagarMes(index) {
    pagos[index].pagado = !pagos[index].pagado;
    renderPagosPanel();
    initApp(); // Actualizar estado de acceso
    const action = pagos[index].pagado ? 'pagado' : 'revertido';
    alert(`Mes de ${pagos[index].mes} ${action} exitosamente.`);
}

function calcularD(la1, lo1, la2, lo2) {
    const R = 6371e3;
    const p1 = la1 * Math.PI/180;
    const p2 = la2 * Math.PI/180;
    const dP = (la2-la1) * Math.PI/180;
    const dL = (lo2-lo1) * Math.PI/180;
    const a = Math.sin(dP/2)**2 + Math.cos(p1)*Math.cos(p2)*Math.sin(dL/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}