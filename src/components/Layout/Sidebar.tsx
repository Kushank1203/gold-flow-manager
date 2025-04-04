
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { 
  LayoutDashboard, 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  ShoppingCart,
  ScrollText,
  Settings,
  Users
} from 'lucide-react';

interface SidebarItemProps {
  icon: React.ReactNode;
  label: string;
  href: string;
  isActive: boolean;
}

const SidebarItem = ({ icon, label, href, isActive }: SidebarItemProps) => {
  return (
    <Link 
      to={href}
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-md transition-colors",
        isActive 
          ? "bg-sidebar-accent text-gold" 
          : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-gold-light"
      )}
    >
      {React.cloneElement(icon as React.ReactElement, { 
        className: cn("h-5 w-5", isActive ? "text-gold" : "text-sidebar-foreground"),
        strokeWidth: 2
      })}
      <span>{label}</span>
    </Link>
  );
};

export function Sidebar() {
  const location = useLocation();
  const currentPath = location.pathname;

  const sidebarItems = [
    {
      icon: <LayoutDashboard />,
      label: "Dashboard",
      href: "/",
    },
    {
      icon: <ArrowDownToLine />,
      label: "Raw Materials",
      href: "/raw-materials",
    },
    {
      icon: <ArrowUpFromLine />,
      label: "Finished Products",
      href: "/finished-products",
    },
    {
      icon: <ShoppingCart />,
      label: "Sales",
      href: "/sales",
    },
    {
      icon: <ScrollText />,
      label: "Receipts",
      href: "/receipts",
    },
    {
      icon: <Users />,
      label: "Staff",
      href: "/staff",
    },
    {
      icon: <Settings />,
      label: "Settings",
      href: "/settings",
    },
  ];

  return (
    <div className="h-full w-64 bg-sidebar flex flex-col border-r border-sidebar-border">
      <div className="p-4">
        <div className="flex items-center gap-2 mb-8">
          <div className="h-8 w-8 rounded-full gold-gradient"></div>
          <h1 className="text-xl font-heading font-semibold text-gold">
            Gold Flow
          </h1>
        </div>
        
        <div className="space-y-1">
          {sidebarItems.map((item) => (
            <SidebarItem
              key={item.href}
              icon={item.icon}
              label={item.label}
              href={item.href}
              isActive={
                item.href === "/"
                  ? currentPath === "/"
                  : currentPath.startsWith(item.href)
              }
            />
          ))}
        </div>
      </div>
      
      <div className="mt-auto p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-sidebar-accent"></div>
          <div>
            <p className="text-sm font-medium text-sidebar-foreground">Admin User</p>
            <p className="text-xs text-sidebar-foreground/70">admin@goldflow.com</p>
          </div>
        </div>
      </div>
    </div>
  );
}
