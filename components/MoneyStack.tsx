import React from 'react';

interface MoneyStackProps {
  amount: number;
  status?: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';
  inlineBreakdown?: boolean;
}

const NOTE_COLORS: Record<number, string> = {
  5000: 'bg-brand-700 border-brand-900 text-brand-50', // CZK 5000 (Purple-ish)
  2000: 'bg-emerald-700 border-emerald-900 text-emerald-50', // CZK 2000 (Green)
  1000: 'bg-violet-600 border-violet-800 text-violet-50', // CZK 1000 (Magenta)
  500:  'bg-amber-700 border-amber-900 text-amber-50', // CZK 500 (Brown/Amber)
  200:  'bg-orange-600 border-orange-800 text-orange-50', // CZK 200 (Orange)
  100:  'bg-teal-600 border-teal-800 text-teal-50' // CZK 100 (Aqua)
};

const STATUS_GLOW = {
  PENDING: 'shadow-[0_0_15px_rgba(250,204,21,0.5)]',
  APPROVED: 'shadow-[0_0_15px_rgba(96,165,250,0.5)]',
  PAID: 'shadow-[0_0_15px_rgba(74,222,128,0.5)]',
  REJECTED: 'grayscale opacity-60 shadow-none'
};

export const MoneyStack: React.FC<MoneyStackProps> = ({ amount, status = 'APPROVED', inlineBreakdown = false }) => {
  const notes = [5000, 2000, 1000, 500, 200, 100];
  const breakdown: { val: number, count: number }[] = [];
  
  let remaining = amount;
  for (const n of notes) {
    if (remaining >= n) {
      const count = Math.floor(remaining / n);
      breakdown.push({ val: n, count });
      remaining %= n;
    }
  }

  // Count total physical bills
  const totalNotes = breakdown.reduce((acc, curr) => acc + curr.count, 0);
  // Cap visual rendering to 12 notes to avoid huge overlap width
  const isLargeStack = totalNotes > 12;

  return (
    <div className={`relative ${inlineBreakdown ? 'flex flex-col w-full items-start' : 'group inline-flex items-center cursor-pointer'}`}>
      <div className={`flex relative items-center p-2 rounded-xl transition-all ${STATUS_GLOW[status]} ${inlineBreakdown ? 'justify-start mb-2' : 'justify-center'}`}>
        {isLargeStack ? (
          // Condensed view for huge amounts (e.g. Payroll 35,000)
          <div className="w-20 h-12 bg-gradient-to-br from-emerald-600 to-emerald-800 border-[3px] border-emerald-950 rounded-lg shadow-lg flex items-center justify-center relative overflow-hidden shrink-0">
            {/* Visual Banknote Pattern */}
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent"></div>
            <div className="absolute left-2 w-1.5 h-full bg-emerald-900/50 border-r border-emerald-900/30"></div>
            
            <span className="text-white font-black text-xs tracking-widest z-10 drop-shadow-md">{amount}</span>
            <div className="absolute -top-2 -right-2 bg-surface-900 text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-sm border border-surface-700 z-20">
              x{totalNotes}
            </div>
            {/* Stack illusion layers */}
            <div className="absolute top-1 left-1 w-full h-full bg-emerald-800 border-[3px] border-emerald-950 rounded-lg -z-10 transurface-x-1 transurface-y-1"></div>
            <div className="absolute top-2 left-2 w-full h-full bg-emerald-900 border-[3px] border-emerald-950 rounded-lg -z-20 transurface-x-1 transurface-y-1"></div>
          </div>
        ) : (
          // Expanded view showing individual notes (Great for Advances: 2000, 4500)
          <div className="flex">
            {breakdown.map((b, bIdx) => {
              return Array.from({ length: b.count }).map((_, i) => {
                const zIndex = 20 - bIdx - i; // Stack properly
                return (
                  <div 
                    key={`${b.val}-${i}`}
                    className={`w-16 h-10 shrink-0 ${NOTE_COLORS[b.val]} border-[3px] rounded-md shadow-md flex items-center justify-center text-[11px] font-black tracking-wider transition-transform ${inlineBreakdown ? '' : 'group-hover:-transurface-y-2'} relative overflow-hidden`}
                    style={{ 
                      marginLeft: (bIdx === 0 && i === 0) ? '0' : '-35px', 
                      zIndex: zIndex 
                    }}
                  >
                    {/* Security Strip Visual */}
                    <div className="absolute left-1.5 w-1 h-full bg-white/20"></div>
                    <span className="drop-shadow-md z-10">{b.val}</span>
                  </div>
                );
              });
            })}
          </div>
        )}
      </div>

      {inlineBreakdown ? (
        <div className="w-full bg-white dark:bg-surface-900 rounded-xl p-3 border border-surface-200 dark:border-surface-700 shadow-sm mt-1">
          <div className="text-surface-400 mb-2 border-b border-surface-100 dark:border-surface-800 pb-1 font-black text-[10px] uppercase tracking-widest">Деталізація (Купюри)</div>
          <div className="space-y-1.5">
            {breakdown.map(b => (
              <div key={b.val} className="flex justify-between items-center bg-surface-50 dark:bg-surface-800/50 p-1.5 rounded-lg border border-surface-100 dark:border-surface-800">
                <span className={`px-2 py-0.5 rounded border text-[10px] font-black shadow-sm ${NOTE_COLORS[b.val]}`}>{b.val}</span>
                <span className="text-surface-700 dark:text-surface-300 font-bold text-xs">x {b.count} шт.</span>
              </div>
            ))}
          </div>
          {remaining > 0 && (
            <div className="flex justify-between gap-6 py-1.5 border-t border-surface-100 dark:border-surface-800 mt-2 text-red-500 dark:text-red-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Залишок (монети):</span>
              <span className="font-black text-sm">{remaining}</span>
            </div>
          )}
        </div>
      ) : (
        /* Tooltip Breakdown */
        <div className="absolute bottom-full left-1/2 -transurface-x-1/2 mb-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
          <div className="bg-surface-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-2xl whitespace-nowrap border border-surface-700">
            <div className="text-surface-400 mb-2 border-b border-surface-700 pb-1 font-black text-[10px] uppercase tracking-widest">Купюри (CZK)</div>
            {breakdown.map(b => (
              <div key={b.val} className="flex justify-between gap-6 py-1 items-center">
                <span className={`px-2 py-0.5 rounded border text-[10px] font-black ${NOTE_COLORS[b.val]}`}>{b.val}</span>
                <span className="text-brand-300 font-bold">x {b.count} шт.</span>
              </div>
            ))}
            {remaining > 0 && (
               <div className="flex justify-between gap-6 py-1 border-t border-surface-700 mt-2 text-red-400">
                <span>Залишок:</span>
                <span className="font-bold">{remaining}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
