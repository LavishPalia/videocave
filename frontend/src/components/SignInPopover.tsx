import { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

interface SignInPopoverProps {
  title: string;
  description: string;
  children: ReactNode;
  align?: "start" | "center" | "end";
}

const SignInPopover = ({
  title,
  description,
  children,
  align = "start",
}: SignInPopoverProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = encodeURIComponent(location.pathname + location.search);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        sideOffset={8}
        className="w-72 p-5 text-center rounded-2xl border-border bg-popover text-popover-foreground shadow-xl"
      >
        <p className="text-base font-semibold">{title}</p>
        <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
        <Button
          onClick={() => navigate(`/login?redirect=${redirectPath}`)}
          className="w-full mt-4 rounded-full font-semibold"
        >
          Sign in
        </Button>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default SignInPopover;
