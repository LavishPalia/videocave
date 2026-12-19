import { useNavigate, useSearchParams } from "react-router-dom";
// import WatchLaterScreen from "../screens/WatchLaterScreen";
import LikedVideosScreen from "../screens/LikedVideosScreen";
import WatchLaterScreen from "../screens/WatchLaterScreen";
import SinglePlayListScreen from "./SinglePlayListScreen";
import { useEffect } from "react";
import { ListVideo } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import PageHeader from "@/components/PageHeader";
import Sidebar from "@/components/Sidebar";
import AuthGateEmptyState from "@/components/AuthGateEmptyState";

const PlayListScreen = () => {
  const [searchParams] = useSearchParams();
  const listType = searchParams.get("list")!;
  const { isLoggedIn } = useAppSelector((state) => state.auth);

  const navigate = useNavigate();

  useEffect(() => {
    if (!listType) {
      navigate("/playlists", {
        replace: true,
      });
    }
  }, [listType, navigate]);

  if (!listType) {
    return null;
  }

  if (!isLoggedIn && (listType === "LL" || listType === "WL")) {
    return (
      <div className="flex flex-col max-h-screen">
        <PageHeader />
        <div className="grid grid-cols-1 sm:grid-cols-[auto,1fr] flex-grow overflow-auto">
          <Sidebar />
          <AuthGateEmptyState
            icon={<ListVideo size={88} strokeWidth={1.25} />}
            title="Enjoy your favorite videos"
            description="Sign in to access videos that you've liked or saved."
          />
        </div>
      </div>
    );
  }

  switch (listType) {
    case "WL":
      return <WatchLaterScreen />;
    case "LL":
      return <LikedVideosScreen />;
    default:
      return <SinglePlayListScreen listId={listType} />;
  }
};

export default PlayListScreen;
