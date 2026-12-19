import { ArrowLeft, Bell, CircleUserRound, Menu, Mic, Search } from "lucide-react";
import Button from "../components/Button";
import { useState } from "react";
import { ModeToggle } from "./mode-toggle";
import { UserDropdownMenu } from "./dropdowns/UserDropdownMenu";
import { useAppSelector } from "@/app/hooks";
import { useSidebarContext } from "@/contexts/SidebarContext";
import { Link, useLocation, useNavigate } from "react-router-dom";
import StepwiseUpload from "./upload/StepwiseUpload";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface PageHeaderProps {
  onSearch?: (newQuery: string) => void;
}

const PageHeader = ({ onSearch }: PageHeaderProps) => {
  const [showFullWidthSearch, setShowFullWidthSearch] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  const { user, isLoggedIn } = useAppSelector((state) => state.auth);
  const redirectPath = encodeURIComponent(location.pathname + location.search);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (query.trim()) {
      if (onSearch) {
        onSearch(query);
      } else {
        navigate(`/results?query=${encodeURIComponent(query)}`);
      }
    }
  };

  return (
    <div className="flex justify-between gap-2 pt-2 mx-2 mb-4 sm:gap-4 md:gap-10 sm:mx-4 sm:mb-8 lg:gap-20">
      <PageHeaderFirstSection hidden={showFullWidthSearch} />
      <form
        onSubmit={handleSearchSubmit}
        className={`gap-4 flex-grow justify-center items-center ${
          showFullWidthSearch ? "flex" : "hidden md:flex "
        }`}
      >
        {showFullWidthSearch && (
          <Button
            onClick={() => setShowFullWidthSearch(false)}
            type="button"
            size="icon"
            variant="ghost"
            className="flex-shrink-0"
          >
            <ArrowLeft />
          </Button>
        )}
        <div className="flex flex-grow max-w-[600px]">
          <input
            type="search"
            placeholder="Search"
            aria-label="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="rounded-l-full border dark:bg-[#121212] dark:shadow-none dark:border-gray-600 dark:focus:border-blue-500 border-secondary-marginal-border shadow-inner shadow-secondary-marginal
             py-1 px-4 text-lg w-full focus:border-blue-500 outline-none"
          />
          <Button className="py-2 px-4 rounded-r-full dark:bg-[#222222] dark:border-gray-600 border  border-secondary-marginal-border border-l-0 flex-shrink-0">
            <Search />
          </Button>
        </div>
        <Button
          type="button"
          size="icon"
          className="flex-shrink-0 dark:bg-[#222222]"
        >
          <Mic />
        </Button>
      </form>
      <div
        className={`flex-shrink-0 md:gap-2 ${
          showFullWidthSearch ? "hidden" : "flex"
        }`}
      >
        <Button
          size="icon"
          variant="ghost"
          className="md:hidden"
          onClick={() => setShowFullWidthSearch(true)}
        >
          <Search size={20} />
        </Button>
        <Button type="button" size="icon" variant="ghost" className="md:hidden">
          <Mic size={20} />
        </Button>

        {isLoggedIn && location.pathname === "/your-videos" && (
          <StepwiseUpload initialStep={1} type="Upload" />
        )}

        <ModeToggle />

        {isLoggedIn ? (
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" variant="ghost" aria-label="Notifications">
                  <Bell size={20} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="px-2 py-4 text-sm text-center text-muted-foreground">
                  No new notifications
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
            <UserDropdownMenu user={user} />
          </>
        ) : (
          <Link
            to={`/login?redirect=${redirectPath}`}
            className="flex items-center gap-2 px-3 py-1.5 ml-1 text-sm font-medium border rounded-full text-sky-500 border-border hover:bg-sky-500/10 hover:text-sky-400 whitespace-nowrap"
          >
            <CircleUserRound size={18} />
            <span>Sign in</span>
          </Link>
        )}
      </div>
    </div>
  );
};

export default PageHeader;

interface PageHeaderFirstSectionProps {
  hidden?: boolean;
}

export function PageHeaderFirstSection({
  hidden = false,
}: PageHeaderFirstSectionProps) {
  const { toggle } = useSidebarContext();

  return (
    <div
      className={`gap-4 items-center flex-shrink-0 ${
        hidden ? "hidden" : "flex"
      }`}
    >
      <Button variant="ghost" size="icon" onClick={toggle}>
        <Menu size={20} />
      </Button>
      <Link to="/" className="flex items-center gap-1.5 select-none">
        <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-xs sm:text-sm font-extrabold tracking-tight text-white bg-[var(--brand,#0ea5e9)] rounded-md leading-none">
          VC
        </span>
        <span className="text-base sm:text-xl font-bold tracking-tight text-foreground leading-none">
          VideoCave
        </span>
      </Link>
    </div>
  );
}
