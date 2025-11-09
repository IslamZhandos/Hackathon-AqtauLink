import { Link } from "@tanstack/react-router";
import { useLanguageStore } from "~/stores/languageStore";
import { useAuthStore } from "~/stores/authStore";
import { t } from "~/utils/translations";
import { LanguageToggle } from "./LanguageToggle";
import { Home, MessageSquare, Map, Bell, Gamepad2, User, LogIn, LogOut, Award, BookOpen, BarChart } from "lucide-react";

export function Header() {
  const language = useLanguageStore((state) => state.language);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated());
  const isAdmin = useAuthStore((state) => state.isAdmin());
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const navItems = [
    { to: "/", icon: Home, label: t("nav.home", language) },
    { to: "/feedback", icon: MessageSquare, label: t("nav.feedback", language) },
    { to: "/map", icon: Map, label: t("nav.map", language) },
    { to: "/alerts", icon: Bell, label: t("nav.alerts", language) },
    { to: "/game", icon: Gamepad2, label: t("nav.game", language) },
  ];

  const additionalItems = [
    { to: "/rewards", icon: Award, label: t("rewards.title", language), requiresAuth: true },
    { to: "/education", icon: BookOpen, label: t("education.title", language), requiresAuth: false },
  ];

  const handleLogout = () => {
    clearAuth();
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 backdrop-blur-lg">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-8">
            <Link
              to="/"
              className="text-xl font-bold text-white hover:text-blue-100 transition-colors"
            >
              AqtauLink
            </Link>
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/80 transition-all hover:bg-white/10 hover:text-white [&.active]:bg-white/20 [&.active]:text-white"
                  activeOptions={{ exact: item.to === "/" }}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              ))}
              {additionalItems.map((item) => {
                if (item.requiresAuth && !isAuthenticated) return null;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/80 transition-all hover:bg-white/10 hover:text-white [&.active]:bg-white/20 [&.active]:text-white"
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
              {isAdmin && (
                <Link
                  to="/analytics"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/80 transition-all hover:bg-white/10 hover:text-white [&.active]:bg-white/20 [&.active]:text-white"
                >
                  <BarChart className="h-4 w-4" />
                  {t("analytics.title", language)}
                </Link>
              )}
            </nav>
          </div>
          
          <div className="flex items-center gap-4">
            <LanguageToggle />
            
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/80 transition-all hover:bg-white/10 hover:text-white [&.active]:bg-white/20 [&.active]:text-white"
                >
                  <User className="h-4 w-4" />
                  {t("nav.profile", language)}
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/80 transition-all hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                  {t("nav.logout", language)}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/80 transition-all hover:bg-white/10 hover:text-white [&.active]:bg-white/20 [&.active]:text-white"
                >
                  <LogIn className="h-4 w-4" />
                  {t("nav.login", language)}
                </Link>
                <Link
                  to="/register"
                  className="flex items-center gap-2 rounded-lg bg-white/20 px-3 py-2 text-sm font-medium text-white transition-all hover:bg-white/30"
                >
                  {t("nav.register", language)}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
