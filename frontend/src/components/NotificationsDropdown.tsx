import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "./Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useDeleteNotificationMutation,
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/slices/notificationsApiSlice";
import { formatTimeAgo } from "@/utils/formatTimeAgo";

interface NotificationItem {
  _id: string;
  type: "like" | "comment" | "reply" | "subscription";
  message: string;
  isRead: boolean;
  createdAt: string;
  sender?: {
    fullName: string;
    userName: string;
    avatar: string;
  };
  video?: {
    _id: string;
    title: string;
    thumbnail: string;
  };
}

const NotificationsDropdown = () => {
  const navigate = useNavigate();
  const { data } = useGetNotificationsQuery({ page: 1, limit: 20 });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] =
    useMarkAllNotificationsReadMutation();
  const [deleteNotification] = useDeleteNotificationMutation();

  const notifications: NotificationItem[] = data?.data?.notifications ?? [];
  const unreadCount: number = data?.data?.unreadCount ?? 0;

  const handleNotificationClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      markRead(item._id).catch(() => {});
    }
    if (item.video?._id) {
      navigate(`/watch?v=${item.video._id}`);
    } else if (item.sender?.userName) {
      navigate(`/user/${item.sender.userName}`);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Notifications"
          className="relative"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-600 rounded-full leading-none">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 sm:w-96 p-0">
        <div className="flex items-center justify-between px-3 py-2">
          <DropdownMenuLabel className="p-0 text-sm font-semibold">
            Notifications
          </DropdownMenuLabel>
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={isMarkingAll}
              onClick={() => markAllRead(undefined)}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-500 hover:text-sky-400 disabled:opacity-50"
            >
              <CheckCheck size={14} />
              Mark all read
            </button>
          )}
        </div>
        <DropdownMenuSeparator className="m-0" />

        {notifications.length === 0 ? (
          <div className="px-4 py-8 text-sm text-center text-muted-foreground">
            No new notifications
          </div>
        ) : (
          <div className="max-h-96 overflow-y-auto divide-y divide-border">
            {notifications.map((item) => (
              <div
                key={item._id}
                className={`group flex items-start gap-2.5 px-3 py-2.5 cursor-pointer transition-colors hover:bg-accent/50 ${
                  !item.isRead ? "bg-sky-500/5" : ""
                }`}
                onClick={() => handleNotificationClick(item)}
              >
                <div className="relative shrink-0 mt-0.5">
                  {item.sender?.avatar ? (
                    <img
                      src={item.sender.avatar}
                      alt={item.sender.fullName}
                      className="size-9 rounded-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="size-9 rounded-full bg-muted" />
                  )}
                  {!item.isRead && (
                    <span className="absolute -left-1 top-1/2 -translate-y-1/2 size-1.5 rounded-full bg-sky-500" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-xs leading-snug text-foreground line-clamp-2">
                    {item.message}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {formatTimeAgo(new Date(item.createdAt))}
                  </p>
                </div>

                {item.video?.thumbnail && (
                  <img
                    src={item.video.thumbnail}
                    alt=""
                    className="w-14 h-9 rounded object-cover shrink-0"
                    loading="lazy"
                  />
                )}

                <button
                  type="button"
                  aria-label="Delete notification"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteNotification(item._id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-opacity"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default NotificationsDropdown;
