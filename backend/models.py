from sqlalchemy import (
    Column, Integer, String, DateTime, Date, Time,
    ForeignKey, Enum, Float, Text, Boolean
)
from sqlalchemy.orm import relationship, declarative_base
from sqlalchemy.sql import func
import enum

Base = declarative_base()


class TurnoEstado(str, enum.Enum):
    PENDIENTE = "Pendiente"
    EN_CURSO = "En Curso"
    COMPLETADO = "Completado"
    CANCELADO = "Cancelado"


class Encargado(Base):
    __tablename__ = "encargados"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), nullable=False)
    telefono = Column(String(30), nullable=True)
    disponibilidad = Column(String(200), nullable=True)  # ej: "Lunes-Viernes 08:00-16:00"
    activo = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    turnos = relationship("Turno", back_populates="encargado")


class Area(Base):
    __tablename__ = "areas"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), nullable=False, unique=True)
    descripcion = Column(Text, nullable=True)
    ubicacion = Column(String(200), nullable=True)
    activa = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    turnos = relationship("Turno", back_populates="area")


class Turno(Base):
    __tablename__ = "turnos"

    id = Column(Integer, primary_key=True, index=True)
    fecha = Column(Date, nullable=False)
    hora_inicio = Column(Time, nullable=False)
    hora_fin = Column(Time, nullable=False)
    id_encargado = Column(Integer, ForeignKey("encargados.id"), nullable=False)
    id_area = Column(Integer, ForeignKey("areas.id"), nullable=False)
    estado = Column(Enum(TurnoEstado), default=TurnoEstado.PENDIENTE, nullable=False)
    notas = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    encargado = relationship("Encargado", back_populates="turnos")
    area = relationship("Area", back_populates="turnos")


class Inventario(Base):
    __tablename__ = "inventario"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(150), nullable=False, unique=True)
    cantidad_actual = Column(Float, nullable=False, default=0)
    cantidad_minima = Column(Float, nullable=False, default=0)
    unidad = Column(String(30), nullable=False)  # ej: litros, unidades, kg, rollos
    categoria = Column(String(80), nullable=True)  # ej: Químicos, Papel, EPP
    proveedor = Column(String(150), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    @property
    def bajo_stock(self) -> bool:
        return self.cantidad_actual <= self.cantidad_minima
