import { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CircleUserRound } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AuthGateEmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
}

const AuthGateEmptyState = ({
  icon,
  title,
  description,
}: AuthGateEmptyStateProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = encodeURIComponent(location.pathname + location.search);

  return (
    <div className="flex flex-col items-center justify-center flex-grow min-h-[60vh] px-4 text-center">
      <div className="mb-5 text-foreground/90">{icon}</div>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="max-w-md mt-2 text-sm text-muted-foreground">
        {description}
      </p>
      <Button
        variant="outline"
        onClick={() => navigate(`/login?redirect=${redirectPath}`)}
        className="flex items-center gap-2 px-5 mt-6 text-sky-500 border-border rounded-full hover:text-sky-400 hover:bg-sky-500/10"
      >
        <CircleUserRound size={20} />
        <span>Sign in</span>
      </Button>
    </div>
  );
};

export default AuthGateEmptyState;
