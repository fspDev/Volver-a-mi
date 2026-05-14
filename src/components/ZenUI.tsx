import { motion, HTMLMotionProps } from "motion/react";
import { ReactNode } from "react";
import { LucideIcon } from "lucide-react";

interface ZenCardProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  className?: string;
  variant?: 'white' | 'tinted';
}

export const ZenCard = ({ children, className = "", variant = 'white', ...props }: ZenCardProps) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className={`${variant === 'white' ? 'bg-white' : 'bg-card-bg'} rounded-[32px] sm:rounded-[40px] p-6 sm:p-8 border border-border zen-shadow ${className}`}
    {...props}
  >
    {children}
  </motion.div>
);

export const ZenButton = ({ 
  children, 
  onClick, 
  variant = 'primary',
  className = "",
  disabled = false
}: { 
  children: ReactNode; 
  onClick?: () => void; 
  variant?: 'primary' | 'secondary' | 'outline';
  className?: string;
  disabled?: boolean;
}) => {
  const variants = {
    primary: "bg-sage text-white shadow-md hover:bg-sage/90",
    secondary: "bg-tan text-white shadow-md hover:bg-tan/90",
    outline: "border border-sage text-sage bg-transparent hover:bg-sage/10"
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-6 sm:px-8 py-3 rounded-full font-bold uppercase text-[10px] tracking-widest transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

export const NavItem = ({ 
  icon: Icon, 
  label, 
  active, 
  onClick 
}: { 
  icon: LucideIcon; 
  label: string; 
  active: boolean; 
  onClick: () => void;
}) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center gap-1 transition-all ${active ? 'text-sage scale-110' : 'text-muted hover:text-sage'}`}
  >
    <div className={`p-2 rounded-xl transition-colors ${active ? 'bg-sand' : 'bg-transparent'}`}>
      <Icon size={24} />
    </div>
    <span className="text-[10px] font-bold uppercase tracking-[0.1em]">{label}</span>
  </button>
);
