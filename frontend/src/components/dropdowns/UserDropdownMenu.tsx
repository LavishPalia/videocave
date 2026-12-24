import { Keyboard, LogOut, Settings, User } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLogout } from "@/hooks/useLogout";

export function UserDropdownMenu({
  user,
  onOpenShortcuts,
}: {
  user: {
    _id: string;
    email: string;
    avatar: string;
    fullName: string;
    userName: string;
  };
  onOpenShortcuts: (returnFocusTo: HTMLElement | null) => void;
}) {
  const logout = useLogout();
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={triggerRef}
          variant="ghost"
          size="icon"
          className="rounded-full"
          aria-label="Account menu"
        >
          <User size={20} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64 p-2 mx-8">
        <DropdownMenuGroup>
          <Link to={`/user/${user?.userName}`} className="flex gap-2 mt-2 mb-4">
            <img
              src={user?.avatar}
              alt={user?.fullName}
              className="object-cover object-center rounded-full size-14"
              loading="lazy"
            />
            <div className="flex flex-col">
              <p className="text-lg">{user?.fullName}</p>
              <p className="text-sm">@{user?.userName}</p>
            </div>
          </Link>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="cursor-pointer" onSelect={logout}>
          <LogOut className="w-4 h-4 mr-2" />
          <span>Log out</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem asChild className="cursor-pointer">
            <Link to="/settings" className="flex items-center w-full">
              <Settings className="w-4 h-4 mr-2" />
              <span>Settings</span>
              <DropdownMenuShortcut>g ,</DropdownMenuShortcut>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer"
            // The menu item unmounts with the menu, so return focus to the
            // menu button when the dialog closes.
            onSelect={() => onOpenShortcuts(triggerRef.current)}
          >
            <Keyboard className="w-4 h-4 mr-2" />
            <span>Keyboard shortcuts</span>
            <DropdownMenuShortcut>?</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
