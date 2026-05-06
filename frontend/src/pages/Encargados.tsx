import { useEffect, useState } from "react";
import { getEncargados, createEncargado, updateEncargado, deleteEncargado } from "../api/client";
import type { Encargado } from "../types";
import Modal from "../components/Modal";
import { Plus, Pencil, Trash2, UserCheck, UserX, Phone, Clock } from "lucide-react";

const empty = (): Omit<Encargado, "id" | "created_at"> => ({
  nombre: "", telefono: "", disponibilidad: "", activo: true,
});

export default function Encargados() {
  const [items, setItems] = useState<Encargado[]>([]);
  const [form, setForm] = useState(empty());
  const [editing, setEditing] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);

  const load = async () => { setItems(await getEncargados()); };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(empty()); setEditing(null); setOpen(true); };
  const openEdit = (e: Encargado) => {
    setForm({ nombre: e.nombre, telefono: e.telefono ?? "", disponibilidad: e.disponibilidad ?? "", activo: e.activo });
    setEditing(e.id); setOpen(true);
  };

  const save = async () => {
    setLoading(true);
    try {
      if (editing) await updateEncargado(editing, form);
      else await createEncargado(form);
      await load(); setOpen(false);
    } catch (e: any) { alert(e.message); }
    finally { setLoading(false); }
  };

  const remove = async (id: number) => {
    if (!confirm("¿Eliminar este encargado?")) return;
    setDeleting(id);
    try { await deleteEncargado(id); await load(); }
    catch (e: any) { alert(e.message); }
    finally { setDeleting(null); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Encargados</h1>
          <p className="text-slate-500 text-sm mt-0.5">Gestión del personal de limpieza</p>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shadow-sm">
          <Plus size={16} /> Nuevo Encargado
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((e) => (
          <div key={e.id} className={`bg-white border rounded-xl p-5 shadow-sm transition-opacity ${!e.activo ? "opacity-60" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-bold text-sm shrink-0">
                  {e.nombre.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 truncate">{e.nombre}</p>
                  <span className={`text-xs font-medium ${e.activo ? "text-green-600" : "text-slate-400"}`}>
                    {e.activo ? "Activo" : "Inactivo"}
                  </span>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => openEdit(e)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-teal-600 transition-colors">
                  <Pencil size={15} />
                </button>
                <button onClick={() => remove(e.id)} disabled={deleting === e.id}
                  className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              {e.telefono && (
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Phone size={13} /> {e.telefono}
                </div>
              )}
              {e.disponibilidad && (
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Clock size={13} /> {e.disponibilidad}
                </div>
              )}
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="col-span-full text-center py-12 text-slate-400">No hay encargados registrados.</p>
        )}
      </div>

      <Modal title={editing ? "Editar Encargado" : "Nuevo Encargado"} open={open} onClose={() => setOpen(false)} size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nombre *</label>
            <input value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Teléfono</label>
            <input value={form.telefono} onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Disponibilidad</label>
            <input value={form.disponibilidad} onChange={e => setForm(f => ({ ...f, disponibilidad: e.target.value }))}
              placeholder="ej: Lun-Vie 07:00-15:00"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="activo" checked={form.activo} onChange={e => setForm(f => ({ ...f, activo: e.target.checked }))}
              className="rounded text-teal-600 focus:ring-teal-500" />
            <label htmlFor="activo" className="text-sm text-slate-700">Activo</label>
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
