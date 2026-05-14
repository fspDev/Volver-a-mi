import { motion, AnimatePresence } from "motion/react";
import { Sparkles, LogIn, Lock, Eye, EyeOff } from "lucide-react";
import { ZenCard, ZenButton } from "../components/ZenUI";
import { useAuth } from "../components/AuthProvider";
import { useState } from "react";

export default function Login() {
  const { login } = useAuth();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isCoachMode, setIsCoachMode] = useState(false);
  const [coachPassword, setCoachPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const handleLogin = async (asCoach = false) => {
    if (asCoach) {
      if (coachPassword !== import.meta.env.VITE_COACH_PASSWORD) {
        setPasswordError("Contraseña incorrecta. Intentá de nuevo.");
        return;
      }
      sessionStorage.setItem('coach_attempt', 'true');
    }
    try {
      setIsLoggingIn(true);
      await login();
    } catch (error) {
      sessionStorage.removeItem('coach_attempt');
      console.error("Error logging in:", error);
      setIsLoggingIn(false);
    }
  };

  const handleCoachPortalClick = () => {
    setIsCoachMode(true);
    setPasswordError("");
    setCoachPassword("");
  };

  return (
    <div className="min-h-screen bg-sand flex items-center justify-center p-6 relative overflow-hidden text-earth">
      {/* Background Decor */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-sage/10 rounded-full blur-[100px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-tan/10 rounded-full blur-[100px]" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-full zen-shadow border border-border mb-6">
            <div className="w-16 h-16 bg-sage rounded-full flex items-center justify-center text-white font-bold text-2xl shadow-sm">VM</div>
          </div>
          <h1 className="text-5xl font-serif italic mb-2">Volver a Mí</h1>
          <p className="text-xs tracking-[0.3em] uppercase text-muted font-bold">Un refugio para tu alma</p>
        </div>

        <ZenCard className="space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-xl font-serif italic">
              {isCoachMode ? 'Portal Coach' : 'Bienvenida al encuentro'}
            </h2>
            <p className="text-sm text-muted">
              {isCoachMode ? 'Ingresá la contraseña para acceder' : 'Iniciá sesión para entrar a tu espacio'}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {isCoachMode ? (
              <motion.div
                key="coach"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Contraseña de coach..."
                    value={coachPassword}
                    onChange={(e) => { setCoachPassword(e.target.value); setPasswordError(""); }}
                    onKeyDown={(e) => e.key === 'Enter' && handleLogin(true)}
                    autoFocus
                    className={`w-full pl-10 pr-12 py-4 bg-card-bg rounded-2xl border focus:outline-none focus:border-tan text-sm font-medium transition-colors ${passwordError ? 'border-terracotta' : 'border-border'}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-earth transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {passwordError && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-xs text-terracotta text-center font-medium"
                  >
                    {passwordError}
                  </motion.p>
                )}
                <ZenButton
                  onClick={() => handleLogin(true)}
                  disabled={isLoggingIn || !coachPassword}
                  className="w-full py-6 rounded-[32px] flex items-center justify-center gap-3 text-sm font-bold uppercase tracking-widest"
                >
                  {isLoggingIn ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <LogIn size={20} />
                      INGRESAR COMO COACH
                    </>
                  )}
                </ZenButton>
                <button
                  onClick={() => { setIsCoachMode(false); setPasswordError(""); setCoachPassword(""); }}
                  className="w-full text-[10px] uppercase tracking-widest text-muted hover:text-earth transition-colors py-2"
                >
                  Volver al ingreso habitual
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="user"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <ZenButton
                  onClick={() => handleLogin(false)}
                  disabled={isLoggingIn}
                  className="w-full py-6 rounded-[32px] flex items-center justify-center gap-3 text-sm font-bold uppercase tracking-widest"
                >
                  {isLoggingIn ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <LogIn size={20} />
                      INGRESAR CON GOOGLE
                    </>
                  )}
                </ZenButton>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-2 justify-center text-muted italic text-[11px]">
            <Sparkles size={12} className="text-sage" />
            <span>Un espacio seguro y sagrado para vos</span>
            <Sparkles size={12} className="text-tan" />
          </div>

          <p className="text-[10px] text-center text-muted uppercase tracking-[0.2em] pt-4 font-bold opacity-60">
            Conectando desde el amor y la presencia
          </p>
        </ZenCard>

        {/* Subtle Coach Access — solo visible si no está en modo coach */}
        <AnimatePresence>
          {!isCoachMode && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              whileHover={{ opacity: 1 }}
              className="mt-12 text-center"
            >
              <button
                onClick={handleCoachPortalClick}
                className="text-[9px] uppercase tracking-[0.3em] font-bold text-muted hover:text-sage transition-colors"
              >
                Portal Coach
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
