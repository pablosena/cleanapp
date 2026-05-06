import { useState } from "react";
import Dashboard from "./pages/Dashboard";
import Encargados from "./pages/Encargados";
import Areas from "./pages/Areas";
import Turnos from "./pages/Turnos";
import Inventario from "./pages/Inventario";
import { seedData } from "./api/client";
import {
  LayoutDashboard, Users, MapPin, CalendarDays, Package,
  Sparkles, Menu, X, FlaskConical
} from "lucide-react";

type Page = "dashboard" | "encargados" | "areas" | "turnos" | "inventario";

const NAV_ITEMS: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "turnos", label: "Turnos", icon: CalendarDays },
  { id: "encargados", label: "Encargados", icon: Users },
  { id: "areas", label: "Áreas", icon: MapPin },
  { id: "inventario", label: "Inventario", icon: Package },
];

const PAGES: Record<Page, JSX.Element> = {
  dashboard: <Dashboard />,
  encargados: <Encargados />,
  areas: <Areas />,
  turnos: <Turnos />,
  inventario: <Inventario />,
};

export default function App() {
  const [page, setPage] = useState<Page>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedData();
      alert("Datos de ejemplo cargados. Recarga la página.");
      window.location.reload();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSeeding(false);
    }
  };

  const navigate = (p: Page) => { setPage(p); setSidebarOpen(false); };

  const Sidebar = () => (
    <aside className="flex flex-col h-full bg-slate-900 text-white">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-slate-800 flex items-center gap-3">
        <div className="w-8 h-8 bg-teal-500 rounded-lg flex items-center justify-center">
          <Sparkles size={16} className="text-white" />
        </div>
        <div>
          <p className="font-bold text-sm leading-tight">CleanApp</p>
          <p className="text-slate-400 text-xs">Gestión de Limpieza</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => navigate(id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
              page === id
                ? "bg-teal-600 text-white"
                : "text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
      </nav>

      {/* Seed button (dev) */}
      <div className="px-3 py-4 border-t border-slate-800">
        <button
          onClick={handleSeed}
          disabled={seeding}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
        >
          <FlaskConical size={14} />
          {seeding ? "Cargando datos…" : "Cargar datos de ejemplo"}
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop sidebar */}
      <div className="hidden lg:block w-56 shrink-0 h-screen sticky top-0">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-56">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Mobile topbar */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 bg-white border-b border-slate-200 sticky top-0 z-30">
          <button onClick={() => setSidebarOpen(true)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-teal-500 rounded flex items-center justify-center">
              <Sparkles size={12} className="text-white" />
            </div>
            <span className="font-bold text-slate-800 text-sm">CleanApp</span>
          </div>
        </div>

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8 max-w-6xl w-full mx-auto">
          {PAGES[page]}
        </main>
      </div>
    </div>
  );
}
