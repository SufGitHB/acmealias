import {
  ArrowLeft, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CircleCheck, CircleHelp, CircleX, Clock, Copy,
  Download, Ellipsis, ExternalLink, Eye, EyeOff, FolderKanban, Globe, History, Info, KeyRound, LayoutDashboard,
  ListFilter, Lock, LogIn, LogOut, Mail, Menu, Moon, Network, Pencil, Plus, RefreshCw, RotateCw, Search, Server,
  Settings, ShieldCheck, ShoppingCart, Sun, Trash2, TriangleAlert, User, Users, Wallet, X,
  type IconNode,
} from 'lucide';
import { Building2, Link, RotateCcwKey, Shield, ShieldUser } from 'lucide';

/**
 * Our icon names → Lucide icons (design D11). Named imports keep the bundle to these icons, and
 * `IconName` is this map's key type, so a name that is not here is a compile error: the new form of
 * "an unknown icon is a build error". Adding an icon means adding an import and a key.
 *
 * The left column keeps the old ng-zorro names where there was one (delete, edit, reload, sync,
 * safety-certificate, team, question-circle, close-circle, down), so the port is a rename of the
 * element and not of every name.
 */
export const ICONS = {
  'arrow-left': ArrowLeft,
  check: Check,
  'check-circle': CircleCheck,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  clock: Clock,
  'close-circle': CircleX,
  copy: Copy,
  delete: Trash2,
  down: ChevronDown,
  download: Download,
  edit: Pencil,
  'external-link': ExternalLink,
  eye: Eye,
  'eye-off': EyeOff,
  filter: ListFilter,
  globe: Globe,
  history: History,
  info: Info,
  key: KeyRound,
  layout: LayoutDashboard,
  lock: Lock,
  login: LogIn,
  logout: LogOut,
  mail: Mail,
  menu: Menu,
  moon: Moon,
  more: Ellipsis,
  network: Network,
  plus: Plus,
  projects: FolderKanban,
  'question-circle': CircleHelp,
  reload: RefreshCw,
  'safety-certificate': ShieldCheck,
  search: Search,
  server: Server,
  settings: Settings,
  'shopping-cart': ShoppingCart,
  sun: Sun,
  sync: RotateCw,
  team: Users,
  user: User,
  wallet: Wallet,
  warning: TriangleAlert,
  x: X,
  // Appended (review round 2): rotate a key (not a refresh), a role, an alias.
  'rotate-key': RotateCcwKey,
  role: ShieldUser,
  link: Link,
  // Appended (staff-activity): the way to the staff console, and an account in the staff lists.
  shield: Shield,
  building: Building2,
} as const satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;
