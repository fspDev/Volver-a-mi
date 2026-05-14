import { useState, useRef, useEffect, ReactNode } from 'react';
import { Home, Calendar as CalendarIcon, User as UserIcon, Check, Plus, Camera, X, Heart, Bell, BellOff, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ZenCard, ZenButton, NavItem } from '../components/ZenUI';
import { Objective, Event, DailyMessage, User } from '../types';
import { NatureAvatar } from '../components/NatureAvatar';
import { notificationService } from '../services/notificationService';
import { ZenCalendar } from '../components/ZenCalendar';
import { useAuth } from '../components/AuthProvider';
import { firebaseService } from '../services/firebaseService';

// UI Components moved outside to maintain focus during re-renders
const AVATAR_PRESETS = ["flower", "sprout", "leaf", "bird", "cat", "dog", "rabbit", "fish"];

const Modal = ({ title, children, onClose }: { title: string, children: ReactNode, onClose: () => void }) => (
  <motion.div 
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-[1000] flex items-end justify-center sm:items-center bg-earth/20 backdrop-blur-sm p-0 sm:p-4"
    onClick={onClose}
  >
    <motion.div 
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      className="bg-white rounded-t-[40px] sm:rounded-[40px] border border-border zen-shadow w-full max-w-md overflow-hidden relative flex flex-col max-h-[92vh]"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-6 sm:p-8 border-b border-border flex justify-between items-center bg-card-bg shrink-0">
        <h3 className="text-xl font-serif italic text-earth">{title}</h3>
        <button onClick={onClose} className="p-2 hover:bg-sand rounded-full transition-colors">
          <X size={20} />
        </button>
      </div>
      <div className="p-6 sm:p-8 overflow-y-auto">
        {children}
      </div>
    </motion.div>
  </motion.div>
);

