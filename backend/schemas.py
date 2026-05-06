from pydantic import BaseModel, Field
from typing import Optional
from datetime import date, time, datetime
from models import TurnoEstado


# ── Encargados ──────────────────────────────────────────────────────────────

class EncargadoBase(BaseModel):
    nombre: str = Field(..., min_length=1, max_length=100)
    telefono: Optional[str] = None
    disponibilidad: Optional[str] = None
    activo: bool = True

class EncargadoCreate(EncargadoBase):
    pass

class EncargadoUpdate(BaseModel):
    nombre: Optional[str] = None
    telefono: Optional[str] = None
    disponibilidad: Optional[str] = None
    activo: Optional[bool] = None

class EncargadoOut(EncargadoBase):
    id: int
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


# ── Áreas ────────────────────────────────────────────────────────────────────

class AreaBase(BaseModel):
    nombre: str = Field(..., min_length=1, max_length=100)
    descripcion: Optional[str] = None
    ubicacion: Optional[str] = None
    activa: bool = True

class AreaCreate(AreaBase):
    pass

class AreaUpdate(BaseModel):
    nombre: Optional[str] = None
    descripcion: Optional[str] = None
    ubicacion: Optional[str] = None
    activa: Optional[bool] = None

class AreaOut(AreaBase):
    id: int
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


# ── Turnos ───────────────────────────────────────────────────────────────────

class TurnoBase(BaseModel):
    fecha: date
    hora_inicio: time
    hora_fin: time
    id_encargado: int
    id_area: int
    estado: TurnoEstado = TurnoEstado.PENDIENTE
    notas: Optional[str] = None

class TurnoCreate(TurnoBase):
    pass

class TurnoUpdate(BaseModel):
    fecha: Optional[date] = None
    hora_inicio: Optional[time] = None
    hora_fin: Optional[time] = None
    id_encargado: Optional[int] = None
    id_area: Optional[int] = None
    estado: Optional[TurnoEstado] = None
    notas: Optional[str] = None

class TurnoOut(TurnoBase):
    id: int
    encargado: Optional[EncargadoOut] = None
    area: Optional[AreaOut] = None
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


# ── Inventario ───────────────────────────────────────────────────────────────

class InventarioBase(BaseModel):
    nombre: str = Field(..., min_length=1, max_length=150)
    cantidad_actual: float = Field(..., ge=0)
    cantidad_minima: float = Field(..., ge=0)
    unidad: str = Field(..., min_length=1, max_length=30)
    categoria: Optional[str] = None
    proveedor: Optional[str] = None

class InventarioCreate(InventarioBase):
    pass

class InventarioUpdate(BaseModel):
    nombre: Optional[str] = None
    cantidad_actual: Optional[float] = None
    cantidad_minima: Optional[float] = None
    unidad: Optional[str] = None
    categoria: Optional[str] = None
    proveedor: Optional[str] = None

class InventarioOut(InventarioBase):
    id: int
    bajo_stock: bool = False
    updated_at: Optional[datetime] = None
    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_with_stock(cls, obj):
        data = cls.model_validate(obj)
        data.bajo_stock = obj.bajo_stock
        return data
