
import React from "react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useMediaQuery } from "@/hooks/use-mobile";
import { Loader2, X } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Home,
  Package,
  Users,
  ShoppingBag,
  UserCircle2,
  FileBarChart2,
  Menu,
  Layers,
  CircleDollarSign,
  Factory,
  CircleDot,
  Paintbrush,
  Link,
} from "lucide-react";

import { useLocation } from "react-router-dom";

interface SidebarProps {
  mobileSidebarOpen?: boolean;
  setMobileSidebarOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  desktopMode?: boolean;
}

export function Sidebar({
  mobileSidebarOpen,
  setMobileSidebarOpen,
  desktopMode,
}: SidebarProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const location = useLocation();

  const mainNavItems = [
    {
      title: "Dashboard",
      href: "/dashboard",
      icon: <Home className="h-5 w-5" />,
    },
    {
      title: "Raw Materials",
      href: "/raw-materials",
      icon: <Package className="h-5 w-5" />,
    },
    {
      title: "Gold Balls",
      href: "/gold-balls",
      icon: <CircleDot className="h-5 w-5" />,
    },
    {
      title: "Designed Balls",
      href: "/designed-balls",
      icon: <Paintbrush className="h-5 w-5" />,
    },
    {
      title: "Gold Chains",
      href: "/gold-chains",
      icon: <Link className="h-5 w-5" />,
    },
    {
      title: "Finished Products",
      href: "/finished-products",
      icon: <Layers className="h-5 w-5" />,
    },
    {
      title: "Sales",
      href: "/sales",
      icon: <ShoppingBag className="h-5 w-5" />,
    },
    {
      title: "Staff",
      href: "/staff",
      icon: <Users className="h-5 w-5" />,
    },
    {
      title: "Customers",
      href: "/customers",
      icon: <UserCircle2 className="h-5 w-5" />,
    },
  ];

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const handleNavItemClick = () => {
    if (setMobileSidebarOpen && !isDesktop) {
      setMobileSidebarOpen(false);
    }
  };

  const navigation = (
    <div className="flex flex-col gap-2 py-2">
      {mainNavItems.map((item) => (
        <NavLink
          key={item.href}
          to={item.href}
          onClick={handleNavItemClick}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all hover:text-primary",
              isActive
                ? "bg-muted text-primary font-medium"
                : "text-muted-foreground"
            )
          }
        >
          {item.icon}
          <span>{item.title}</span>
        </NavLink>
      ))}
    </div>
  );

  if (desktopMode) {
    return <div className="w-[220px]">{navigation}</div>;
  }

  return (
    <>
      {!isDesktop && (
        <div className="flex items-center gap-2 p-4">
          <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
            <SheetTrigger asChild>
              <button
                className="inline-flex items-center justify-center whitespace-nowrap rounded-md p-2 text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground"
                onClick={() => setMobileSidebarOpen?.((prev) => !prev)}
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle Menu</span>
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[270px] sm:w-[350px] pr-0">
              <div className="px-2 py-1.5">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-xl font-semibold tracking-tight">
                    Gold Flow Manager
                  </h2>
                  <button
                    className="inline-flex items-center justify-center rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    onClick={() => setMobileSidebarOpen?.(false)}
                  >
                    <X className="h-5 w-5" />
                    <span className="sr-only">Close</span>
                  </button>
                </div>
                <ScrollArea className="h-[calc(100vh-5rem)]">
                  {navigation}
                </ScrollArea>
              </div>
            </SheetContent>
          </Sheet>
          <div className="flex-1 flex items-center gap-2">
            <Factory className="h-5 w-5 text-primary" />
            <h1 className="text-base font-bold">Gold Flow Manager</h1>
          </div>
        </div>
      )}

      {isDesktop && (
        <div className="h-full w-[220px] flex-col border-r bg-background hidden md:flex">
          <div className="flex h-14 items-center border-b px-4">
            <div className="flex items-center gap-2 font-semibold">
              <Factory className="h-6 w-6 text-primary" />
              <span>Gold Flow Manager</span>
            </div>
          </div>
          <ScrollArea className="flex-1 pt-2 pr-4 pb-6 pl-4">
            {navigation}
          </ScrollArea>
        </div>
      )}
    </>
  );
}

export default Sidebar;
