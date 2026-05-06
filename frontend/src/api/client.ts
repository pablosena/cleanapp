import type {
  Encargado, Area, Turno, InventarioItem, DashboardData, TurnoEstado
} from "../types";

const BASE: string =
  (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_API_URL) ||
  "http://localhost:8000";

async function req<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? `Error ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// Dashboard
export const getDashboard = () => req<DashboardData>("/dashboard");

// Encargados
export const getEncargados = () => req<Encargado[]>("/encargados");
export const createEncargado = (d: Omit<Encargado, "id" | "created_at">) =>
  req<Encargado>("/encargados", { method: "POST", body: JSON.stringify(d) });
export const updateEncargado = (id: number, d: Partial<Encargado>) =>
  req<Encargado>(`/encargados/${id}`, { method: "PUT", body: JSON.stringify(d) });
export const deleteEncargado = (id: number) =>
  req<void>(`/encargados/${id}`, { method: "DELETE" });

// Áreas
export const getAreas = () => req<Area[]>("/areas");
export const createArea = (d: Omit<Area, "id" | "created_at">) =>
  req<Area>("/areas", { method: "POST", body: JSON.stringify(d) });
export const updateArea = (id: number, d: Partial<Area>) =>
  req<Area>(`/areas/${id}`, { method: "PUT", body: JSON.stringify(d) });
export const deleteArea = (id: number) =>
  req<void>(`/areas/${id}`, { method: "DELETE" });

// Turnos
export const getTurnos = (params?: {
  fecha_desde?: string; fecha_hasta?: string;
  id_encargado?: number; id_area?: number; estado?: TurnoEstado;
}) => {
  const qs = new URLSearchParams(
    Object.entries(params ?? {}).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])
  ).toString();
  return req<Turno[]>(`/turnos${qs ? `?${qs}` : ""}`);
};
export const createTurno = (d: Omit<Turno, "id" | "encargado" | "area" | "created_at">) =>
  req<Turno>("/turnos", { method: "POST", body: JSON.stringify(d) });
export const updateTurno = (id: number, d: Partial<Turno>) =>
  req<Turno>(`/turnos/${id}`, { method: "PUT", body: JSON.stringify(d) });
export const deleteTurno = (id: number) =>
  req<void>(`/turnos/${id}`, { method: "DELETE" });

// Inventario
export const getInventario = () => req<InventarioItem[]>("/inventario");
export const createInventarioItem = (d: Omit<InventarioItem, "id" | "bajo_stock" | "updated_at">) =>
  req<InventarioItem>("/inventario", { method: "POST", body: JSON.stringify(d) });
export const updateInventarioItem = (id: number, d: Partial<InventarioItem>) =>
  req<InventarioItem>(`/inventario/${id}`, { method: "PUT", body: JSON.stringify(d) });
export const deleteInventarioItem = (id: number) =>
  req<void>(`/inventario/${id}`, { method: "DELETE" });

// Excel export
export const exportarReporte = async () => {
  const res = await fetch(`${BASE}/exportar/reporte`);
  if (!res.ok) throw new Error("Error al exportar");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `reporte_limpieza_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
};

// Seed
export const seedData = () => req("/dev/seed", { method: "POST" });
