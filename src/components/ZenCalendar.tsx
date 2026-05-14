import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Event } from '../types';

interface ZenCalendarProps {
  events: Event[];
  onSelectEvent?: (event: Event) => void;
  className?: string;
}

export const ZenCalendar = ({ events, onSelectEvent, className = "" }: ZenCalendarProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthName = currentDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });

  const totalDays = daysInMonth(year, month);
  const startDay = firstDayOfMonth(year, month);

  const days = [];
  // Padding for start of month
  for (let i = 0; i < startDay; i++) {
    days.push(<div key={`empty-${i}`} className="h-20 sm:h-24" />);
  }

  // Actual days
  for (let d = 1; d <= totalDays; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayEvents = events.filter(e => e.date === dateStr);
    const isToday = new Date().toDateString() === new Date(year, month, d).toDateString();

    days.push(
      <div 
        key={d} 
        className={`h-20 sm:h-24 border-t border-border p-1 relative flex flex-col items-center hover:bg-sand/30 transition-colors ${isToday ? 'bg-sage/5' : ''}`}
      >
        <span className={`text-[10px] font-bold mb-1 w-5 h-5 flex items-center justify-center rounded-full ${isToday ? 'bg-sage text-white' : 'text-muted'}`}>
          {d}
        </span>
        <div className="flex flex-col gap-0.5 w-full overflow-hidden">
          {dayEvents.map(event => (
            <button
              key={event.id}
              onClick={() => onSelectEvent?.(event)}
              className="px-1.5 py-0.5 bg-tan/20 text-earth text-[8px] sm:text-[9px] rounded truncate text-left border-l-2 border-tan hover:bg-tan/30 transition-colors"
              title={event.title}
            >
              <span className="font-bold">{event.time}</span> {event.title}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-3xl border border-border overflow-hidden zen-shadow ${className}`}>
      <div className="p-4 sm:p-6 border-b border-border flex justify-between items-center bg-card-bg">
        <h3 className="text-sm sm:text-base font-serif italic text-earth capitalize">{monthName}</h3>
        <div className="flex gap-2">
          <button onClick={prevMonth} className="p-2 hover:bg-sand rounded-full transition-colors text-earth">
            <ChevronLeft size={18} />
          </button>
          <button onClick={nextMonth} className="p-2 hover:bg-sand rounded-full transition-colors text-earth">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 border-b border-border bg-card-bg/50">
        {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(day => (
          <div key={day} className="py-2 text-[8px] sm:text-[10px] font-bold text-muted uppercase tracking-widest text-center">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days}
      </div>
    </div>
  );
};
