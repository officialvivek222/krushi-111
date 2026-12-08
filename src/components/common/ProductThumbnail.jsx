import React from 'react';
import { Sprout, FlaskConical, ShieldAlert, Package } from 'lucide-react';

/**
 * Renders an agricultural product thumbnail (uploaded image or stylized pack vector)
 */
export default function ProductThumbnail({ item, size = 'sm' }) {
  const dims = size === 'lg' ? 'w-24 h-28' : size === 'md' ? 'w-14 h-16' : 'w-9 h-9';

  if (item?.imageUrl) {
    return (
      <img
        src={item.imageUrl}
        alt={item.name}
        className={`${dims} rounded-lg object-cover border border-emerald-200 bg-white shrink-0`}
      />
    );
  }

  const category = item?.category || 'Seeds';
  const nameLower = (item?.name || '').toLowerCase();

  let bg = 'bg-emerald-600';
  let accent = 'bg-emerald-100 text-emerald-800';
  let Icon = Sprout;

  if (nameLower.includes('wheat')) {
    bg = 'bg-amber-500';
    accent = 'bg-amber-100 text-amber-900';
  } else if (nameLower.includes('dap')) {
    bg = 'bg-blue-600';
    accent = 'bg-blue-100 text-blue-900';
    Icon = FlaskConical;
  } else if (nameLower.includes('urea')) {
    bg = 'bg-emerald-700';
    accent = 'bg-emerald-50 text-emerald-900';
    Icon = FlaskConical;
  } else if (nameLower.includes('mop') || nameLower.includes('potash')) {
    bg = 'bg-lime-600';
    accent = 'bg-lime-100 text-lime-900';
    Icon = FlaskConical;
  } else if (category === 'Fertilizers') {
    bg = 'bg-sky-600';
    accent = 'bg-sky-100 text-sky-900';
    Icon = FlaskConical;
  } else if (category === 'Pesticides') {
    bg = 'bg-orange-600';
    accent = 'bg-orange-100 text-orange-900';
    Icon = ShieldAlert;
  } else if (category === 'Micronutrients') {
    bg = 'bg-teal-600';
    accent = 'bg-teal-100 text-teal-900';
    Icon = Package;
  }

  if (size === 'lg') {
    return (
      <div
        className={`${dims} rounded-xl border border-emerald-200 bg-gradient-to-b from-white to-emerald-50 flex flex-col items-center justify-between p-2 shadow-sm shrink-0`}
      >
        <div className={`w-full py-1 rounded text-[9px] font-bold text-white text-center uppercase tracking-wider ${bg}`}>
          {item?.company || 'Agri'}
        </div>
        <div className="text-center px-1">
          <div className="text-[11px] font-bold text-slate-800 leading-tight line-clamp-2">
            {item?.name || 'Product'}
          </div>
        </div>
        <div className={`w-full rounded py-0.5 text-[9px] font-semibold text-center ${accent}`}>
          {item?.packSize || item?.unit || 'Pack'}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${dims} rounded-lg ${bg} text-white flex items-center justify-center shadow-xs shrink-0 border border-black/10`}
      title={item?.name}
    >
      <Icon className={size === 'md' ? 'w-6 h-6' : 'w-4 h-4'} />
    </div>
  );
}
