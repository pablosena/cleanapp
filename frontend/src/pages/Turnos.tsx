import { useEffect, useState } from "react";
import { getTurnos, createTurno, updateTurno, deleteTurno, getEncargados, getAreas } from "../api/client";
import type { Turno, Encargado, Area, TurnoEstado } from "../types";
import Modal from "../components/Modal";
import { Plus, Pencil, Trash2, Filter, Calendar } from "lucide-react";

const ESTADOS: TurnoEstado[] = ["Pendiente", "En Curso", "Completado", "Cancelado"];

const ESTADO_STYLES: Record<string, string> = {
  "Pendiente": "bg-yellow-100 text-yellow-800 border-yellow-200",
  "En Curso": "bg-blue-100 text-blue-800 border-blue-200",
  "Completado": "bg-green-100 text-green-800 border-green-200",
  "Cancelado": "bg-red-100 text-red-800 border-red-200",
};

type FormData = {
  fecha: string; hora_inicio: string; hora_fin: string;
  id_encargado: string; id_area: string;
  estado: TurnoEstado; notas: string;
};

const emptyForm = (): FormData => ({
  fecha: new Date().toISOString().slice(0, 10),
  hora_inicio: "08:00", hora_fin: "10:00",
  id_encargado: "", id_area: "",
  estado: "Pendiente", notas: "",
});

export default function Turnos() {
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [encargados, setEncargados] = useState<Encargado[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [form, setForm] = useState<FormData>(emptyForm());
  const [editing, setEditing] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filtroFecha, setFiltroFecha] = useState(new Date().toISOString().slice(0, 10));

  const load = async () => {
    const [t, e, a] = await Promise.all([
      getTurnos({ fecha_desde: filtroFecha, fecha_hasta: filtroFecha }),
      getEncargados(), getAreas()
    ]);
    setTurnos(t); setEncargados(e); setAreas(a);
  };

  useEffect(() => { load(); }, [filtroFecha]);

  const openCreate = () => {
    setForm({ ...emptyForm(), fecha: filtroFecha });
    setEditing(null); setOpen(true);
  };
  const openEdit = (t: Turno) => {
    setForm({
      fecha: t.fecha, hora_inicio: t.hora_inicio.slice(0, 5),
      hora_fin: t.hora_fin.slice(0, 5),
      id_encargado: String(t.id_encargado), id_area: String(t.id_area),
      estado: t.estado, notas: t.notas ?? "",
    });
    setEditing(t.id); setOpen(true);
  };

  const save = async () => {
    if (!form.id_encargado || !form.id_area) return alert("Seleccione encargado y área");
    setLoading(true);
    try {
      const payload = {
        fecha: form.fecha, hora_inicio: form.hora_inicio,
        hora_fin: form.hora_fin, id_encargado: Number(form.id_encargado),
        id_area: Number(form.id_area), estado: form.estado, notas: form.notas,
      };
      if (editing) await updateTurno(editing, payload);
      else await createTurno(payload);
      await load(); setOpen(false);
    } catch (e: any) { alert(e.message); }
    finally { setLoading(false); }
  };

  const remove = async (id: number) => {
    if (!confirm("¿Eliminar este turno?")) return;
    await deleteTurno(id); await load();
  };

  const changeEstado = async (id: number, estado: TurnoEstado) => {
    await updateTurno(id, { estado }); await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Turnos</h1>
          <p className="text-slate-500 text-sm mt-0.5">Asignación y control de turnos de limpieza</p>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shadow-sm">
          <Plus size={16} /> Asignar Turno
        </button>
      </div>

      {/* Date filter */}
      <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3 w-fit shadow-sm">
        <Calendar size={16} className="text-slate-400" />
        <label className="text-sm text-slate-600 font-medium">Fecha:</label>
        <input type="date" value={filtroFecha} onChange={e => setFiltroFecha(e.target.value)}
          className="text-sm border-0 outline-none text-slate-700 focus:ring-0" />
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Horario</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Encargado</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Área</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Estado</th>
                <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {turnos.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3 font-mono text-slate-700">
                    {t.hora_inicio.slice(0, 5)} – {t.hora_fin.slice(0, 5)}
                  </td>
                  <td className="px-5 py-3 text-slate-700">{t.encargado?.nombre ?? "—"}</td>
                  <td className="px-5 py-3 text-slate-700">{t.area?.nombre ?? "—"}</td>
                  <td className="px-5 py-3">
                    <select
                      value={t.estado}
                      onChange={e => changeEstado(t.id, e.target.value as TurnoEstado)}
                      className={`text-xs font-medium px-2 py-1 rounded border cursor-pointer outline-none ${ESTADO_STYLES[t.estado]}`}
                    >
                      {ESTADOS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(t)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-teal-600 transition-colors">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => remove(t.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {turnos.length === 0 && (
            <p className="text-center py-12 text-slate-400">No hay turnos para esta fecha.</p>
          )}
        </div>
      </div>

      {/* Modal */}
      <Modal title={editing ? "Editar Turno" : "Asignar Turno"} open={open} onClose={() => setOpen(false)}>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Fecha *</label>
              <input type="date" value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Inicio *</label>
              <input type="time" value={form.hora_inicio} onChange={e => setForm(f => ({ ...f, hora_inicio: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Fin *</label>
              <input type="time" value={form.hora_fin} onChange={e => setForm(f => ({ ...f, hora_fin: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Encargado *</label>
            <select value={form.id_encargado} onChange={e => setForm(f => ({ ...f, id_encargado: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none">
              <option value="">— Seleccionar —</option>
              {encargados.filter(e => e.activo).map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Área *</label>
            <select value={form.id_area} onChange={e => setForm(f => ({ ...f, id_area: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none">
              <option value="">— Seleccionar —</option>
              {areas.filter(a => a.activa).map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
            <select value={form.estado} onChange={e => setForm(f => ({ ...f, estado: e.target.value as TurnoEstado }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none">
              {ESTADOS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Notas</label>
            <textarea value={form.notas} onChange={e => setForm(f => ({ ...f, notas: e.target.value }))} rows={2}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setOpen(false)}
              className="flex-1 border border-slate-300 text-slate-700 text-sm font-medium py-2 rounded-lg hover:bg-slate-50 transition-colors">
              Cancelar
            </button>
            <button onClick={save} disabled={loading}
              className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-lg transition-colors">
              {loading ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
