import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Box,
  CreditCard,
  FileText,
  Gauge,
  HelpCircle,
  LayoutDashboard,
  List,
  Pencil,
  Percent,
  Printer,
  RefreshCw,
  Settings,
  Star,
  Trash2,
  Users,
  X,
  Ban,
  Bell,
  BellRing,
  Bike,
  Car,
  CheckCircle2,
  DoorOpen,
  Droplet,
  Headphones,
  Handshake,
  Key,
  Lightbulb,
  MessageCircle,
  Package,
  PawPrint,
  QrCode,
  Search,
  ShieldCheck,
  Siren,
  Smartphone,
  Sparkles,
  Tag,
  Truck,
  User,
  Zap,
  type LucideIcon,
} from 'lucide-react';

/**
 * Icon names are rows in the database (`tag_types.icon`,
 * `contact_reasons.icon`), so staff can add a tag type without a deploy.
 * This maps those names to components, with a safe default for a name
 * nobody has drawn yet.
 */
const ICONS: Record<string, LucideIcon> = {
  // tag types
  car: Car,
  bike: Bike,
  door: DoorOpen,
  key: Key,
  paw: PawPrint,
  tag: Tag,

  // contact reasons
  ban: Ban,
  lightbulb: Lightbulb,
  window: Smartphone,
  'door-open': DoorOpen,
  tyre: AlertTriangle,
  droplet: Droplet,
  alert: AlertTriangle,
  truck: Truck,
  package: Package,
  user: User,
  search: Search,
  message: MessageCircle,
  siren: Siren,

  // marketing
  shield: ShieldCheck,
  bell: Bell,
  'bell-ring': BellRing,
  zap: Zap,
  qr: QrCode,
  check: CheckCircle2,
  headphones: Headphones,
  handshake: Handshake,
  sparkles: Sparkles,

  // admin dashboard
  gauge: Gauge,
  printer: Printer,
  box: Box,
  percent: Percent,
  card: CreditCard,
  users: Users,
  layout: LayoutDashboard,
  help: HelpCircle,
  pen: Pencil,
  star: Star,
  chart: BarChart3,
  settings: Settings,
  list: List,
  refresh: RefreshCw,
  file: FileText,
  trash: Trash2,
  close: X,
  back: ArrowLeft,
};

export function Icon({
  name,
  className,
  strokeWidth = 2,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Cmp = ICONS[name] ?? Tag;
  return <Cmp className={className} strokeWidth={strokeWidth} aria-hidden focusable="false" />;
}

export function hasIcon(name: string): boolean {
  return name in ICONS;
}
