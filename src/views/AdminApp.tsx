import { useState, useMemo, ReactNode, useEffect, ComponentType } from 'react';
import { 
  Users, 
  CheckSquare, 
  Calendar as CalendarIcon, 
  LayoutDashboard,
  Search,
  Plus,
  MoreVertical,
  ChevronRight,
  X,
  Sparkles,
  Menu,
  Loader2,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ZenCard, ZenButton } from '../components/ZenUI';
import { User, Event, EventTargetType, DailyMessage, GlobalObjective } from '../types';
import { NatureAvatar } from '../components/NatureAvatar';
import { notificationService } from '../services/notificationService';
import { ZenCalendar } from '../components/ZenCalendar';
import { useAuth } from '../components/AuthProvider';
import { firebaseService } from '../services/firebaseService';

type AdminTab = 'dashboard' | 'users' | 'plans' | 'calendar';

// Moving UI components outside to prevent focus loss on re-render
const SidebarItem = ({ id, icon: Icon, label, activeTab, setActiveTab, setIsSidebarOpen }: {
  id: AdminTab,
  icon: ComponentType<{ size?: number }>,
  label: string,
  activeTab: AdminTab,
  setActiveTab: (id: AdminTab) => void,
  setIsSidebarOpen: (open: boolean) => void
}) => (
  <button
    onClick={() => { setActiveTab(id); setIsSidebarOpen(false); }}
    className={`w-full flex items-center gap-4 px-6 py-4 transition-all ${
      activeTab === id 
        ? 'bg-sand text-sage border-r-4 border-sage font-bold' 
        : 'text-muted hover:bg-sand/50 hover:text-earth'
    }`}
  >
    <Icon size={20} />
    <span className="text-sm tracking-wide">{label}</span>
  </button>
);

const Modal = ({ title, children, onClose }: { title: string, children: ReactNode, onClose: () => void }) => (
  <motion.div 
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-[10000] flex items-center justify-center p-4 md:p-6 bg-earth/20 backdrop-blur-sm"
    onClick={onClose}
  >
    <motion.div 
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.95, opacity: 0 }}
      className="bg-white rounded-[32px] sm:rounded-[40px] border border-border zen-shadow w-full max-w-lg overflow-hidden max-h-[90vh] flex flex-col"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-6 md:p-8 border-b border-border flex justify-between items-center bg-card-bg shrink-0">
        <h3 className="text-lg md:text-xl font-serif italic text-earth">{title}</h3>
        <button onClick={onClose} className="p-2 hover:bg-sand rounded-full transition-colors">
          <X size={20} />
        </button>
      </div>
      <div className="p-6 md:p-8 overflow-y-auto font-sans">
        {children}
      </div>
    </motion.div>
  </motion.div>
);

