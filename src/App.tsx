/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import UserApp from "./views/UserApp";
import AdminApp from "./views/AdminApp";
import Login from "./views/Login";
import { LogOut, Loader2 } from "lucide-react";
import { useAuth } from "./components/AuthProvider";

export default function App() {
  const { currentUser, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center">
        <Loader2 className="animate-spin text-sage w-10 h-10" />
      </div>
    );
  }

  if (!currentUser) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-sand relative">
      {/* Logout Button (Top Right) */}
      <button 
        onClick={() => logout()}
        className="fixed top-4 right-4 md:top-6 md:right-6 z-[9999] flex items-center gap-2 bg-white/40 hover:bg-white/80 backdrop-blur-md p-2 md:p-3 px-4 md:px-5 rounded-full border border-border/50 shadow-sm text-earth transition-all group"
        title="Cerrar sesión"
      >
        <LogOut size={14} className="group-hover:rotate-12 transition-transform md:w-4 md:h-4" />
        <span className="text-[10px] font-bold uppercase tracking-widest hidden sm:inline">Salir</span>
      </button>

      {currentUser.role === 'user' ? <UserApp /> : <AdminApp />}
    </div>
  );
}
