const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

// Umbral en segundos para considerar "Tiempo Muerto / 0 Actividad"
// Para pruebas rápidas está en 10 segundos (en producción puedes cambiarlo a 600 = 10 minutos)
let idleThresholdSeconds = 10;

// Datos en memoria de los empleados monitoreados por la API
const employees = {
  "emp-1": {
    id: "emp-1",
    initials: "SV",
    name: "Sofía Valenzuela",
    role: "QA Lead",
    team: "QA",
    workstation: "Workstation-QA-04",
    os: "Windows 11",
    activeApp: "Visual Studio Code (test_auth.spec.ts)",
    backgroundApp: "Slack (#core-qa-team)",
    lastPulse: Date.now() - (38 * 60 * 1000), // Hace 38 min
    idleSeconds: 38 * 60,
    productiveMinutesToday: 252, // 4h 12m
    idleMinutesToday: 105,       // 1h 45m
    keysPerMinute: 0,
    clicksPerMinute: 0,
    status: "TIEMPO_MUERTO", // ACTIVO | TIEMPO_MUERTO | PAUSA
    pendingPing: false
  },
  "emp-2": {
    id: "emp-2",
    initials: "CM",
    name: "Carlos Mendoza",
    role: "Sr Frontend",
    team: "Frontend",
    workstation: "PC-FE-02",
    os: "Windows 11",
    activeApp: "VS Code (TimelineGanttView.tsx)",
    backgroundApp: "Chrome (localhost:3000)",
    lastPulse: Date.now() - 3000,
    idleSeconds: 3,
    productiveMinutesToday: 410, // 6h 50m
    idleMinutesToday: 25,
    keysPerMinute: 84,
    clicksPerMinute: 46,
    status: "ACTIVO",
    pendingPing: false
  },
  "emp-3": {
    id: "emp-3",
    initials: "JD",
    name: "Javier Domínguez",
    role: "Data Analyst",
    team: "Data",
    workstation: "PC-DATA-07",
    os: "Windows 11",
    activeApp: "ETL-Pipeline / VS Code",
    backgroundApp: "DBeaver SQL",
    lastPulse: Date.now() - (16 * 60 * 1000),
    idleSeconds: 16 * 60,
    productiveMinutesToday: 280,
    idleMinutesToday: 82,
    keysPerMinute: 0,
    clicksPerMinute: 0,
    status: "TIEMPO_MUERTO",
    pendingPing: false
  },
  "emp-4": {
    id: "emp-4",
    initials: "MR",
    name: "Mateo Rossi",
    role: "Soporte Técnico",
    team: "Soporte",
    workstation: "PC-SUP-03",
    os: "Windows 11",
    activeApp: "Google Meet (Reunión Semanal)",
    backgroundApp: "Zendesk Ticket Desk",
    lastPulse: Date.now() - (18 * 60 * 1000),
    idleSeconds: 18 * 60,
    productiveMinutesToday: 315,
    idleMinutesToday: 45,
    keysPerMinute: 12,
    clicksPerMinute: 6,
    status: "PAUSA",
    pendingPing: false
  },
  "emp-demo": {
    id: "emp-demo",
    initials: "WB",
    name: "Wilmer Beltrán (PC en Vivo)",
    role: "Desarrollador en Prácticas",
    team: "Ingeniería",
    workstation: "PC-DEV-WILMER",
    os: "Windows 11",
    activeApp: "Antigravity IDE",
    backgroundApp: "Google Chrome",
    lastPulse: Date.now(),
    idleSeconds: 0,
    productiveMinutesToday: 340,
    idleMinutesToday: 12,
    keysPerMinute: 52,
    clicksPerMinute: 24,
    status: "ACTIVO",
    pendingPing: false
  }
};

// Historial de eventos/alertas para el jefe
const activityLogs = [
  {
    id: "log-1",
    employeeId: "emp-1",
    employeeName: "Sofía Valenzuela",
    role: "QA Lead · Equipo Core",
    workstation: "Workstation-QA-04",
    type: "CRITICA",
    message: "38 min continuos sin pulsaciones de teclado ni movimiento de mouse",
    activeApp: "Visual Studio Code (test_auth.spec.ts)",
    interval: "15:20 - Presente",
    lastPulseTime: "15:19:42",
    idleMinutes: 38
  },
  {
    id: "log-2",
    employeeId: "emp-3",
    employeeName: "Javier Domínguez",
    role: "Data Analyst · Analytics",
    workstation: "PC-DATA-07",
    type: "CRITICA",
    message: "16 min con PC encendido y 0 actividad en periféricos",
    activeApp: "ETL-Pipeline / VS Code",
    interval: "15:42 - Presente",
    lastPulseTime: "15:41:50",
    idleMinutes: 16
  }
];

