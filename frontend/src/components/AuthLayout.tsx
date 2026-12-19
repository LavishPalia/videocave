import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowLeft, Play, Sparkles, Users } from "lucide-react";
import { ModeToggle } from "./mode-toggle";

const AuthLayout = () => {
  const location = useLocation();
  const isRegister = location.pathname.startsWith("/register");

  const rawRedirect = new URLSearchParams(location.search).get("redirect");
  const safeRedirect =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : "";
  const query = safeRedirect
    ? `?redirect=${encodeURIComponent(safeRedirect)}`
    : "";

  const headline = isRegister
    ? "Your space for videos worth watching."
    : "Pick up right where you left off.";
  const subtitle = isRegister
    ? "Create a free VideoCave account to upload videos, curate playlists, and connect with creators."
    : "Sign in to like videos, join conversations, follow your favorite creators, and organize playlists.";

  return (
    <div className="grid min-h-screen lg:grid-cols-2 bg-background text-foreground">
      {/* Left Brand Showcase (Desktop) */}
      <div className="relative flex-col justify-between hidden p-10 overflow-hidden border-r lg:flex border-border bg-muted/40 dark:bg-zinc-950">
        {/* Ambient spotlight */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 20% 25%, rgba(14, 165, 233, 0.16), transparent 45%), radial-gradient(circle at 80% 80%, rgba(56, 189, 248, 0.10), transparent 45%)",
          }}
        />

        {/* Brand */}
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 select-none">
            <span className="inline-flex items-center justify-center px-2 py-1 text-sm font-extrabold tracking-tight text-white rounded-md bg-sky-500 leading-none">
              VC
            </span>
            <span className="text-xl font-bold tracking-tight text-foreground leading-none">
              VideoCave
            </span>
          </Link>
        </div>

        {/* Center Showcase */}
        <div className="relative z-10 max-w-md my-auto space-y-6">
          <div key={location.pathname} className="space-y-3 auth-panel-enter">
            <h1 className="text-4xl font-bold leading-tight tracking-tight">
              {headline}
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              {subtitle}
            </p>
          </div>

          {/* Minimal abstract video card preview */}
          <div className="p-4 border shadow-lg rounded-2xl border-border/80 bg-card/80 backdrop-blur-sm">
            <div className="relative flex items-center justify-center overflow-hidden border rounded-xl aspect-video bg-gradient-to-br from-sky-500/20 via-sky-500/5 to-transparent border-border/50">
              <div className="flex items-center justify-center text-white rounded-full shadow-md size-14 bg-sky-500">
                <Play size={24} className="ml-0.5 fill-white" />
              </div>
              <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 text-xs font-medium text-white rounded bg-black/70">
                12:48
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 mt-4">
              <div className="space-y-1">
                <div className="text-sm font-semibold">
                  Stream, create & share
                </div>
                <div className="text-xs text-muted-foreground">
                  HD uploads • Playlists • Real-time comments
                </div>
              </div>
              <div className="flex items-center gap-3 text-muted-foreground">
                <Sparkles size={16} className="text-sky-500" />
                <Users size={16} className="text-sky-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Footer note */}
        <p className="relative z-10 text-xs text-muted-foreground">
          © {new Date().getFullYear()} VideoCave. Stream freely.
        </p>
      </div>

      {/* Right Glassmorphic Form Panel */}
      <div className="relative flex flex-col min-h-screen px-6 py-6 overflow-hidden sm:px-10">
        {/* Soft ambient glow behind the glass card */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 60% 35%, rgba(14, 165, 233, 0.16), transparent 48%), radial-gradient(circle at 30% 80%, rgba(56, 189, 248, 0.08), transparent 42%)",
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="flex items-center gap-2 select-none lg:hidden"
            >
              <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-extrabold tracking-tight text-white rounded-md bg-sky-500 leading-none">
                VC
              </span>
              <span className="text-lg font-bold tracking-tight text-foreground leading-none">
                VideoCave
              </span>
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft size={16} />
              <span>Back to Home</span>
            </Link>
          </div>
          <ModeToggle />
        </div>

        <div className="relative z-10 flex items-center justify-center flex-1 py-10">
          <div className="w-full max-w-md p-6 border shadow-2xl rounded-3xl border-border/60 bg-card/60 backdrop-blur-xl sm:p-8">
            {/* Sliding Segmented Auth Switch */}
            <div className="relative grid grid-cols-2 p-1 mb-6 rounded-xl bg-muted/80">
              <span
                aria-hidden="true"
                className={`absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-background shadow-sm transition-transform duration-300 ease-out ${
                  isRegister ? "translate-x-full" : "translate-x-0"
                }`}
              />
              <Link
                to={`/login${query}`}
                className={`relative z-10 py-2 text-sm font-medium text-center rounded-lg transition-colors duration-200 ${
                  !isRegister
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Sign in
              </Link>
              <Link
                to={`/register${query}`}
                className={`relative z-10 py-2 text-sm font-medium text-center rounded-lg transition-colors duration-200 ${
                  isRegister
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Create account
              </Link>
            </div>

            <div key={location.pathname} className="auth-panel-enter">
              <Outlet />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
