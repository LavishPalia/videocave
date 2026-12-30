import { Link } from "react-router-dom";
import { ThumbsUp } from "lucide-react";
import { useGetFeedTweetsQuery } from "@/slices/tweetsApiSlice";
import { formatTimeAgo } from "@/utils/formatTimeAgo";

interface FeedTweet {
  _id: string;
  content: string;
  image?: string;
  type?: string;
  likesCount?: number;
  createdAt: string;
  owner?: {
    fullName: string;
    userName: string;
    avatar: string;
  };
}

const FeedCommunityPosts = () => {
  const { data, isLoading } = useGetFeedTweetsQuery(6);
  const tweets: FeedTweet[] = data?.data?.tweets ?? [];

  if (isLoading || tweets.length === 0) return null;

  return (
    <section className="my-6">
      <h2 className="mb-3 text-lg font-semibold text-foreground">
        Latest posts
      </h2>
      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hidden">
        {tweets.map((post) => (
          <Link
            key={post._id}
            to={
              post.owner?.userName
                ? `/user/${post.owner.userName}`
                : "/"
            }
            className="flex flex-col justify-between min-w-[280px] max-w-[320px] shrink-0 p-4 rounded-xl border border-border bg-card hover:bg-accent/40 transition-colors"
          >
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                {post.owner?.avatar && (
                  <img
                    src={post.owner.avatar}
                    alt={post.owner.fullName}
                    className="size-8 rounded-full object-cover shrink-0"
                    loading="lazy"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate text-foreground">
                    {post.owner?.fullName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatTimeAgo(new Date(post.createdAt))}
                  </p>
                </div>
              </div>

              <p className="text-sm text-foreground line-clamp-3 whitespace-pre-line">
                {post.content}
              </p>

              {post.image && (
                <img
                  src={post.image}
                  alt="Community post"
                  className="mt-3 w-full h-36 object-cover rounded-lg"
                  loading="lazy"
                />
              )}
            </div>

            <div className="flex items-center gap-1.5 mt-3 text-xs text-muted-foreground">
              <ThumbsUp size={14} />
              <span>{post.likesCount ?? 0}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default FeedCommunityPosts;