// Reloj del servidor: cada segundo revisa si el empleado en vivo superó el tiempo límite sin actividad
setInterval(() => {
  const demoEmp = employees["emp-demo"];
  const secondsInactive = Math.floor((Date.now() - demoEmp.lastPulse) / 1000);
  demoEmp.idleSeconds = secondsInactive;

  if (secondsInactive >= idleThresholdSeconds) {
    demoEmp.status = "TIEMPO_MUERTO";
    demoEmp.keysPerMinute = 0;
    demoEmp.clicksPerMinute = 0;
  } else {
    demoEmp.status = "ACTIVO";
  }
}, 1000);

// Tipos MIME para servir HTML, CSS y JS
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  // =========================================================================
  // 1. ENDPOINT GET /api/dashboard -> Devuelve todos los KPIs y empleados
  // =========================================================================
  if (req.url === '/api/dashboard' && req.method === 'GET') {
    const list = Object.values(employees);
    const criticalEmployees = list.filter(e => e.status === 'TIEMPO_MUERTO');

    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({
      serverTime: new Date().toLocaleTimeString('es-CO'),
      idleThresholdSeconds,
      kpis: {
        connected: list.length,
        totalTeam: 20,
        criticalAlerts: criticalEmployees.length,
        avgProductivity: "78%",
        avgProductiveTime: "6h 14m",
        totalDeadTime: "14h 20m"
      },
      employees: list,
      alerts: activityLogs
    }));
  }

  // =========================================================================
  // 2. ENDPOINT POST /api/pulse -> Recibe actividad del PC del empleado
  // =========================================================================
  if (req.url === '/api/pulse' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body || '{}');
        const empId = data.employeeId || 'emp-demo';
        const emp = employees[empId] || employees['emp-demo'];

        if (data.hasActivity) {
          emp.lastPulse = Date.now();
          emp.idleSeconds = 0;
          emp.status = 'ACTIVO';
          emp.keysPerMinute = data.keysPerMinute ?? 48;
          emp.clicksPerMinute = data.clicksPerMinute ?? 20;
        }

        if (data.activeApp) {
          emp.activeApp = data.activeApp;
        }

        const pingTriggered = emp.pendingPing;
        emp.pendingPing = false;

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          ok: true,
          status: emp.status,
          idleSeconds: emp.idleSeconds,
          thresholdSeconds: idleThresholdSeconds,
          pingReceived: pingTriggered
        }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'JSON inválido' }));
      }
    });
    return;
  }

  // =========================================================================
  // 3. ENDPOINT POST /api/ping -> El jefe envía alerta al PC en Tiempo Muerto
  // =========================================================================
  if (req.url === '/api/ping' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body || '{}');
        const empId = data.employeeId || 'emp-demo';
        if (employees[empId]) {
          employees[empId].pendingPing = true;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          ok: true,
          message: `Ping de alerta enviado a ${employees[empId]?.name || empId}`
        }));
      } catch (e) {
        res.writeHead(400);
        res.end();
      }
    });
    return;
  }

  // =========================================================================
  // 4. SERVIR ARCHIVOS DEL FRONTEND (public/)
  // =========================================================================
  let cleanUrl = req.url.split('?')[0];
  let safePath = cleanUrl === '/' ? '/index.html' : cleanUrl;
  const fullPath = path.join(__dirname, 'public', safePath);

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 - Archivo no encontrado');
    }
    const ext = path.extname(fullPath);
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'text/plain' });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log('==========================================================');
  console.log(`🚀 PulseTrack API activa en:   http://localhost:${PORT}`);
  console.log(`👔 Dashboard del Jefe:         http://localhost:${PORT}`);
  console.log(`💻 Simulador PC del Empleado:  http://localhost:${PORT}/empleado.html`);
  console.log('==========================================================');
});
