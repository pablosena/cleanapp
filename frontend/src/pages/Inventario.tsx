import { useEffect, useState } from "react";
import {
  getInventario, createInventarioItem, updateInventarioItem, deleteInventarioItem,
  exportarReporte,
} from "../api/client";
import type { InventarioItem } from "../types";
import Modal from "../components/Modal";
import { Plus, Pencil, Trash2, Download, AlertTriangle, CheckCircle2, Package } from "lucide-react";

type FormData = Omit<InventarioItem, "id" | "bajo_stock" | "updated_at">;

const emptyForm = (): FormData => ({
  nombre: "", cantidad_actual: 0, cantidad_minima: 0,
  unidad: "unidades", categoria: "", proveedor: "",
});

const CATEGORIAS = ["Químicos", "Papel", "EPP", "Equipamiento", "Consumibles", "Otro"];
const UNIDADES = ["unidades", "litros", "kg", "rollos", "pares", "metros", "cajas"];

export default function Inventario() {
  const [items, setItems] = useState<InventarioItem[]>([]);
  const [form, setForm] = useState<FormData>(emptyForm());
  const [editing, setEditing] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [filtro, setFiltro] = useState<"todos" | "bajo">("todos");

  const load = async () => { setItems(await getInventario()); };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(emptyForm()); setEditing(null); setOpen(true); };
  const openEdit = (item: InventarioItem) => {
    setForm({ nombre: item.nombre, cantidad_actual: item.cantidad_actual, cantidad_minima: item.cantidad_minima,
      unidad: item.unidad, categoria: item.categoria ?? "", proveedor: item.proveedor ?? "" });
    setEditing(item.id); setOpen(true);
  };

  const save = async () => {
    setLoading(true);
    try {
      if (editing) await updateInventarioItem(editing, form);
      else await createInventarioItem(form);
      await load(); setOpen(false);
    } catch (e: any) { alert(e.message); }
    finally { setLoading(false); }
  };

  const remove = async (id: number) => {
    if (!confirm("¿Eliminar este ítem?")) return;
    await deleteInventarioItem(id); await load();
  };

  const handleExport = async () => {
    setExporting(true);
    try { await exportarReporte(); }
    catch (e: any) { alert("Error al exportar: " + e.message); }
    finally { setExporting(false); }
  };

  const displayed = filtro === "bajo" ? items.filter(i => i.bajo_stock) : items;
  const bajoCount = items.filter(i => i.bajo_stock).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Inventario</h1>
          <p className="text-slate-500 text-sm mt-0.5">Control de materiales y suministros de limpieza</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleExport} disabled={exporting}
            className="flex items-center gap-2 border border-teal-600 text-teal-700 hover:bg-teal-50 text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Download size={16} />
            {exporting ? "Exportando…" : "Exportar Excel"}
          </button>
          <button onClick={openCreate}
            className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Plus size={16} /> Nuevo Ítem
          </button>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex items-center gap-2">
        <button onClick={() => setFiltro("todos")}
          className={`text-sm px-4 py-1.5 rounded-full font-medium transition-colors ${filtro === "todos" ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
          Todos ({items.length})
        </button>
        <button onClick={() => setFiltro("bajo")}
          className={`flex items-center gap-1.5 text-sm px-4 py-1.5 rounded-full font-medium transition-colors ${filtro === "bajo" ? "bg-red-500 text-white" : "bg-red-50 text-red-600 hover:bg-red-100"}`}>
          <AlertTriangle size={13} /> Bajo Stock ({bajoCount})
        </button>
      </div>

      {/* Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayed.map((item) => {
          const pct = item.cantidad_minima > 0
            ? Math.min((item.cantidad_actual / (item.cantidad_minima * 2)) * 100, 100)
            : 100;
          return (
            <div key={item.id} className={`bg-white border rounded-xl p-5 shadow-sm ${item.bajo_stock ? "border-red-200" : "border-slate-200"}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${item.bajo_stock ? "bg-red-100 text-red-600" : "bg-teal-50 text-teal-600"}`}>
                    <Package size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 text-sm truncate">{item.nombre}</p>
                    <p className="text-xs text-slate-400">{item.categoria || "Sin categoría"}</p>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-teal-600 transition-colors">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => remove(item.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-end justify-between mb-1.5">
                  <span className={`text-2xl font-bold ${item.bajo_stock ? "text-red-600" : "text-slate-800"}`}>
                    {item.cantidad_actual}
                  </span>
                  <span className="text-xs text-slate-400">mín: {item.cantidad_minima} {item.unidad}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${item.bajo_stock ? "bg-red-400" : "bg-teal-400"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  {item.bajo_stock
                    ? <><AlertTriangle size={12} className="text-red-500" /><span className="text-xs text-red-600 font-medium">Reponer urgente</span></>
                    : <><CheckCircle2 size={12} className="text-green-500" /><span className="text-xs text-green-600">Stock OK</span></>
                  }
                  <span className="ml-auto text-xs text-slate-400">{item.unidad}</span>
                </div>
              </div>
            </div>
          );
        })}
        {displayed.length === 0 && (
          <p className="col-span-full text-center py-12 text-slate-400">No hay ítems para mostrar.</p>
        )}
      </div>

      {/* Modal */}
      <Modal title={editing ? "Editar Ítem" : "Nuevo Ítem de Inventario"} open={open} onClose={() => setOpen(false)}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nombre del producto *</label>
            <input value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Cantidad actual *</label>
              <input type="number" min="0" step="0.01" value={form.cantidad_actual}
                onChange={e => setForm(f => ({ ...f, cantidad_actual: Number(e.target.value) }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Cantidad mínima *</label>
              <input type="number" min="0" step="0.01" value={form.cantidad_minima}
                onChange={e => setForm(f => ({ ...f, cantidad_minima: Number(e.target.value) }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Unidad *</label>
              <select value={form.unidad} onChange={e => setForm(f => ({ ...f, unidad: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none">
                {UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
              <select value={form.categoria} onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none">
                <option value="">— Sin categoría —</option>
                {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Proveedor</label>
            <input value={form.proveedor} onChange={e => setForm(f => ({ ...f, proveedor: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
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
