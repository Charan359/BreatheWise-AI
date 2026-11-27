import React from 'react';
import { Car, Leaf, Recycle } from 'lucide-react';
import { useAppContext } from '../../contexts/AppContext';

interface ImpactCompactCardProps {
  city: string;
}

export const ImpactCompactCard: React.FC<ImpactCompactCardProps> = ({ city }) => {
  const { setActivePage } = useAppContext();

  return (
    <div
      onClick={() => setActivePage('impact-tracker')}
      className="cursor-pointer rounded-2xl bg-gradient-to-br from-[#0F5D6B] via-[#0C4555] to-[#082B3B] p-5 text-white shadow-card flex flex-col justify-between h-full hover:shadow-card-hover transition-shadow"
    >
      <div>
        <h2 className="text-[15px] font-semibold text-white">Your Environment &amp; Impact</h2>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white/10 p-2.5 border border-white/10">
            <Car className="mx-auto h-5 w-5 text-teal-300" />
            <div className="mt-1.5 text-[10px] text-teal-100/80 leading-tight">
              Low-Emission Travel
            </div>
            <div className="mt-0.5 text-sm font-bold text-white">12 times</div>
          </div>

          <div className="rounded-xl bg-white/10 p-2.5 border border-white/10">
            <Leaf className="mx-auto h-5 w-5 text-emerald-300" />
            <div className="mt-1.5 text-[10px] text-teal-100/80 leading-tight">
              CO₂ Avoided
            </div>
            <div className="mt-0.5 text-sm font-bold text-white">8.4 kg</div>
          </div>

          <div className="rounded-xl bg-white/10 p-2.5 border border-white/10">
            <Recycle className="mx-auto h-5 w-5 text-sky-300" />
            <div className="mt-1.5 text-[10px] text-teal-100/80 leading-tight">
              Sustainable Actions
            </div>
            <div className="mt-0.5 text-sm font-bold text-white">18 days</div>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-emerald-500/20 border border-emerald-400/30 px-3 py-2 text-center text-xs font-medium text-emerald-100">
        You&apos;re helping create a cleaner, greener {city}!
      </div>
    </div>
  );
};
