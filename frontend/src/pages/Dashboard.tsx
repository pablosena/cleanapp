import { useEffect, useState } from "react";
import { getDashboard } from "../api/client";
import type { DashboardData } from "../types";
import { AlertTriangle, CheckCircle2, Clock, Users, MapPin, RefreshCw } from "lucide-react";

const ESTADO_STYLES: Record<string, string> = {
  "Pendiente": "bg-yellow-100 text-yellow-800 border-yellow-300",
  "En Curso": "bg-blue-100 text-blue-800 border-blue-300",
  "Completado": "bg-green-100 text-green-800 border-green-300",
  "Cancelado": "bg-red-100 text-red-800 border-red-300",
};

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { setData(await getDashboard()); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <RefreshCw className="animate-spin text-teal-600" size={36} />
    </div>
  );
  if (!data) return <p className="text-red-500">Error al cargar el dashboard.</p>;

  const stats = [
    { label: "Turnos Hoy", value: data.total_turnos_hoy, icon: Clock, color: "bg-teal-50 text-teal-700 border-teal-200" },
    { label: "Completados", value: data.completados_hoy, icon: CheckCircle2, color: "bg-green-50 text-green-700 border-green-200" },
    { label: "Encargados Activos", value: data.total_encargados_activos, icon: Users, color: "bg-blue-50 text-blue-700 border-blue-200" },
    { label: "Áreas Activas", value: data.total_areas_activas, icon: MapPin, color: "bg-violet-50 text-violet-700 border-violet-200" },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {new Date(data.fecha_hoy + "T12:00:00").toLocaleDateString("es-AR", {
              weekday: "long", year: "numeric", month: "long", day: "numeric"
            })}
          </p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-teal-600 transition-colors">
          <RefreshCw size={15} /> Actualizar
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className={`rounded-xl border p-5 flex items-center gap-4 ${color}`}>
            <Icon size={28} className="opacity-80 shrink-0" />
            <div>
              <p className="text-3xl font-bold leading-none">{value}</p>
              <p className="text-xs font-medium mt-1 opacity-75">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Turnos del día */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <Clock size={18} className="text-teal-600" />
            <h2 className="font-semibold text-slate-700">Turnos de Hoy</h2>
            <span className="ml-auto text-xs bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full font-medium">
              {data.turnos_hoy.length}
            </span>
          </div>
          {data.turnos_hoy.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-8">No hay turnos programados hoy.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.turnos_hoy.map((t) => (
                <li key={t.id} className="px-5 py-3 flex items-center gap-3">
                  <div className="text-xs text-slate-500 w-20 shrink-0 font-mono">
                    {t.hora_inicio.slice(0, 5)} – {t.hora_fin.slice(0, 5)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{t.area?.nombre ?? "—"}</p>
                    <p className="text-xs text-slate-400 truncate">{t.encargado?.nombre ?? "—"}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded border font-medium shrink-0 ${ESTADO_STYLES[t.estado]}`}>
                    {t.estado}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Alertas de inventario */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <AlertTriangle size={18} className="text-amber-500" />
            <h2 className="font-semibold text-slate-700">Alertas de Stock</h2>
            {data.total_alertas > 0 && (
              <span className="ml-auto text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
                {data.total_alertas} ítems
              </span>
            )}
          </div>
          {data.alertas_inventario.length === 0 ? (
            <div className="flex flex-col items-center py-8 gap-2 text-green-600">
              <CheckCircle2 size={32} />
              <p className="text-sm font-medium">Todo el inventario en orden</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.alertas_inventario.map((item) => (
                <li key={item.id} className="px-5 py-3 flex items-center gap-3">
                  <AlertTriangle size={15} className="text-amber-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{item.nombre}</p>
                    <p className="text-xs text-slate-400">{item.categoria ?? "Sin categoría"}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-red-600">{item.cantidad_actual} {item.unidad}</p>
                    <p className="text-xs text-slate-400">mín: {item.cantidad_minima}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
