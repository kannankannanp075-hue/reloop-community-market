import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-20 bg-charcoal text-charcoal-foreground">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo light />
          <p className="max-w-xs text-sm text-charcoal-foreground/70">Give what you don't need. Get what you really need. A community platform for donating, exchanging and buying second-hand.</p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-sun">Explore</h3>
          <ul className="space-y-2 text-sm text-charcoal-foreground/80">
            <li><Link to="/browse" className="hover:text-sun">Browse Items</Link></li>
            <li><Link to="/browse" search={{ type: "donation" }} className="hover:text-sun">Free donations</Link></li>
            <li><Link to="/ngos" className="hover:text-sun">NGO partners</Link></li>
            <li><Link to="/impact" className="hover:text-sun">Community impact</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-sun">Your account</h3>
          <ul className="space-y-2 text-sm text-charcoal-foreground/80">
            <li><Link to="/register" className="hover:text-sun">Register</Link></li>
            <li><Link to="/login" className="hover:text-sun">Login</Link></li>
            <li><Link to="/dashboard" className="hover:text-sun">Dashboard</Link></li>
            <li><Link to="/upload" className="hover:text-sun">List an item</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-sun">Support</h3>
          <ul className="space-y-2 text-sm text-charcoal-foreground/80">
            <li><Link to="/about" className="hover:text-sun">About Us</Link></li>
            <li><Link to="/help" className="hover:text-sun">Help and Support</Link></li>
            <li><Link to="/contact" className="hover:text-sun">Contact Us</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-charcoal-foreground/10 py-5 text-center text-xs text-charcoal-foreground/60">
        © {new Date().getFullYear()} ReUse Connect. Reuse more, waste less.
      </div>
    </footer>
  );
}
