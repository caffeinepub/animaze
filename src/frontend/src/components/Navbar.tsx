import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import { LogIn, LogOut, Shield } from "lucide-react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useIsAdmin } from "../hooks/useQueries";

export function Navbar() {
  const { login, clear, loginStatus, identity } = useInternetIdentity();
  const isLoggedIn = loginStatus === "success" && !!identity;
  const { data: isAdmin } = useIsAdmin();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-b border-border">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link
          to="/"
          className="flex items-center gap-2 group"
          data-ocid="nav.home_link"
        >
          <img
            src="/assets/generated/animaze-logo-v2-transparent.dim_220x60.png"
            alt="Animaze"
            className="h-8 w-auto object-contain"
          />
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link to="/" data-ocid="nav.home_link">
            <Button
              variant="ghost"
              className="text-foreground hover:text-primary hover:bg-primary/10 font-medium"
            >
              Home
            </Button>
          </Link>
          <Link
            to="/browse"
            search={{ genre: undefined }}
            data-ocid="nav.browse_link"
          >
            <Button
              variant="ghost"
              className="text-foreground hover:text-primary hover:bg-primary/10 font-medium"
            >
              Browse
            </Button>
          </Link>
          {isAdmin && (
            <Link to="/admin" data-ocid="nav.admin_link">
              <Button
                variant="ghost"
                className="text-primary hover:bg-primary/10 font-medium gap-1"
              >
                <Shield className="w-4 h-4" />
                <span className="hidden sm:inline">Admin</span>
              </Button>
            </Link>
          )}
          {isLoggedIn ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => clear()}
              className="border-primary/50 text-primary hover:bg-primary hover:text-primary-foreground gap-1"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => login()}
              data-ocid="nav.login_button"
              disabled={loginStatus === "logging-in"}
              className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold gap-1"
            >
              <LogIn className="w-4 h-4" />
              <span>Login</span>
            </Button>
          )}
        </div>
      </nav>
    </header>
  );
}
