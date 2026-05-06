import { useEffect, useState } from "react";
import { getAreas, createArea, updateArea, deleteArea } from "../api/client";
import type { Area } from "../types";
import Modal from "../components/Modal";
import { Plus, Pencil, Trash2, MapPin } from "lucide-react";

const empty = (): Omit<Area, "id" | "created_at"> => ({
  nombre: "", descripcion: "", ubicacion: "", activa: true,
});

export default function Areas() {
  const [items, setItems] = useState<Area[]>([]);
  const [form, setForm] = useState(empty());
  const [editing, setEditing] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = async () => { setItems(await getAreas()); };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(empty()); setEditing(null); setOpen(true); };
  const openEdit = (a: Area) => {
    setForm({ nombre: a.nombre, descripcion: a.descripcion ?? "", ubicacion: a.ubicacion ?? "", activa: a.activa });
    setEditing(a.id); setOpen(true);
  };

  const save = async () => {
    setLoading(true);
    try {
      if (editing) await updateArea(editing, form);
      else await createArea(form);
      await load(); setOpen(false);
    } catch (e: any) { alert(e.message); }
    finally { setLoading(false); }
  };

  const remove = async (id: number) => {
    if (!confirm("¿Eliminar esta área?")) return;
    try { await deleteArea(id); await load(); }
    catch (e: any) { alert(e.message); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Áreas</h1>
          <p className="text-slate-500 text-sm mt-0.5">Zonas y sectores de las instalaciones</p>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shadow-sm">
          <Plus size={16} /> Nueva Área
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((a) => (
          <div key={a.id} className={`bg-white border rounded-xl p-5 shadow-sm ${!a.activa ? "opacity-60 border-dashed" : "border-slate-200"}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                  <MapPin size={18} />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 truncate">{a.nombre}</p>
                  <span className={`text-xs font-medium ${a.activa ? "text-green-600" : "text-slate-400"}`}>
                    {a.activa ? "Activa" : "Inactiva"}
                  </span>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => openEdit(a)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-teal-600 transition-colors">
                  <Pencil size={14} />
                </button>
                <button onClick={() => remove(a.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            {(a.descripcion || a.ubicacion) && (
              <div className="mt-3 space-y-1 text-sm text-slate-500">
                {a.descripcion && <p className="text-xs leading-relaxed">{a.descripcion}</p>}
                {a.ubicacion && <p className="text-xs text-slate-400">📍 {a.ubicacion}</p>}
              </div>
            )}
          </div>
        ))}
        {items.length === 0 && (
          <p className="col-span-full text-center py-12 text-slate-400">No hay áreas registradas.</p>
        )}
      </div>

      <Modal title={editing ? "Editar Área" : "Nueva Área"} open={open} onClose={() => setOpen(false)} size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nombre *</label>
            <input value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Descripción</label>
            <textarea value={form.descripcion} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} rows={2}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none resize-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Ubicación</label>
            <input value={form.ubicacion} onChange={e => setForm(f => ({ ...f, ubicacion: e.target.value }))}
              placeholder="ej: Planta Baja, 1er Piso"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="activa" checked={form.activa} onChange={e => setForm(f => ({ ...f, activa: e.target.checked }))}
              className="rounded text-teal-600 focus:ring-teal-500" />
            <label htmlFor="activa" className="text-sm text-slate-700">Activa</label>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setOpen(false)}
              className="flex-1 border border-slate-300 text-slate-700 text-sm font-medium py-2 rounded-lg hover:bg-slate-50 transition-colors">
              Cancelar
            </button>
            <button onClick={save} disabled={loading || !form.nombre.trim()}
              className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-lg transition-colors">
              {loading ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
