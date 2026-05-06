export type TurnoEstado = "Pendiente" | "En Curso" | "Completado" | "Cancelado";

export interface Encargado {
  id: number;
  nombre: string;
  telefono?: string;
  disponibilidad?: string;
  activo: boolean;
  created_at?: string;
}

export interface Area {
  id: number;
  nombre: string;
  descripcion?: string;
  ubicacion?: string;
  activa: boolean;
  created_at?: string;
}

export interface Turno {
  id: number;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  id_encargado: number;
  id_area: number;
  estado: TurnoEstado;
  notas?: string;
  encargado?: Encargado;
  area?: Area;
  created_at?: string;
}

export interface InventarioItem {
  id: number;
  nombre: string;
  cantidad_actual: number;
  cantidad_minima: number;
  unidad: string;
  categoria?: string;
  proveedor?: string;
  bajo_stock: boolean;
  updated_at?: string;
}

export interface DashboardData {
  fecha_hoy: string;
  turnos_hoy: Turno[];
  total_turnos_hoy: number;
  completados_hoy: number;
  alertas_inventario: InventarioItem[];
  total_alertas: number;
  total_encargados_activos: number;
  total_areas_activas: number;
}
