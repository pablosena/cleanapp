from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy import create_engine, and_
from sqlalchemy.orm import Session, sessionmaker
from typing import List, Optional
from datetime import date, timedelta
import io
import os

import openpyxl
from openpyxl.styles import (
    PatternFill, Font, Alignment, Border, Side
)
from openpyxl.utils import get_column_letter

from models import Base, Encargado, Area, Turno, Inventario, TurnoEstado
from schemas import (
    EncargadoCreate, EncargadoUpdate, EncargadoOut,
    AreaCreate, AreaUpdate, AreaOut,
    TurnoCreate, TurnoUpdate, TurnoOut,
    InventarioCreate, InventarioUpdate, InventarioOut,
)

# ── Database setup ────────────────────────────────────────────────────────────

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "sqlite:///./cleanapp.db"
)

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ── App ───────────────────────────────────────────────────────────────────────

app = FastAPI(title="CleanApp API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Helpers ───────────────────────────────────────────────────────────────────

def _style_header_row(ws, row: int, fill_hex: str, font_color: str = "FFFFFF"):
    fill = PatternFill("solid", fgColor=fill_hex)
    font = Font(bold=True, color=font_color, size=11)
    for cell in ws[row]:
        cell.fill = fill
        cell.font = font
        cell.alignment = Alignment(horizontal="center", vertical="center")


def _auto_col_width(ws):
    for col in ws.columns:
        max_len = max((len(str(c.value or "")) for c in col), default=10)
        ws.column_dimensions[get_column_letter(col[0].column)].width = min(max_len + 4, 50)


def _thin_border():
    thin = Side(style="thin", color="CCCCCC")
    return Border(left=thin, right=thin, top=thin, bottom=thin)


# ── ENCARGADOS ────────────────────────────────────────────────────────────────

@app.get("/encargados", response_model=List[EncargadoOut], tags=["Encargados"])
def list_encargados(db: Session = Depends(get_db)):
    return db.query(Encargado).order_by(Encargado.nombre).all()


@app.post("/encargados", response_model=EncargadoOut, status_code=201, tags=["Encargados"])
def create_encargado(data: EncargadoCreate, db: Session = Depends(get_db)):
    enc = Encargado(**data.model_dump())
    db.add(enc)
    db.commit()
    db.refresh(enc)
    return enc


@app.get("/encargados/{id}", response_model=EncargadoOut, tags=["Encargados"])
def get_encargado(id: int, db: Session = Depends(get_db)):
    enc = db.query(Encargado).filter(Encargado.id == id).first()
    if not enc:
        raise HTTPException(404, "Encargado no encontrado")
    return enc


@app.put("/encargados/{id}", response_model=EncargadoOut, tags=["Encargados"])
def update_encargado(id: int, data: EncargadoUpdate, db: Session = Depends(get_db)):
    enc = db.query(Encargado).filter(Encargado.id == id).first()
    if not enc:
        raise HTTPException(404, "Encargado no encontrado")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(enc, k, v)
    db.commit()
    db.refresh(enc)
    return enc


@app.delete("/encargados/{id}", status_code=204, tags=["Encargados"])
def delete_encargado(id: int, db: Session = Depends(get_db)):
    enc = db.query(Encargado).filter(Encargado.id == id).first()
    if not enc:
        raise HTTPException(404, "Encargado no encontrado")
    db.delete(enc)
    db.commit()


# ── ÁREAS ─────────────────────────────────────────────────────────────────────

@app.get("/areas", response_model=List[AreaOut], tags=["Áreas"])
def list_areas(db: Session = Depends(get_db)):
    return db.query(Area).order_by(Area.nombre).all()


@app.post("/areas", response_model=AreaOut, status_code=201, tags=["Áreas"])
def create_area(data: AreaCreate, db: Session = Depends(get_db)):
    area = Area(**data.model_dump())
    db.add(area)
    db.commit()
    db.refresh(area)
    return area


@app.get("/areas/{id}", response_model=AreaOut, tags=["Áreas"])
def get_area(id: int, db: Session = Depends(get_db)):
    area = db.query(Area).filter(Area.id == id).first()
    if not area:
        raise HTTPException(404, "Área no encontrada")
    return area


@app.put("/areas/{id}", response_model=AreaOut, tags=["Áreas"])
def update_area(id: int, data: AreaUpdate, db: Session = Depends(get_db)):
    area = db.query(Area).filter(Area.id == id).first()
    if not area:
        raise HTTPException(404, "Área no encontrada")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(area, k, v)
    db.commit()
    db.refresh(area)
    return area


@app.delete("/areas/{id}", status_code=204, tags=["Áreas"])
def delete_area(id: int, db: Session = Depends(get_db)):
    area = db.query(Area).filter(Area.id == id).first()
    if not area:
        raise HTTPException(404, "Área no encontrada")
    db.delete(area)
    db.commit()


# ── TURNOS ────────────────────────────────────────────────────────────────────

@app.get("/turnos", response_model=List[TurnoOut], tags=["Turnos"])
def list_turnos(
    fecha_desde: Optional[date] = None,
    fecha_hasta: Optional[date] = None,
    id_encargado: Optional[int] = None,
    id_area: Optional[int] = None,
    estado: Optional[TurnoEstado] = None,
    db: Session = Depends(get_db),
):
    q = db.query(Turno)
    if fecha_desde:
        q = q.filter(Turno.fecha >= fecha_desde)
    if fecha_hasta:
        q = q.filter(Turno.fecha <= fecha_hasta)
    if id_encargado:
        q = q.filter(Turno.id_encargado == id_encargado)
    if id_area:
        q = q.filter(Turno.id_area == id_area)
    if estado:
        q = q.filter(Turno.estado == estado)
    return q.order_by(Turno.fecha, Turno.hora_inicio).all()


@app.get("/turnos/hoy", response_model=List[TurnoOut], tags=["Turnos"])
def turnos_hoy(db: Session = Depends(get_db)):
    hoy = date.today()
    return (
        db.query(Turno)
        .filter(Turno.fecha == hoy)
        .order_by(Turno.hora_inicio)
        .all()
    )


@app.post("/turnos", response_model=TurnoOut, status_code=201, tags=["Turnos"])
def create_turno(data: TurnoCreate, db: Session = Depends(get_db)):
    if not db.query(Encargado).filter(Encargado.id == data.id_encargado).first():
        raise HTTPException(404, "Encargado no encontrado")
    if not db.query(Area).filter(Area.id == data.id_area).first():
        raise HTTPException(404, "Área no encontrada")
    turno = Turno(**data.model_dump())
    db.add(turno)
    db.commit()
    db.refresh(turno)
    return turno


@app.get("/turnos/{id}", response_model=TurnoOut, tags=["Turnos"])
def get_turno(id: int, db: Session = Depends(get_db)):
    turno = db.query(Turno).filter(Turno.id == id).first()
    if not turno:
        raise HTTPException(404, "Turno no encontrado")
    return turno


@app.put("/turnos/{id}", response_model=TurnoOut, tags=["Turnos"])
def update_turno(id: int, data: TurnoUpdate, db: Session = Depends(get_db)):
    turno = db.query(Turno).filter(Turno.id == id).first()
    if not turno:
        raise HTTPException(404, "Turno no encontrado")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(turno, k, v)
    db.commit()
    db.refresh(turno)
    return turno


@app.delete("/turnos/{id}", status_code=204, tags=["Turnos"])
def delete_turno(id: int, db: Session = Depends(get_db)):
    turno = db.query(Turno).filter(Turno.id == id).first()
    if not turno:
        raise HTTPException(404, "Turno no encontrado")
    db.delete(turno)
    db.commit()


# ── INVENTARIO ────────────────────────────────────────────────────────────────

@app.get("/inventario", response_model=List[InventarioOut], tags=["Inventario"])
def list_inventario(db: Session = Depends(get_db)):
    items = db.query(Inventario).order_by(Inventario.nombre).all()
    return [InventarioOut.from_orm_with_stock(i) for i in items]


@app.get("/inventario/alertas", response_model=List[InventarioOut], tags=["Inventario"])
def alertas_inventario(db: Session = Depends(get_db)):
    items = db.query(Inventario).filter(
        Inventario.cantidad_actual <= Inventario.cantidad_minima
    ).all()
    return [InventarioOut.from_orm_with_stock(i) for i in items]


@app.post("/inventario", response_model=InventarioOut, status_code=201, tags=["Inventario"])
def create_item(data: InventarioCreate, db: Session = Depends(get_db)):
    item = Inventario(**data.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return InventarioOut.from_orm_with_stock(item)


@app.get("/inventario/{id}", response_model=InventarioOut, tags=["Inventario"])
def get_item(id: int, db: Session = Depends(get_db)):
    item = db.query(Inventario).filter(Inventario.id == id).first()
    if not item:
        raise HTTPException(404, "Ítem no encontrado")
    return InventarioOut.from_orm_with_stock(item)


@app.put("/inventario/{id}", response_model=InventarioOut, tags=["Inventario"])
def update_item(id: int, data: InventarioUpdate, db: Session = Depends(get_db)):
    item = db.query(Inventario).filter(Inventario.id == id).first()
    if not item:
        raise HTTPException(404, "Ítem no encontrado")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    db.commit()
    db.refresh(item)
    return InventarioOut.from_orm_with_stock(item)


@app.delete("/inventario/{id}", status_code=204, tags=["Inventario"])
def delete_item(id: int, db: Session = Depends(get_db)):
    item = db.query(Inventario).filter(Inventario.id == id).first()
    if not item:
        raise HTTPException(404, "Ítem no encontrado")
    db.delete(item)
    db.commit()


# ── DASHBOARD ─────────────────────────────────────────────────────────────────

@app.get("/dashboard", tags=["Dashboard"])
def dashboard(db: Session = Depends(get_db)):
    hoy = date.today()
    turnos_hoy = db.query(Turno).filter(Turno.fecha == hoy).all()
    alertas = db.query(Inventario).filter(
        Inventario.cantidad_actual <= Inventario.cantidad_minima
    ).all()
    total_encargados = db.query(Encargado).filter(Encargado.activo == True).count()
    total_areas = db.query(Area).filter(Area.activa == True).count()
    completados_hoy = sum(1 for t in turnos_hoy if t.estado == TurnoEstado.COMPLETADO)

    return {
        "fecha_hoy": hoy.isoformat(),
        "turnos_hoy": [TurnoOut.model_validate(t) for t in turnos_hoy],
        "total_turnos_hoy": len(turnos_hoy),
        "completados_hoy": completados_hoy,
        "alertas_inventario": [InventarioOut.from_orm_with_stock(i) for i in alertas],
        "total_alertas": len(alertas),
        "total_encargados_activos": total_encargados,
        "total_areas_activas": total_areas,
    }


# ── EXPORTACIÓN A EXCEL ───────────────────────────────────────────────────────

@app.get("/exportar/reporte", tags=["Exportación"])
def exportar_reporte(db: Session = Depends(get_db)):
    """
    Genera y descarga un reporte .xlsx con 3 hojas:
    1. Turnos de la Semana
    2. Directorio de Encargados
    3. Estado del Inventario
    """
    wb = openpyxl.Workbook()
    border = _thin_border()

    # ── Hoja 1: Turnos de la Semana ──────────────────────────────────────────
    ws_turnos = wb.active
    ws_turnos.title = "Turnos de la Semana"

    hoy = date.today()
    inicio_semana = hoy - timedelta(days=hoy.weekday())
    fin_semana = inicio_semana + timedelta(days=6)

    turnos = (
        db.query(Turno)
        .filter(and_(Turno.fecha >= inicio_semana, Turno.fecha <= fin_semana))
        .order_by(Turno.fecha, Turno.hora_inicio)
        .all()
    )

    # Título
    ws_turnos.merge_cells("A1:G1")
    title_cell = ws_turnos["A1"]
    title_cell.value = f"Turnos del {inicio_semana.strftime('%d/%m/%Y')} al {fin_semana.strftime('%d/%m/%Y')}"
    title_cell.font = Font(bold=True, size=13, color="1E3A5F")
    title_cell.alignment = Alignment(horizontal="center")
    ws_turnos.row_dimensions[1].height = 28

    # Encabezados
    headers_turnos = ["#", "Fecha", "Hora Inicio", "Hora Fin", "Encargado", "Área", "Estado"]
    ws_turnos.append(headers_turnos)
    _style_header_row(ws_turnos, 2, "1E3A5F")

    # Colores por estado
    estado_colors = {
        "Pendiente": "FFF3CD",
        "En Curso": "CCE5FF",
        "Completado": "D4EDDA",
        "Cancelado": "F8D7DA",
    }

    for i, t in enumerate(turnos, 1):
        row = [
            i,
            t.fecha.strftime("%d/%m/%Y"),
            t.hora_inicio.strftime("%H:%M"),
            t.hora_fin.strftime("%H:%M"),
            t.encargado.nombre if t.encargado else "—",
            t.area.nombre if t.area else "—",
            t.estado.value,
        ]
        ws_turnos.append(row)
        row_num = ws_turnos.max_row
        color = estado_colors.get(t.estado.value, "FFFFFF")
        for col_idx in range(1, 8):
            cell = ws_turnos.cell(row=row_num, column=col_idx)
            cell.fill = PatternFill("solid", fgColor=color)
            cell.border = border
            cell.alignment = Alignment(horizontal="center")

    _auto_col_width(ws_turnos)

    # ── Hoja 2: Directorio de Encargados ────────────────────────────────────
    ws_enc = wb.create_sheet("Directorio de Encargados")

    ws_enc.merge_cells("A1:E1")
    ws_enc["A1"].value = "Directorio de Encargados"
    ws_enc["A1"].font = Font(bold=True, size=13, color="1E3A5F")
    ws_enc["A1"].alignment = Alignment(horizontal="center")
    ws_enc.row_dimensions[1].height = 28

    headers_enc = ["#", "Nombre", "Teléfono", "Disponibilidad", "Estado"]
    ws_enc.append(headers_enc)
    _style_header_row(ws_enc, 2, "2E6B9E")

    encargados = db.query(Encargado).order_by(Encargado.nombre).all()
    for i, e in enumerate(encargados, 1):
        row = [
            i,
            e.nombre,
            e.telefono or "—",
            e.disponibilidad or "—",
            "Activo" if e.activo else "Inactivo",
        ]
        ws_enc.append(row)
        row_num = ws_enc.max_row
        for col_idx in range(1, 6):
            cell = ws_enc.cell(row=row_num, column=col_idx)
            cell.border = border
            cell.alignment = Alignment(horizontal="center" if col_idx != 2 else "left")
        # Color por estado
        estado_cell = ws_enc.cell(row=row_num, column=5)
        estado_cell.fill = PatternFill("solid", fgColor="D4EDDA" if e.activo else "F8D7DA")

    _auto_col_width(ws_enc)

    # ── Hoja 3: Estado del Inventario ────────────────────────────────────────
    ws_inv = wb.create_sheet("Estado del Inventario")

    ws_inv.merge_cells("A1:G1")
    ws_inv["A1"].value = f"Estado del Inventario — {hoy.strftime('%d/%m/%Y')}"
    ws_inv["A1"].font = Font(bold=True, size=13, color="1E3A5F")
    ws_inv["A1"].alignment = Alignment(horizontal="center")
    ws_inv.row_dimensions[1].height = 28

    headers_inv = ["#", "Producto", "Categoría", "Cantidad Actual", "Cantidad Mínima", "Unidad", "Estado"]
    ws_inv.append(headers_inv)
    _style_header_row(ws_inv, 2, "155724")

    items = db.query(Inventario).order_by(Inventario.nombre).all()
    for i, item in enumerate(items, 1):
        bajo = item.bajo_stock
        row = [
            i,
            item.nombre,
            item.categoria or "—",
            item.cantidad_actual,
            item.cantidad_minima,
            item.unidad,
            "⚠ Bajo Stock" if bajo else "✓ OK",
        ]
        ws_inv.append(row)
        row_num = ws_inv.max_row
        for col_idx in range(1, 8):
            cell = ws_inv.cell(row=row_num, column=col_idx)
            cell.border = border
            cell.alignment = Alignment(horizontal="center" if col_idx not in (2, 3) else "left")
        estado_cell = ws_inv.cell(row=row_num, column=7)
        estado_cell.fill = PatternFill("solid", fgColor="F8D7DA" if bajo else "D4EDDA")
        estado_cell.font = Font(bold=True, color="721C24" if bajo else "155724")

    _auto_col_width(ws_inv)

    # ── Serializar y devolver ────────────────────────────────────────────────
    stream = io.BytesIO()
    wb.save(stream)
    stream.seek(0)

    filename = f"reporte_limpieza_{hoy.strftime('%Y%m%d')}.xlsx"
    return StreamingResponse(
        stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


# ── Seed data (dev only) ──────────────────────────────────────────────────────

@app.post("/dev/seed", tags=["Dev"], status_code=201)
def seed_data(db: Session = Depends(get_db)):
    """Carga datos de ejemplo para desarrollo."""
    if db.query(Encargado).count() > 0:
        return {"msg": "Ya existen datos"}

    encargados = [
        Encargado(nombre="María González", telefono="555-1001", disponibilidad="Lun-Vie 07:00-15:00"),
        Encargado(nombre="Carlos Pérez", telefono="555-1002", disponibilidad="Lun-Sáb 14:00-22:00"),
        Encargado(nombre="Ana Rodríguez", telefono="555-1003", disponibilidad="Mar-Dom 06:00-14:00"),
    ]
    areas = [
        Area(nombre="Auditorio Principal", descripcion="Sala de 500 personas", ubicacion="Planta Baja"),
        Area(nombre="Baños Generales", descripcion="Baños públicos - 3 módulos", ubicacion="Todos los pisos"),
        Area(nombre="Pasillos y Accesos", descripcion="Circulaciones internas y externas"),
        Area(nombre="Cafetería", descripcion="Área de comedor y cocina", ubicacion="Planta Baja"),
        Area(nombre="Oficinas Administrativas", descripcion="Planta Alta", ubicacion="1er Piso"),
    ]
    inventario = [
        Inventario(nombre="Jabón líquido", cantidad_actual=5, cantidad_minima=10, unidad="litros", categoria="Químicos"),
        Inventario(nombre="Papel higiénico", cantidad_actual=120, cantidad_minima=50, unidad="rollos", categoria="Papel"),
        Inventario(nombre="Guantes de latex", cantidad_actual=8, cantidad_minima=20, unidad="pares", categoria="EPP"),
        Inventario(nombre="Desinfectante pisos", cantidad_actual=15, cantidad_minima=10, unidad="litros", categoria="Químicos"),
        Inventario(nombre="Bolsas de basura", cantidad_actual=200, cantidad_minima=100, unidad="unidades", categoria="Consumibles"),
        Inventario(nombre="Mopas", cantidad_actual=6, cantidad_minima=4, unidad="unidades", categoria="Equipamiento"),
    ]
    db.add_all(encargados + areas + inventario)
    db.flush()

    from datetime import time as t
    today = date.today()
    turnos = [
        Turno(fecha=today, hora_inicio=t(7, 0), hora_fin=t(9, 0), id_encargado=encargados[0].id, id_area=areas[1].id, estado=TurnoEstado.COMPLETADO),
        Turno(fecha=today, hora_inicio=t(9, 0), hora_fin=t(11, 0), id_encargado=encargados[1].id, id_area=areas[0].id, estado=TurnoEstado.EN_CURSO),
        Turno(fecha=today, hora_inicio=t(14, 0), hora_fin=t(16, 0), id_encargado=encargados[2].id, id_area=areas[2].id, estado=TurnoEstado.PENDIENTE),
        Turno(fecha=today + timedelta(days=1), hora_inicio=t(8, 0), hora_fin=t(10, 0), id_encargado=encargados[0].id, id_area=areas[3].id, estado=TurnoEstado.PENDIENTE),
    ]
    db.add_all(turnos)
    db.commit()
    return {"msg": "Datos de ejemplo cargados correctamente"}
