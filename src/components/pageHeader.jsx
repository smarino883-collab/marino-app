export default function PageHeader({ icon: Icon, title, subtitle, color = 'teal', action }) {
  const colors = {
    teal: 'bg-teal-100 text-teal-700',
    blue: 'bg-blue-100 text-blue-700',
    violet: 'bg-violet-100 text-violet-700',
    amber: 'bg-amber-100 text-amber-700',
    sky: 'bg-sky-100 text-sky-700',
    indigo: 'bg-indigo-100 text-indigo-700',
    rose: 'bg-rose-100 text-rose-600',
    slate: 'bg-slate-100 text-slate-600',
    green: 'bg-emerald-100 text-emerald-700',
  }
  const iconClass = colors[color] || colors.teal

  return (
    <div className="flex items-start justify-between gap-3 mb-1">
      <div className="flex items-start gap-3 min-w-0">
        {Icon ? (
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconClass}`}>
            <Icon size={22} />
          </div>
        ) : null}
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-800 leading-tight">{title}</h1>
          {subtitle ? <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p> : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}