export default function AdminApp() {
  const { currentUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [users, setUsers] = useState<User[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [dailyMessages, setDailyMessages] = useState<DailyMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState<'event' | 'global_objectives' | 'daily_message' | 'user_detail' | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const [newEvent, setNewEvent] = useState({
    title: '',
    date: new Date().toISOString().split('T')[0],
    time: '19:00',
    description: '',
    targetType: 'all' as EventTargetType,
    targetId: ''
  });

  const [newMessage, setNewMessage] = useState("");
  const [newGlobalObjective, setNewGlobalObjective] = useState("");
  const [globalObjectives, setGlobalObjectives] = useState<GlobalObjective[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [userDetailStats, setUserDetailStats] = useState<{ completed: number; total: number; events: number } | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [eventErrors, setEventErrors] = useState<{ title?: string; targetId?: string }>({});

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [allUsers, allEvents, allMessages, allGlobalObjs] = await Promise.all([
          firebaseService.getAllUsers(),
          firebaseService.getEvents(),
          firebaseService.getAllMessages(),
          firebaseService.getGlobalObjectives(),
        ]);
        setUsers(allUsers);
        setEvents(allEvents);
        setDailyMessages(allMessages);
        setGlobalObjectives(allGlobalObjs);
      } catch (error) {
        console.error("Error fetching admin data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter(u =>
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [users, searchQuery]);

  const openUserDetail = async (user: User) => {
    setSelectedUser(user);
    setUserDetailStats(null);
    setShowModal('user_detail');
    setIsLoadingStats(true);
    try {
      const stats = await firebaseService.getUserObjectiveStats(user.id);
      const userEvents = events.filter(e =>
        e.targetType === 'all' ||
        (e.targetType === 'user' && e.targetId === user.id) ||
        (e.targetType === 'group' && user.areas_of_work.includes(e.targetId || ''))
      ).length;
      setUserDetailStats({ ...stats, events: userEvents });
    } finally {
      setIsLoadingStats(false);
    }
  };

  const nextEvent = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return events
      .filter(e => e.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))[0] ?? null;
  }, [events]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-sand">
        <Loader2 className="animate-spin text-sage w-10 h-10" />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-sand font-sans text-earth overflow-hidden relative">
      {/* Sidebar Overlay for Mobile */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-border flex flex-col py-10 transition-transform duration-300 transform 
        lg:relative lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="px-8 mb-12 flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-sage rounded-full flex items-center justify-center text-white font-bold shadow-sm shrink-0">VM</div>
              <h1 className="text-xl font-serif italic font-bold">Volver a Mí</h1>
            </div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted font-bold ml-12">Panel de Coach</p>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 text-muted hover:text-earth">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1">
          <SidebarItem id="dashboard" icon={LayoutDashboard} label="Resumen" activeTab={activeTab} setActiveTab={setActiveTab} setIsSidebarOpen={setIsSidebarOpen} />
          <SidebarItem id="users" icon={Users} label="Usuarias" activeTab={activeTab} setActiveTab={setActiveTab} setIsSidebarOpen={setIsSidebarOpen} />
          <SidebarItem id="plans" icon={CheckSquare} label="Planes y Objetivos" activeTab={activeTab} setActiveTab={setActiveTab} setIsSidebarOpen={setIsSidebarOpen} />
          <SidebarItem id="calendar" icon={CalendarIcon} label="Calendario" activeTab={activeTab} setActiveTab={setActiveTab} setIsSidebarOpen={setIsSidebarOpen} />
        </nav>

        <div className="mt-auto px-6 space-y-4">
          <div className="flex items-center gap-4 p-4 bg-card-bg rounded-3xl border border-border">
            <NatureAvatar seed={currentUser?.name || "admin"} className="w-10 h-10" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{currentUser?.name}</p>
              <p className="text-[10px] text-sage uppercase font-bold tracking-widest">Administradora</p>
            </div>
          </div>
          <button 
            onClick={() => logout()}
            className="w-full flex items-center justify-center gap-2 p-3 text-[10px] font-bold uppercase tracking-widest text-muted hover:text-terracotta transition-colors"
          >
            <LogOut size={14} />
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-cream/50">
        <header className="p-6 md:p-12 pb-0 flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 md:mb-12">
          <div className="flex items-center self-start gap-4 lg:hidden">
            <button onClick={() => setIsSidebarOpen(true)} className="p-3 bg-white rounded-2xl zen-shadow border border-border text-sage">
              <Menu size={24} />
            </button>
            <div className="w-10 h-10 bg-sage rounded-full flex items-center justify-center text-white font-bold shadow-sm">VM</div>
          </div>

          <div className="space-y-1">
            <h2 className="text-2xl md:text-4xl font-serif italic text-earth">
              {activeTab === 'dashboard' && `¡Hola de nuevo, ${currentUser?.name?.split(' ')[0]}!`}
              {activeTab === 'users' && 'Gestión de Usuarias'}
              {activeTab === 'plans' && 'Planes de Acompañamiento'}
              {activeTab === 'calendar' && 'Próximos Encuentros'}
            </h2>
            <p className="text-[10px] tracking-[0.2em] uppercase text-muted font-bold">
              {new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-4 lg:self-end">
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={16} />
              <input 
                type="text" 
                placeholder="Buscar usuaria..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 pr-6 py-3 bg-white border border-border rounded-full text-sm focus:outline-none focus:border-sage zen-shadow w-full sm:w-64"
              />
            </div>
            <ZenButton onClick={() => { setEventErrors({}); setShowModal('event'); }} className="flex items-center gap-2 w-full sm:w-auto justify-center">
              <Plus size={16} strokeWidth={3} />
              NUEVO EVENTO
            </ZenButton>
          </div>
        </header>

        <div className="px-6 md:px-12 pb-12">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8"
            >
              {/* Stats */}
              <div className="md:col-span-12 grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
                {[
                  { label: 'Usuarias Activas', val: users.length.toString(), color: 'text-sage' },
                  { label: 'Mensajes publicados', val: dailyMessages.length.toString(), color: 'text-tan' },
                  { label: 'Obj. globales hoy', val: globalObjectives.filter(o => o.date === new Date().toISOString().split('T')[0]).length.toString(), color: 'text-terracotta' },
                  { label: 'Encuentros este mes', val: events.filter(e => e.date.startsWith(new Date().toISOString().slice(0,7))).length.toString(), color: 'text-earth' }
                ].map((stat, i) => (
                  <ZenCard key={i} className="text-center p-4 md:p-6">
                    <p className="text-[10px] uppercase font-bold tracking-[0.1em] text-muted mb-2">{stat.label}</p>
                    <p className={`text-2xl md:text-4xl font-serif ${stat.color}`}>{stat.val}</p>
                  </ZenCard>
                ))}
              </div>

              {/* Recent Activity */}
              <div className="md:col-span-8">
                <ZenCard className="h-full p-6 md:p-8">
                  <div className="flex justify-between items-center mb-8">
                    <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-sage">Usuarias Destacadas</h3>
                    <button onClick={() => setActiveTab('users')} className="text-[10px] text-muted underline uppercase font-bold">Ver todas</button>
                  </div>
                  <div className="space-y-4">
                    {users.slice(0, 3).map(user => (
                      <div 
                        key={user.id} 
                        onClick={() => openUserDetail(user)}
                        className="flex flex-col sm:flex-row sm:items-center p-4 bg-card-bg rounded-[24px] border border-border group hover:border-sage transition-all cursor-pointer gap-4"
                      >
                        <div className="flex items-center flex-1">
                          <NatureAvatar seed={user.avatar_seed || user.name} className="w-10 h-10 border border-white shrink-0" />
                          <div className="flex-1">
                            <p className="text-sm font-bold">{user.name}</p>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {user.areas_of_work.slice(0, 2).map(a => (
                                <span key={a} className="text-[9px] uppercase font-bold tracking-tighter text-muted">{a}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className="hidden sm:block w-32 h-1.5 bg-border rounded-full overflow-hidden mx-4">
                          <div className="bg-sage h-full" style={{ width: `${Math.min(100, (user.areas_of_work.length / 4) * 100)}%` }}></div>
                        </div>
                        <button className="self-end sm:self-center p-2 text-muted hover:text-sage transition-colors">
                          <ChevronRight size={20} />
                        </button>
                      </div>
                    ))}
                  </div>
                </ZenCard>
              </div>

              {/* Quick Actions */}
              <div className="md:col-span-4 space-y-6 md:space-y-8">
                <ZenCard variant="tinted" className="bg-tan/10 border-tan/20 p-6 md:p-8">
                  <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-tan mb-6">Acciones Rápidas</h3>
                  <div className="space-y-3">
                    <button 
                      onClick={() => setShowModal('global_objectives')}
                      className="w-full text-left p-4 bg-white rounded-[20px] text-sm font-bold text-earth hover:bg-tan/10 transition-colors flex justify-between items-center shadow-sm"
                    >
                      Asignar objetivos globales
                      <Plus size={16} />
                    </button>
                    <button 
                      onClick={() => setShowModal('daily_message')}
                      className="w-full text-left p-4 bg-white rounded-[20px] text-sm font-bold text-earth hover:bg-tan/10 transition-colors flex justify-between items-center shadow-sm"
                    >
                      Publicar mensaje del día
                      <Plus size={16} />
                    </button>
                  </div>
                </ZenCard>

                <div className="bg-tan rounded-[40px] p-8 text-white relative overflow-hidden shadow-lg">
                  <div className="absolute top-0 right-0 p-6 opacity-20">
                    <CalendarIcon size={120} />
                  </div>
                  <div className="relative z-10">
                    <p className="text-[10px] uppercase font-bold tracking-widest opacity-80 mb-2">Próximo Encuentro</p>
                    {nextEvent ? (
                      <>
                        <h4 className="text-2xl font-serif mb-4">{nextEvent.title}</h4>
                        <div className="flex items-center gap-2 text-sm opacity-90">
                          <CalendarIcon size={16} />
                          <span>{new Date(nextEvent.date + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' })} • {nextEvent.time} hs</span>
                        </div>
                      </>
                    ) : (
                      <p className="text-base font-serif opacity-80 italic">Sin encuentros próximos</p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'users' && (
            <motion.div
              key="users"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {/* Desktop Table view */}
              <div className="hidden lg:block">
                <ZenCard className="p-0 overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-card-bg border-b border-border">
                        <th className="px-8 py-6 text-[10px] uppercase tracking-[0.2em] font-bold text-muted">Usuaria</th>
                        <th className="px-8 py-6 text-[10px] uppercase tracking-[0.2em] font-bold text-muted">E-mail</th>
                        <th className="px-8 py-6 text-[10px] uppercase tracking-[0.2em] font-bold text-muted">Áreas de Trabajo</th>
                        <th className="px-8 py-6 text-[10px] uppercase tracking-[0.2em] font-bold text-muted text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-8 py-12 text-center text-muted italic">
                            No se encontraron usuarias{searchQuery ? ` con "${searchQuery}"` : ''}.
                          </td>
                        </tr>
                      )}
                      {filteredUsers.map(user => (
                        <tr 
                          key={user.id} 
                          className="border-b border-border last:border-0 hover:bg-sand/30 transition-colors cursor-pointer"
                          onClick={() => openUserDetail(user)}
                        >
                          <td className="px-8 py-6 flex items-center gap-4">
                            <NatureAvatar seed={user.avatar_seed || user.name} className="w-10 h-10 border border-border" />
                            <span className="text-sm font-bold">{user.name}</span>
                          </td>
                          <td className="px-8 py-6 text-sm text-muted italic">{user.email}</td>
                          <td className="px-8 py-6">
                            <div className="flex gap-2">
                               {user.areas_of_work.map(a => (
                                 <span key={a} className="px-3 py-1 bg-white border border-border rounded-full text-[9px] font-bold uppercase tracking-widest text-tan">
                                   {a}
                                 </span>
                               ))}
                            </div>
                          </td>
                          <td className="px-8 py-6 text-center">
                            <button className="p-2 text-muted hover:text-sage" onClick={(e) => { e.stopPropagation(); }}>
                              <MoreVertical size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ZenCard>
              </div>

              {/* Mobile/Tablet Card view */}
              <div className="lg:hidden space-y-4">
                {filteredUsers.map(user => (
                  <ZenCard 
                    key={user.id} 
                    onClick={() => openUserDetail(user)}
                    className="p-6 cursor-pointer hover:border-sage transition-colors"
                  >
                    <div className="flex items-center gap-4 mb-4">
                      <NatureAvatar seed={user.avatar_seed || user.name} className="w-12 h-12 border border-border" />
                      <div>
                        <p className="text-base font-bold">{user.name}</p>
                        <p className="text-xs text-muted italic">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {user.areas_of_work.map(a => (
                        <span key={a} className="px-3 py-1 bg-card-bg border border-border rounded-full text-[9px] font-bold uppercase tracking-widest text-tan">
                          {a}
                        </span>
                      ))}
                    </div>
                  </ZenCard>
                ))}
                {filteredUsers.length === 0 && (
                  <div className="p-12 text-center text-muted italic bg-white rounded-[32px] border border-border">
                    No se encontraron usuarias con "{searchQuery}"
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'plans' && (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <ZenCard className="p-8 space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-sage">Historial de Mensajes Diarios</h3>
                    <button onClick={() => setShowModal('daily_message')} className="p-2 bg-sage/10 text-sage rounded-full hover:bg-sage hover:text-white transition-all">
                      <Plus size={20} />
                    </button>
                  </div>
                  <div className="space-y-4">
                    {dailyMessages.map((item) => (
                      <div key={item.id} className="p-4 bg-card-bg rounded-2xl border border-border">
                        <p className="text-[10px] text-muted font-bold mb-1 uppercase tracking-widest">{item.date}</p>
                        <p className="text-sm italic text-earth line-clamp-2">"{item.message_content}"</p>
                      </div>
                    ))}
                    {dailyMessages.length === 0 && (
                      <p className="text-sm text-muted italic text-center p-4">No hay mensajes publicados aún.</p>
                    )}
                  </div>
                </ZenCard>

                <ZenCard className="p-8 space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-tan">Objetivos Globales Recientes</h3>
                    <button onClick={() => setShowModal('global_objectives')} className="p-2 bg-tan/10 text-tan rounded-full hover:bg-tan hover:text-white transition-all">
                      <Plus size={20} />
                    </button>
                  </div>
                  <div className="space-y-4">
                    {globalObjectives.length === 0 && (
                      <p className="text-sm text-muted italic text-center p-4">No hay objetivos globales asignados aún.</p>
                    )}
                    {globalObjectives.map((item) => (
                      <div key={item.id} className="p-4 bg-card-bg rounded-2xl border border-border flex items-center gap-3">
                        <div className="w-2 h-2 bg-tan rounded-full" />
                        <div>
                          <p className="text-[10px] text-muted font-bold uppercase tracking-widest">{item.date}</p>
                          <p className="text-sm font-bold text-earth">{item.title}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ZenCard>
              </div>
            </motion.div>
          )}

          {activeTab === 'calendar' && (
            <motion.div
              key="calendar"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <ZenCard className="p-8">
                <div className="flex justify-between items-center mb-8">
                  <div>
                    <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-sage mb-1">Calendario de Comunidad</h3>
                    <p className="text-sm text-muted italic">Visualizá y gestioná todos los encuentros</p>
                  </div>
                  <ZenButton onClick={() => { setEventErrors({}); setShowModal('event'); }} className="flex items-center gap-2">
                    <Plus size={16} /> PROGRAMAR
                  </ZenButton>
                </div>
                <ZenCalendar 
                  events={events} 
                />
              </ZenCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>

      {/* Modals */}
      <AnimatePresence>
        {showModal === 'event' && (
          <Modal title="Crear Nuevo Evento" onClose={() => setShowModal(null)}>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-muted tracking-widest ml-2">Título</label>
                <input
                  type="text"
                  placeholder="Título del encuentro"
                  value={newEvent.title}
                  onChange={(e) => { setNewEvent({...newEvent, title: e.target.value}); setEventErrors(p => ({...p, title: undefined})); }}
                  className={`form-input w-full p-4 bg-card-bg rounded-2xl border focus:outline-none focus:border-tan ${eventErrors.title ? 'border-terracotta' : 'border-border'}`}
                />
                {eventErrors.title && <p className="text-xs text-terracotta ml-2 mt-1">{eventErrors.title}</p>}
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-muted tracking-widest ml-2">Fecha</label>
                  <input 
                    type="date" 
                    value={newEvent.date}
                    onChange={(e) => setNewEvent({...newEvent, date: e.target.value})}
                    className="form-input w-full p-4 bg-card-bg rounded-2xl border border-border focus:outline-none" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-muted tracking-widest ml-2">Hora</label>
                  <input 
                    type="time" 
                    value={newEvent.time}
                    onChange={(e) => setNewEvent({...newEvent, time: e.target.value})}
                    className="form-input w-full p-4 bg-card-bg rounded-2xl border border-border focus:outline-none" 
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-muted tracking-widest ml-2">Dirigido a</label>
                <select 
                  value={newEvent.targetType}
                  onChange={(e) => { setNewEvent({...newEvent, targetType: e.target.value as EventTargetType, targetId: ''}); setEventErrors(p => ({...p, targetId: undefined})); }}
                  className="form-input w-full p-4 bg-card-bg rounded-2xl border border-border focus:outline-none"
                >
                  <option value="all">Todas las usuarias</option>
                  <option value="group">Por grupo (Área de trabajo)</option>
                  <option value="user">Usuaria específica</option>
                </select>
              </div>

              {newEvent.targetType === 'group' && (
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-muted tracking-widest ml-2">Seleccionar Grupo</label>
                  <select
                    value={newEvent.targetId}
                    onChange={(e) => { setNewEvent({...newEvent, targetId: e.target.value}); setEventErrors(p => ({...p, targetId: undefined})); }}
                    className={`form-input w-full p-4 bg-card-bg rounded-2xl border focus:outline-none ${eventErrors.targetId ? 'border-terracotta' : 'border-border'}`}
                  >
                    <option value="">Elegí un área...</option>
                    <option value="Paz mental">Paz mental</option>
                    <option value="Amor propio">Amor propio</option>
                    <option value="Límites">Límites</option>
                    <option value="Propósito">Propósito</option>
                  </select>
                  {eventErrors.targetId && <p className="text-xs text-terracotta ml-2 mt-1">{eventErrors.targetId}</p>}
                </div>
              )}

              {newEvent.targetType === 'user' && (
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-muted tracking-widest ml-2">Seleccionar Usuaria</label>
                  <select
                    value={newEvent.targetId}
                    onChange={(e) => { setNewEvent({...newEvent, targetId: e.target.value}); setEventErrors(p => ({...p, targetId: undefined})); }}
                    className={`form-input w-full p-4 bg-card-bg rounded-2xl border focus:outline-none ${eventErrors.targetId ? 'border-terracotta' : 'border-border'}`}
                  >
                    <option value="">Elegí una usuaria...</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                  {eventErrors.targetId && <p className="text-xs text-terracotta ml-2 mt-1">{eventErrors.targetId}</p>}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-muted tracking-widest ml-2">Descripción</label>
                <textarea 
                  placeholder="Descripción del evento..." 
                  rows={3} 
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({...newEvent, description: e.target.value})}
                  className="form-input w-full p-4 bg-card-bg rounded-2xl border border-border focus:outline-none" 
                />
              </div>

              <ZenButton
                disabled={isProcessing}
                onClick={async () => {
                if (isProcessing) return;
                const errors: { title?: string; targetId?: string } = {};
                if (!newEvent.title.trim()) errors.title = 'El título es obligatorio.';
                if (newEvent.targetType === 'group' && !newEvent.targetId) errors.targetId = 'Seleccioná un grupo.';
                if (newEvent.targetType === 'user' && !newEvent.targetId) errors.targetId = 'Seleccioná una usuaria.';
                if (Object.keys(errors).length > 0) { setEventErrors(errors); return; }
                setEventErrors({});
                setIsProcessing(true);
                try {
                  let targetBody = "Nuevo encuentro publicado para todas.";
                  if (newEvent.targetType === 'group') targetBody = `Nuevo encuentro para el grupo de ${newEvent.targetId}.`;
                  if (newEvent.targetType === 'user') {
                    const user = users.find(u => u.id === newEvent.targetId);
                    targetBody = `Nuevo encuentro personalizado para ${user?.name}.`;
                  }

                  const newEventId = await firebaseService.createEvent(newEvent);
                  setEvents(prev => [...prev, { ...newEvent, id: newEventId ?? 'temp' }]);

                  notificationService.sendNotification(newEvent.title || '¡Nuevo Encuentro!', { 
                    body: targetBody 
                  });
                  
                  // Reset state
                  setNewEvent({
                    title: '',
                    date: new Date().toISOString().split('T')[0],
                    time: '19:00',
                    description: '',
                    targetType: 'all',
                    targetId: ''
                  });
                  setShowModal(null); 
                } finally {
                  setIsProcessing(false);
                }
              }} className="w-full">
                {isProcessing ? 'PUBLICANDO...' : 'Publicar Evento'}
              </ZenButton>
            </div>
          </Modal>
        )}

        {showModal === 'global_objectives' && (
          <Modal title="Asignar Objetivos Globales" onClose={() => setShowModal(null)}>
             <div className="space-y-4 text-center">
              <div className="p-6 bg-sage/10 rounded-3xl border border-sage/20 mb-4">
                <p className="text-sm italic">Esto asignará el mismo objetivo a todas las usuarias registradas hoy.</p>
              </div>
              <input 
                type="text" 
                placeholder="¿Qué vamos a trabajar hoy?" 
                className="form-input w-full p-4 bg-card-bg rounded-2xl border border-border focus:outline-none" 
                value={newGlobalObjective}
                onChange={(e) => setNewGlobalObjective(e.target.value)}
              />
              <ZenButton 
                disabled={isProcessing}
                onClick={async () => { 
                if (!newGlobalObjective || isProcessing) return;
                setIsProcessing(true);
                try {
                  // Asignar a todos los usuarios
                  const promises = users.map(u => firebaseService.addObjective({
                    user_id: u.id,
                    title: newGlobalObjective,
                    date: new Date().toISOString().split('T')[0],
                    is_completed: false
                  }));
                  
                  const today = new Date().toISOString().split('T')[0];
                  const [newGlobalObjId] = await Promise.all([
                    firebaseService.createGlobalObjective({
                      date: today,
                      title: newGlobalObjective,
                      author_id: currentUser?.id || 'admin',
                    }),
                    ...promises,
                  ]);

                  if (newGlobalObjId) {
                    setGlobalObjectives(prev => [{
                      id: newGlobalObjId,
                      date: today,
                      title: newGlobalObjective,
                      author_id: currentUser?.id || 'admin',
                    }, ...prev]);
                  }
                  notificationService.sendNotification('Nuevas tareas asignadas', { body: 'Tu coach ha actualizado tus objetivos de hoy.' });
                  setNewGlobalObjective("");
                  setShowModal(null);
                } finally {
                  setIsProcessing(false);
                }
              }} className="w-full" variant="secondary">
                {isProcessing ? 'ASIGNANDO...' : 'Asignar a todas'}
              </ZenButton>
            </div>
          </Modal>
        )}

        {showModal === 'daily_message' && (
          <Modal title="Publicar Mensaje del Día" onClose={() => setShowModal(null)}>
            <div className="space-y-4">
               <div className="p-4 bg-tan/10 rounded-2xl border border-tan/20 flex gap-4 items-center mb-4">
                <Sparkles size={20} className="text-tan" />
                <p className="text-[10px] uppercase font-bold tracking-widest text-tan">Sugerido por IA</p>
              </div>
              <textarea 
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Escribí el mensaje inspirador..."
                rows={6} 
                className="form-input w-full p-4 bg-card-bg rounded-2xl border border-border focus:outline-none italic" 
              />
              <ZenButton 
                disabled={isProcessing}
                onClick={async () => { 
                if (!newMessage || isProcessing) return;
                setIsProcessing(true);
                try {
                  await firebaseService.createDailyMessage({
                    date: new Date().toISOString().split('T')[0],
                    message_content: newMessage,
                    author_id: currentUser?.id || 'admin'
                  });
                  
                  notificationService.sendNotification('Mensaje del día', { body: 'Tu coach ha publicado un nuevo mensaje inspirador para vos.' });
                  setNewMessage("");
                  setShowModal(null); 
                } finally {
                  setIsProcessing(false);
                }
              }} className="w-full" variant="secondary">
                {isProcessing ? 'PUBLICANDO...' : 'Inspirar ahora'}
              </ZenButton>
            </div>
          </Modal>
        )}

        {showModal === 'user_detail' && selectedUser && (
          <Modal title={`Perfil de ${selectedUser.name}`} onClose={() => setShowModal(null)}>
            <div className="space-y-8">
              <div className="flex items-center gap-6">
                <NatureAvatar seed={selectedUser.avatar_seed || selectedUser.name} className="w-24 h-24 border-4 border-white zen-shadow" />
                <div>
                  <h4 className="text-2xl font-serif italic">{selectedUser.name}</h4>
                  <p className="text-sm text-muted italic">{selectedUser.email}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                 <div className="p-4 bg-card-bg rounded-2xl border border-border">
                    <p className="text-[10px] uppercase font-bold text-muted mb-1">Obj. completados</p>
                    <p className="text-xl font-serif text-tan">
                      {isLoadingStats ? <Loader2 size={16} className="animate-spin inline" /> : `${userDetailStats?.completed ?? '—'}/${userDetailStats?.total ?? '—'}`}
                    </p>
                 </div>
                 <div className="p-4 bg-card-bg rounded-2xl border border-border">
                    <p className="text-[10px] uppercase font-bold text-muted mb-1">Encuentros</p>
                    <p className="text-xl font-serif text-sage">
                      {isLoadingStats ? <Loader2 size={16} className="animate-spin inline" /> : (userDetailStats?.events ?? '—')}
                    </p>
                 </div>
              </div>

              <div>
                 <h5 className="text-[10px] uppercase font-bold text-sage mb-3 tracking-widest">Áreas de Trabajo</h5>
                 <div className="flex flex-wrap gap-2">
                    {selectedUser.areas_of_work.map(a => (
                      <span key={a} className="px-4 py-2 bg-white border border-border rounded-full text-xs italic">{a}</span>
                    ))}
                 </div>
              </div>

              <div className="flex gap-4">
                <ZenButton onClick={() => setShowModal(null)} className="flex-1">Cerrar</ZenButton>
                <ZenButton variant="outline" className="flex-1" onClick={() => setShowModal(null)}>Editar Plan</ZenButton>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}
