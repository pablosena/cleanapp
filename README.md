# 🧹 CleanApp — Sistema de Gestión de Limpieza

Aplicación web completa para gestionar el departamento de limpieza de instalaciones.

## Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + TypeScript + Tailwind CSS + Vite |
| Backend | Python 3.12 + FastAPI + SQLAlchemy |
| Base de datos | PostgreSQL 16 (SQLite para desarrollo local) |
| Contenedores | Docker + docker-compose |
| Exportación | openpyxl (Excel .xlsx con múltiples hojas) |

---

## 🚀 Inicio Rápido (Docker)

```bash
# 1. Clonar / descomprimir el proyecto
cd cleanapp

# 2. Crear archivo de entorno
cp .env.example .env

# 3. Levantar toda la app con un solo comando
docker compose up --build

# 4. Acceder:
#    Frontend → http://localhost:3000
#    API Docs → http://localhost:8000/docs
```

### Cargar datos de ejemplo
Una vez levantada la app, hacer clic en **"Cargar datos de ejemplo"** en el menú lateral, o:

```bash
curl -X POST http://localhost:8000/dev/seed
```

---

## 📁 Estructura del Proyecto

```
cleanapp/
├── backend/
│   ├── main.py          # FastAPI: todos los endpoints CRUD + exportación Excel
│   ├── models.py        # SQLAlchemy: modelos Encargado, Area, Turno, Inventario
│   ├── schemas.py       # Pydantic: validación de entrada/salida
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.ts      # Funciones de API + exportarReporte()
│   │   ├── components/
│   │   │   └── Modal.tsx      # Modal reutilizable
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx  # Vista resumen con turnos del día y alertas
│   │   │   ├── Turnos.tsx     # CRUD de turnos + asignación
│   │   │   ├── Encargados.tsx # CRUD de encargados
│   │   │   ├── Areas.tsx      # CRUD de áreas
│   │   │   └── Inventario.tsx # Control de stock + botón exportar
│   │   ├── types/
│   │   │   └── index.ts       # Tipos TypeScript
│   │   └── App.tsx            # Layout con sidebar y navegación
│   ├── Dockerfile
│   └── nginx.conf
└── docker-compose.yml
```

---

## 🔌 API Endpoints

### Dashboard
- `GET /dashboard` — Resumen del día

### Encargados
- `GET /encargados` — Listar todos
- `POST /encargados` — Crear
- `PUT /encargados/{id}` — Actualizar
- `DELETE /encargados/{id}` — Eliminar

### Áreas
- `GET /areas` — Listar todas
- `POST /areas` — Crear
- `PUT /areas/{id}` — Actualizar
- `DELETE /areas/{id}` — Eliminar

### Turnos
- `GET /turnos` — Listar con filtros (fecha, encargado, área, estado)
- `GET /turnos/hoy` — Solo los de hoy
- `POST /turnos` — Crear / asignar turno
- `PUT /turnos/{id}` — Actualizar (cambio de estado inline)
- `DELETE /turnos/{id}` — Eliminar

### Inventario
- `GET /inventario` — Listar todo
- `GET /inventario/alertas` — Solo ítems bajo stock
- `POST /inventario` — Crear ítem
- `PUT /inventario/{id}` — Actualizar (cantidad, etc.)
- `DELETE /inventario/{id}` — Eliminar

### Exportación
- `GET /exportar/reporte` — Descarga `.xlsx` con 3 hojas:
  1. **Turnos de la Semana** — con colores por estado
  2. **Directorio de Encargados** — con estado activo/inactivo
  3. **Estado del Inventario** — con alertas de bajo stock resaltadas

---

## 🛠 Desarrollo Local (sin Docker)

### Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
# API en http://localhost:8000
```

### Frontend
```bash
cd frontend
npm install
echo "VITE_API_URL=http://localhost:8000" > .env
npm run dev
# App en http://localhost:3000
```

---

## 🔧 Variables de Entorno

| Variable | Default | Descripción |
|----------|---------|-------------|
| `POSTGRES_USER` | `cleanapp` | Usuario de PostgreSQL |
| `POSTGRES_PASSWORD` | `cleanapp123` | Contraseña de PostgreSQL |
| `POSTGRES_DB` | `cleanapp` | Nombre de la base de datos |
| `VITE_API_URL` | `http://localhost:8000` | URL del backend (build time) |
| `DATABASE_URL` | SQLite local | URL de conexión SQLAlchemy |

---

## 📊 Modelo de Datos

```
Encargado ──< Turno >── Area
              │
              └── estado: Pendiente | En Curso | Completado | Cancelado

Inventario (independiente, con alertas de bajo stock)
```
