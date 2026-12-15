import React from 'react';
import {
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  FolderKanban,
  LineChart,
  Swords,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { WorkspaceId } from '../types';
import { HankoStamp } from './HankoStamp';

interface NavItem {
  id: WorkspaceId;
  label: string;
  subtitle: string;
  kanji: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'roadmap',
    label: 'Roadmap',
    subtitle: 'Interactive Canvas',
    kanji: '道',
    icon: Compass,
  },
  {
    id: 'tracker',
    label: 'Tracker',
    subtitle: 'Progress & Analytics',
    kanji: '進',
    icon: LineChart,
  },
  {
    id: 'studio',
    label: 'AI Tutor & Courses',
    subtitle: 'Learning Studio',
    kanji: '学',
    icon: BookOpen,
  },
  {
    id: 'projects',
    label: 'Projects',
    subtitle: 'Hands-On Build Dojo',
    kanji: '作',
    icon: FolderKanban,
  },
  {
    id: 'arena',
    label: 'Quiz & Interview',
    subtitle: 'Testing Arena',
    kanji: '試',
    icon: Swords,
  },
  {
    id: 'editor',
    label: 'Studio & Seals',
    subtitle: 'Editor & Certificates',
    kanji: '印',
    icon: Award,
  },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { activeWorkspace, setActiveWorkspace, stats, rank, setCertificateOpen } = useApp();

  const handleSelect = (id: WorkspaceId) => {
    setActiveWorkspace(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#FFFFFF] dark:bg-[#151518] border-r border-[#E5E0D8] dark:border-[#2A2A30]">
      <div>
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-[#E5E0D8] dark:border-[#2A2A30]">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <HankoStamp kanji="道" size="sm" variant="filled" />
            {!collapsed && (
              <div className="min-w-0">
                <span className="block text-[15px] font-bold tracking-tight text-[#1A1A1D] dark:text-[#F3F1EC] whitespace-nowrap">
                  MICHI
                </span>
                <span className="block text-[11px] text-[#6B6A66] dark:text-[#9A9891] whitespace-nowrap">
                  AI Engineer Dojo
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-md text-[#6B6A66] hover:bg-[#F7F4EF] hover:text-[#1A1A1D] dark:text-[#9A9891] dark:hover:bg-[#232329] dark:hover:text-[#F3F1EC] transition-colors"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-md text-[#6B6A66] hover:bg-[#F7F4EF] dark:text-[#9A9891] dark:hover:bg-[#232329]"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary workspaces" className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = activeWorkspace === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? `${item.label} (${item.kanji})` : undefined}
                className={`group flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors ${
                  active
                    ? 'bg-[#F7F4EF] dark:bg-[#222228] text-[#1A1A1D] dark:text-[#F3F1EC]'
                    : 'text-[#6B6A66] dark:text-[#9A9891] hover:bg-[#F7F4EF]/70 dark:hover:bg-[#1E1E23] hover:text-[#1A1A1D] dark:hover:text-[#F3F1EC]'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border text-xs font-bold font-jp transition-colors ${
                    active
                      ? 'border-[#D93829] bg-[#D93829] text-white'
                      : 'border-[#E5E0D8] dark:border-[#2F2F37] text-[#6B6A66] dark:text-[#9A9891] group-hover:border-[#D93829]/50 group-hover:text-[#D93829]'
                  }`}
                >
                  {item.kanji}
                </span>
                {!collapsed && (
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold leading-tight">
                      {item.label}
                    </span>
                    <span className="block truncate text-[11px] text-[#6B6A66] dark:text-[#8E8C85] mt-0.5">
                      {item.subtitle}
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Mastery Summary */}
      {!collapsed && (
        <div className="p-4 border-t border-[#E5E0D8] dark:border-[#2A2A30]">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-[#1A1A1D] dark:text-[#F3F1EC]">
              {rank.title} <span className="font-jp text-[#D93829] ml-0.5">{rank.kanji}</span>
            </span>
            <span className="font-mono-tabular text-[#6B6A66] dark:text-[#9A9891]">
              {stats.done}/{stats.total}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECE8E0] dark:bg-[#26262C]">
            <div
              className="h-full rounded-full bg-[#3E6B48] transition-all duration-300"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              setCertificateOpen(true);
            }}
            className="mt-3 w-full rounded-md border border-[#E5E0D8] dark:border-[#2A2A30] px-3 py-1.5 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC] hover:border-[#D93829]/60 hover:text-[#D93829] transition-colors whitespace-nowrap"
          >
            Menkyo Kaiden Certificate
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[264px] max-w-[82vw] h-full">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
};
