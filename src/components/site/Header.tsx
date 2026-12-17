import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bell, LayoutDashboard, LogOut, Menu, MessageSquare, Package, Plus, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth";
import { fetchUnreadCount } from "@/lib/data";
import { Logo } from "./Logo";

const NAV = [
  { to: "/browse", label: "Browse Items" },
  { to: "/ngos", label: "NGOs" },
  { to: "/impact", label: "Impact" },
  { to: "/about", label: "About Us" },
  { to: "/help", label: "Help" },
  { to: "/contact", label: "Contact" },
] as const;

export function Header() {
  const { user, profile, isAdmin, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const unread = useQuery({
    queryKey: ["unread-count", user?.id], enabled: !!user, refetchInterval: 30_000,
    queryFn: () => fetchUnreadCount(user?.id ?? ""),
  });
  const doSignOut = async () => {
    await signOut();
    setOpen(false);
    void navigate({ to: "/" });
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              activeProps={{ className: "bg-accent text-accent-foreground" }}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {!loading && user ? (
            <>
              <Button asChild size="sm" className="hidden sm:inline-flex"><Link to="/upload"><Plus /> List an item</Link></Button>
              <Button asChild variant="ghost" size="icon" className="relative" aria-label="Notifications">
                <Link to="/notifications">
                  <Bell />
                  {(unread.data ?? 0) > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 grid min-w-4.5 place-items-center rounded-full bg-sun px-1 text-[10px] font-bold text-sun-foreground">{unread.data}</span>
                  )}
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="Account menu"><UserRound /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate">{profile?.full_name || user.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link to="/dashboard"><LayoutDashboard /> Dashboard</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/my-listings"><Package /> My Listings</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/messages"><MessageSquare /> Messages</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/profile"><UserRound /> My Profile</Link></DropdownMenuItem>
                  {isAdmin && <DropdownMenuItem asChild><Link to="/admin"><ShieldCheck /> Admin</Link></DropdownMenuItem>}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => void doSignOut()}><LogOut /> Log out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button asChild variant="ghost" size="sm"><Link to="/login">Login</Link></Button>
              <Button asChild size="sm"><Link to="/register">Register</Link></Button>
            </div>
          )}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu"><Menu /></Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 p-6">
              <SheetTitle className="font-display">Menu</SheetTitle>
              <nav className="mt-4 flex flex-col gap-1" aria-label="Mobile">
                {NAV.map((n) => (
                  <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 font-medium hover:bg-accent">{n.label}</Link>
                ))}
                <div className="my-3 border-t" />
                {user ? (
                  <>
                    <Link to="/dashboard" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 font-medium hover:bg-accent">Dashboard</Link>
                    <Link to="/upload" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 font-medium hover:bg-accent">List an item</Link>
                    <button onClick={() => void doSignOut()} className="rounded-lg px-3 py-2.5 text-left font-medium hover:bg-accent">Log out</button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 font-medium hover:bg-accent">Login</Link>
                    <Link to="/register" onClick={() => setOpen(false)} className="rounded-lg bg-primary px-3 py-2.5 text-center font-medium text-primary-foreground">Register</Link>
                  </>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