export default function UserApp() {
  const { currentUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'home' | 'calendar' | 'profile'>('home');
  const [user, setUser] = useState<User | null>(currentUser);
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [dailyMessage, setDailyMessage] = useState<DailyMessage | null>(null);
  const [loading, setLoading] = useState(true);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editedUser, setEditedUser] = useState<User | null>(null);
  const [notifSettings, setNotifSettings] = useState({
    dailyMessage: true,
    eventReminders: true,
    objectivesReminder: true
  });

  // Sync with auth user
  useEffect(() => {
    if (currentUser) {
      setUser(currentUser);
    }
  }, [currentUser]);

  // Fetch Data from Firestore
  useEffect(() => {
    if (!currentUser) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [userObjs, allEvents, latestMsg] = await Promise.all([
          firebaseService.getUserObjectives(currentUser.id),
          firebaseService.getEvents(),
          firebaseService.getLatestMessage()
        ]);
        
        setObjectives(userObjs);
        setEvents(allEvents);
        setDailyMessage(latestMsg);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [currentUser]);

  // Simulator for Daily Reminders
  useEffect(() => {
    if (notificationService.getPermissionStatus() !== 'granted') return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    if (notifSettings.dailyMessage) {
      timers.push(setTimeout(() => {
        notificationService.sendNotification("Mensaje de tu Alma", {
          body: `Buen día, ${user?.name?.split(' ')[0] ?? 'amor'}. Recordá que tu valor no depende de tu productividad. Caminá con calma hoy.`,
        });
      }, 5000));
    }

    if (notifSettings.objectivesReminder) {
      const pending = objectives.filter(o => !o.is_completed).length;
      timers.push(setTimeout(() => {
        notificationService.sendNotification("Tus objetivos de hoy", {
          body: pending > 0
            ? `Tenés ${pending} objetivo${pending > 1 ? 's' : ''} pendiente${pending > 1 ? 's' : ''} para nutrir tu bienestar. ¿Empezamos?`
            : '¡Completaste todos tus objetivos de hoy! Orgullo propio.',
        });
      }, 12000));
    }

    return () => timers.forEach(clearTimeout);
  }, [notifSettings.dailyMessage, notifSettings.objectivesReminder, user?.name, objectives]);
  
  const toggleObjective = async (id: string) => {
    const objective = objectives.find(o => o.id === id);
    if (!objective) return;

    const newStatus = !objective.is_completed;
    setObjectives(prev => prev.map(obj => 
      obj.id === id ? { ...obj, is_completed: newStatus } : obj
    ));

    await firebaseService.updateObjective(id, { is_completed: newStatus });
  };

  const handleSaveProfile = async () => {
    if (user && editedUser) {
      setUser(editedUser);
      setIsEditingProfile(false);
      await firebaseService.updateUser(user.id, editedUser);
    }
  };

  const openEditProfile = () => {
    setEditedUser(user);
    setIsEditingProfile(true);
  };

  const handleLogout = () => {
    if (confirm("¿Estás segura de que querés cerrar sesión?")) {
      logout();
    }
  };

  if (loading || !user) {
    return (
      <div className="mobile-viewport flex items-center justify-center bg-sand">
        <Loader2 className="animate-spin text-sage w-10 h-10" />
      </div>
    );
  }

  return (
    <div className="mobile-viewport flex flex-col font-sans h-screen relative">
      {/* Header */}
      <header className="p-6 sm:p-10 pb-4 pt-14 flex justify-between items-end">
        <div className="space-y-1">
          <h1 className="text-3xl sm:text-4xl font-serif italic text-earth">Volver a Mí</h1>
          <p className="text-[10px] sm:text-xs tracking-[0.2em] uppercase text-muted">Refugio de Crecimiento</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-muted uppercase tracking-widest mb-1">Hoy es</p>
          <p className="text-xs sm:text-sm font-medium capitalize">{new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-6 sm:px-10 pb-32">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-10"
            >
              {/* Daily Message */}
              <section className="mt-6">
                <ZenCard variant="tinted" className="relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform">
                    <svg width="80" height="80" viewBox="0 0 100 100">
                      <path d="M50 0 C70 0 100 30 100 50 C100 70 70 100 50 100 C30 100 0 70 0 50 C0 30 30 0 50 0" fill="#D4A373"/>
                    </svg>
                  </div>
                  <div className="relative z-10">
                    <p className="text-tan font-serif italic text-lg mb-4">Mensaje de tu alma</p>
                    {dailyMessage ? (
                      <>
                        <h2 className="text-xl font-serif text-earth leading-relaxed mb-6 italic">
                          "{dailyMessage.message_content.split('.')[0]}."
                        </h2>
                        <p className="text-earth/70 leading-relaxed text-sm">
                          {dailyMessage.message_content.split('.').slice(1).join('.')}
                        </p>
                      </>
                    ) : (
                      <p className="text-earth/60 italic text-sm">Aún no hay un mensaje para hoy. Respirá profundo.</p>
                    )}
                  </div>
                </ZenCard>
              </section>

              {/* Objectives */}
              <section className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-sage">Tus Objetivos de Hoy</h3>
                  <p className="text-[10px] font-bold text-muted">{objectives.filter(o => o.is_completed).length}/{objectives.length}</p>
                </div>

                <div className="space-y-3">
                  {objectives.map((obj) => (
                    <motion.div
                      key={obj.id}
                      onClick={() => toggleObjective(obj.id)}
                      whileTap={{ scale: 0.98 }}
                      className={`flex items-center p-5 rounded-[24px] border border-border group transition-all cursor-pointer ${obj.is_completed ? 'bg-card-bg opacity-60' : 'bg-white zen-shadow hover:border-sage'}`}
                    >
                      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-4 transition-all ${obj.is_completed ? 'bg-sage border-sage text-white' : 'border-border group-hover:border-sage'}`}>
                        {obj.is_completed && <Check size={14} strokeWidth={3} />}
                      </div>
                      <span className={`flex-1 text-sm font-medium ${obj.is_completed ? 'line-through text-muted' : 'text-earth'}`}>
                        {obj.title}
                      </span>
                      {!obj.is_completed && <span className="text-[10px] bg-sand px-3 py-1 rounded-full uppercase font-bold text-earth/60">Hacer</span>}
                      {obj.is_completed && <span className="text-[10px] uppercase font-bold text-sage">¡Listo!</span>}
                    </motion.div>
                  ))}
                </div>
              </section>

              {/* Progress Summary */}
              <section>
                <div className="bg-tan rounded-[40px] p-8 text-white relative overflow-hidden group">
                   <div className="absolute -right-4 -top-4 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:bg-white/20 transition-colors" />
                   <div className="flex items-center justify-between relative z-10">
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase font-bold tracking-widest opacity-80">Tu Camino Hoy</p>
                      <p className="text-3xl font-serif">
                        {objectives.length > 0 
                          ? `${Math.round((objectives.filter(o => o.is_completed).length / objectives.length) * 100)}% Completado`
                          : 'Sin objetivos hoy'}
                      </p>
                    </div>
                    <div className="relative">
                      <svg className="w-20 h-20 transform -rotate-90">
                        <circle cx="40" cy="40" r="36" stroke="currentColor" strokeWidth="4" fill="transparent" className="opacity-20" />
                        <motion.circle 
                          cx="40" cy="40" r="36" stroke="currentColor" strokeWidth="4" fill="transparent"
                          strokeDasharray="226.2"
                          initial={{ strokeDashoffset: 226.2 }}
                          animate={{ strokeDashoffset: objectives.length > 0 
                            ? 226.2 - (226.2 * (objectives.filter(o => o.is_completed).length / objectives.length))
                            : 226.2 }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Heart size={16} fill="white" />
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Home Events Summary */}
              <section className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-earth">Próximos Encuentros</h3>
                  <button 
                    onClick={() => setActiveTab('calendar')}
                    className="text-[10px] text-muted underline uppercase font-bold tracking-tight"
                  >
                    Ver calendario
                  </button>
                </div>
                
                {events.slice(0, 1).map(event => (
                  <ZenCard key={event.id} onClick={() => setActiveTab('calendar')} className="flex gap-4 p-5 bg-card-bg/50 border-dashed cursor-pointer hover:border-tan transition-all">
                    <div className="w-12 h-12 bg-white rounded-xl flex flex-col items-center justify-center border border-border">
                        <span className="text-[8px] font-bold text-tan uppercase">{new Date(event.date + 'T00:00:00').toLocaleDateString('es-ES', { month: 'short' })}</span>
                        <span className="text-base font-bold text-earth">{new Date(event.date + 'T00:00:00').getDate()}</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-bold text-earth">{event.title}</p>
                      <p className="text-[10px] text-muted italic line-clamp-1">{event.description}</p>
                    </div>
                  </ZenCard>
                ))}
              </section>
            </motion.div>
          )}

          {activeTab === 'calendar' && (
            <motion.div
              key="calendar"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-10"
            >
              <div className="space-y-4">
                <div className="flex justify-between items-center px-2">
                  <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-tan">Mi Calendario Zen</h3>
                  <p className="text-[10px] text-muted italic">Tus encuentros programados</p>
                </div>
                
                <ZenCalendar 
                  events={events.filter(event => {
                    if (event.targetType === 'all') return true;
                    if (event.targetType === 'user' && event.targetId === user.id) return true;
                    if (event.targetType === 'group' && user.areas_of_work.includes(event.targetId || '')) return true;
                    return false;
                  })} 
                />
              </div>

              <div className="space-y-6">
                <div className="flex justify-between items-center px-2">
                  <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-tan">Lista de Encuentros</h3>
                  <span className="text-[10px] bg-sand px-3 py-1 rounded-full uppercase font-bold text-earth/60">Este Mes</span>
                </div>
                <div className="space-y-4">
                  {events
                    .filter(event => {
                      if (event.targetType === 'all') return true;
                      if (event.targetType === 'user' && event.targetId === user.id) return true;
                      if (event.targetType === 'group' && user.areas_of_work.includes(event.targetId || '')) return true;
                      return false;
                    })
                    .map(event => (
                    <ZenCard key={event.id} className="flex gap-4 p-6 group hover:border-tan transition-all cursor-pointer">
                      <div className="w-14 h-14 bg-sand rounded-2xl flex flex-col items-center justify-center border border-border group-hover:bg-tan group-hover:text-white group-hover:border-tan transition-all">
                        <span className="text-[10px] font-bold text-tan uppercase group-hover:text-white/80">{new Date(event.date + 'T00:00:00').toLocaleDateString('es-ES', { month: 'short' })}</span>
                        <span className="text-lg font-bold text-earth group-hover:text-white">{new Date(event.date + 'T00:00:00').getDate()}</span>
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-1">
                          <h3 className="text-sm font-semibold text-earth group-hover:text-tan transition-colors">{event.title}</h3>
                          <span className="text-[8px] uppercase tracking-tighter px-1.5 py-0.5 bg-sand rounded text-earth/60 font-bold">
                            {event.targetType === 'all' ? 'Comunidad' : event.targetType === 'group' ? 'Grupo' : 'Privado'}
                          </span>
                        </div>
                        <p className="text-xs text-muted leading-relaxed line-clamp-2">{event.description}</p>
                        <div className="flex items-center gap-2 mt-3">
                          <CalendarIcon size={12} className="text-tan" />
                          <p className="text-[10px] uppercase font-bold tracking-widest text-tan">{event.time} hs</p>
                        </div>
                      </div>
                    </ZenCard>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'profile' && (
             <motion.div
              key="profile"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-10 pb-10"
            >
              <div className="flex flex-col items-center gap-6 text-center">
                <div className="relative group">
                  <div className="w-32 h-32 rounded-full border-2 border-sage p-1 bg-white zen-shadow">
                    <NatureAvatar seed={user.avatar_seed} className="w-full h-full" />
                  </div>
                  <button 
                    onClick={openEditProfile}
                    className="absolute bottom-0 right-0 p-3 bg-white border border-border rounded-full shadow-lg text-sage hover:bg-sage hover:text-white transition-all scale-90 group-hover:scale-100"
                  >
                    <Camera size={18} />
                  </button>
                </div>
                <div>
                  <h2 className="text-4xl font-serif italic text-earth">{user.name}</h2>
                  <p className="text-xs uppercase tracking-[0.2em] text-muted mt-2 font-bold italic">“Cuidando mi jardín interior”</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <ZenCard className="text-center p-6 bg-white border-tan/30">
                  <span className="block text-4xl font-serif text-tan mb-1">{objectives.filter(o => o.is_completed).length}</span>
                  <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-muted">Obj. Completados</span>
                </ZenCard>
                <ZenCard className="text-center p-6 bg-white border-sage/30">
                  <span className="block text-4xl font-serif text-sage mb-1">{events.filter(e => e.targetType === 'all' || (e.targetType === 'user' && e.targetId === user.id) || (e.targetType === 'group' && user.areas_of_work.includes(e.targetId || ''))).length}</span>
                  <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-muted">Encuentros</span>
                </ZenCard>
              </div>

              <ZenCard className="bg-white">
                <div className="flex justify-between items-center mb-6">
                   <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-earth">Mis Datos</h3>
                   <button 
                    onClick={openEditProfile}
                    className="text-[10px] font-bold text-sage uppercase underline"
                   >
                    Editar
                   </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-[10px] uppercase text-muted font-bold tracking-tighter">Nombre Completo</p>
                    <p className="text-sm font-medium">{user.name}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-muted font-bold tracking-tighter">Email</p>
                    <p className="text-sm font-medium italic">{user.email}</p>
                  </div>
                </div>
              </ZenCard>

              <div className="space-y-6">
                <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-sage">Áreas de Enfoque Actual</h3>
                <div className="flex flex-wrap gap-3">
                  {user.areas_of_work.map(area => (
                    <span key={area} className="px-5 py-3 bg-white border border-border text-earth rounded-[20px] text-xs font-medium italic shadow-sm hover:border-tan transition-colors cursor-default">
                      {area}
                    </span>
                  ))}
                  <button className="px-5 py-3 border border-dashed border-border text-muted rounded-[20px] text-xs font-medium flex items-center gap-2 hover:border-sage hover:text-sage transition-all">
                    <Plus size={14} />
                    Agregar área
                  </button>
                </div>
              </div>

              <ZenCard className="bg-white">
                <div className="flex justify-between items-center mb-4">
                   <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-earth">Notificaciones</h3>
                   <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${notificationService.getPermissionStatus() === 'granted' ? 'bg-sage/20 text-sage' : 'bg-tan/20 text-tan'}`}>
                     {notificationService.getPermissionStatus() === 'granted' ? 'Activas' : 'Inactivas'}
                   </span>
                </div>
                
                <div className="space-y-4 mb-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold">Mensaje diario</p>
                      <p className="text-[10px] text-muted italic">Una frase inspiradora cada mañana.</p>
                    </div>
                    <button 
                      onClick={() => setNotifSettings({...notifSettings, dailyMessage: !notifSettings.dailyMessage})}
                      className={`w-10 h-5 rounded-full transition-colors relative ${notifSettings.dailyMessage ? 'bg-sage' : 'bg-border'}`}
                    >
                      <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${notifSettings.dailyMessage ? 'right-1' : 'left-1'}`} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold">Recordatorio de Objetivos</p>
                      <p className="text-[10px] text-muted italic">Avisos para tus tareas del día.</p>
                    </div>
                    <button 
                      onClick={() => setNotifSettings({...notifSettings, objectivesReminder: !notifSettings.objectivesReminder})}
                      className={`w-10 h-5 rounded-full transition-colors relative ${notifSettings.objectivesReminder ? 'bg-sage' : 'bg-border'}`}
                    >
                      <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${notifSettings.objectivesReminder ? 'right-1' : 'left-1'}`} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold">Encuentros y Círculos</p>
                      <p className="text-[10px] text-muted italic">Notificación al inicio de cada evento.</p>
                    </div>
                    <button 
                      onClick={() => setNotifSettings({...notifSettings, eventReminders: !notifSettings.eventReminders})}
                      className={`w-10 h-5 rounded-full transition-colors relative ${notifSettings.eventReminders ? 'bg-sage' : 'bg-border'}`}
                    >
                      <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${notifSettings.eventReminders ? 'right-1' : 'left-1'}`} />
                    </button>
                  </div>
                </div>

                <ZenButton
                  variant={notificationService.getPermissionStatus() === 'granted' ? 'outline' : 'secondary'}
                  className="w-full text-[10px]"
                  onClick={async () => {
                    const granted = await notificationService.requestPermission();
                    if (granted) {
                      await notificationService.registerFCMToken(user.id);
                    }
                    setUser({...user}); // Force re-render
                  }}
                >
                  <div className="flex items-center justify-center gap-2">
                    {notificationService.getPermissionStatus() === 'granted' ? <BellOff size={14} /> : <Bell size={14} />}
                    {notificationService.getPermissionStatus() === 'granted' ? 'DESACTIVAR PERMISOS' : 'CONFIGURAR EN ESTE DISPOSITIVO'}
                  </div>
                </ZenButton>
              </ZenCard>

              <ZenButton 
                variant="outline" 
                onClick={handleLogout}
                className="w-full text-terracotta border-terracotta/20 hover:bg-terracotta hover:text-white"
              >
                CERRAR SESIÓN
              </ZenButton>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Profile Edit Modal */}
      <AnimatePresence>
        {isEditingProfile && editedUser && (
          <Modal title="Editar mi Refugio" onClose={() => setIsEditingProfile(false)}>
            <div className="space-y-6">
              <div className="space-y-6">
                <p className="text-[10px] text-muted font-bold uppercase text-center tracking-widest">Elegí tu esencia visual</p>
                <div className="grid grid-cols-4 gap-4">
                  {AVATAR_PRESETS.map((seed) => (
                    <button
                      key={seed}
                      onClick={() => setEditedUser({...editedUser, avatar_seed: seed})}
                      className={`relative w-full aspect-square rounded-2xl overflow-hidden border-2 transition-all p-1 bg-white shadow-sm ${editedUser.avatar_seed === seed ? 'border-sage scale-105 zen-shadow' : 'border-transparent hover:border-sand hover:scale-105'}`}
                    >
                      <NatureAvatar seed={seed} className="w-full h-full" />
                      {editedUser.avatar_seed === seed && (
                        <div className="absolute top-1 right-1 bg-sage text-white rounded-full p-0.5">
                          <Check size={10} strokeWidth={4} />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-muted tracking-widest ml-2">Nombre</label>
                  <input 
                    type="text" 
                    value={editedUser.name || ''}
                    onChange={(e) => setEditedUser({...editedUser, name: e.target.value})}
                    className="w-full p-4 bg-card-bg rounded-2xl border border-border focus:outline-none focus:border-tan text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-muted tracking-widest ml-2">Email</label>
                  <input
                    type="email"
                    value={editedUser.email || ''}
                    readOnly
                    className="w-full p-4 bg-card-bg rounded-2xl border border-border text-sm text-muted cursor-not-allowed select-none"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-4">
                <ZenButton className="flex-1" onClick={handleSaveProfile}>Guardar Cambios</ZenButton>
                <button 
                  onClick={() => setIsEditingProfile(false)}
                  className="flex-1 p-4 rounded-full border border-border text-xs font-bold uppercase tracking-widest hover:bg-sand transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-[480px] mx-auto bg-white/90 backdrop-blur-xl border-t border-border p-4 sm:p-6 px-6 sm:px-10 flex justify-between items-center z-50">
        <NavItem icon={Home} label="Home" active={activeTab === 'home'} onClick={() => setActiveTab('home')} />
        <NavItem icon={CalendarIcon} label="Guía" active={activeTab === 'calendar'} onClick={() => setActiveTab('calendar')} />
        <NavItem icon={UserIcon} label="Yo" active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} />
      </nav>
    </div>
  );
}
