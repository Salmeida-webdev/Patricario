const ICON_ASSETS = {
  LayoutDashboard: 'dashboard', BookOpen: 'learning', BookMarked: 'tracks', BookBookmark: 'tracks',
  Award: 'certificate', Bell: 'alerts', Users: 'team', ChartNoAxesCombined: 'reports',
  GraduationCap: 'catalog', Building2: 'company', BuildingComplex: 'company', CircleHelp: 'help', CircleQuestionMark: 'help', LogOut: 'logout',
  Activity: 'progress', CheckCircle2: 'success', CircleCheck: 'success',
  CalendarClock: 'calendar', AlertTriangle: 'warning', TriangleExclamationPoint: 'warning', Sparkles: 'spark',
  Target: 'target', ClipboardCheck: 'checklist', FileText: 'document',
  Filter: 'filter', Eye: 'eye', Clock3: 'clock', Search: 'search', ShieldCheck: 'lock',
};

export default function IconArtwork({ icon: Icon, name, size = 40, className = '', context = 'light' }) {
  const key = name || ICON_ASSETS[Icon?.displayName] || ICON_ASSETS[Icon?.name];
  if (!key) return Icon ? <Icon size={Math.round(size * 0.48)} aria-hidden="true" /> : null;
  return <img
    className={`icon-artwork ${className}`.trim()}
    src={`/assets/ui-icons/${key}${context === 'sidebar' ? '-sidebar' : ''}.png?v=2`}
    width={size}
    height={size}
    alt=""
    aria-hidden="true"
    loading="lazy"
    decoding="async"
  />;
}
