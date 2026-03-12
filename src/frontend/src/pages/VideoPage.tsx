import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Link, useParams } from "@tanstack/react-router";
import {
  Captions,
  Film,
  Layers,
  Loader2,
  MessageSquare,
  Play,
  Trash2,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useDeleteComment,
  useGetCallerProfile,
  useGetVideo,
  useIsAdmin,
  useListComments,
  useListVideosByGenre,
  usePostComment,
} from "../hooks/useQueries";
import { parseVideoMeta } from "../utils/videoMeta";

function formatTime(ns: bigint): string {
  const ms = Number(ns / 1_000_000n);
  const date = new Date(ms);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const SKELETON_KEYS = ["sk-a", "sk-b", "sk-c"];

export function VideoPage() {
  const { id } = useParams({ from: "/video/$id" });
  const { identity, loginStatus } = useInternetIdentity();
  const isLoggedIn = loginStatus === "success" && !!identity;

  const { data: video, isLoading: videoLoading } = useGetVideo(id);
  const { data: comments = [], isLoading: commentsLoading } =
    useListComments(id);
  const { data: isAdmin } = useIsAdmin();
  const { data: profile } = useGetCallerProfile();

  const { mutateAsync: postComment, isPending: posting } = usePostComment(id);
  const { mutateAsync: deleteComment, isPending: deleting } =
    useDeleteComment(id);

  const [commentText, setCommentText] = useState("");

  // Parse metadata from current video description
  const meta = video ? parseVideoMeta(video.description) : null;

  // Fetch sibling videos (same genre = same series)
  const { data: seriesVideos = [] } = useListVideosByGenre(video?.genre ?? "");

  // Group sibling videos by season
  const seasonMap = seriesVideos.reduce<Record<number, typeof seriesVideos>>(
    (acc, v) => {
      const { season } = parseVideoMeta(v.description);
      if (!acc[season]) acc[season] = [];
      acc[season].push(v);
      return acc;
    },
    {},
  );

  const seasons = Object.keys(seasonMap)
    .map(Number)
    .sort((a, b) => a - b);

  const defaultSeasonTab =
    meta?.season != null
      ? String(meta.season)
      : (seasons[0]?.toString() ?? "1");

  const handlePost = async () => {
    if (!commentText.trim()) return;
    if (!isLoggedIn) {
      toast.error("Please login to comment");
      return;
    }
    const authorName =
      profile?.name ??
      identity?.getPrincipal().toString().slice(0, 8) ??
      "Anon";
    try {
      await postComment({ authorName, text: commentText.trim() });
      setCommentText("");
      toast.success("Comment posted!");
    } catch {
      toast.error("Failed to post comment");
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await deleteComment(commentId);
      toast.success("Comment deleted");
    } catch {
      toast.error("Failed to delete comment");
    }
  };

  if (videoLoading) {
    return (
      <main className="min-h-screen bg-background pt-16">
        <div
          className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-4"
          data-ocid="video.loading_state"
        >
          <Skeleton className="w-full aspect-video rounded-xl" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      </main>
    );
  }

  if (!video) {
    return (
      <main
        className="min-h-screen bg-background pt-16 flex items-center justify-center"
        data-ocid="video.error_state"
      >
        <div className="text-center">
          <Film className="w-16 h-16 text-primary/30 mx-auto mb-4" />
          <h2 className="font-display text-2xl font-bold text-foreground">
            Video Not Found
          </h2>
        </div>
      </main>
    );
  }

  const myPrincipal = identity?.getPrincipal().toString();

  return (
    <main className="min-h-screen bg-background pt-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {/* Video Player */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="relative rounded-xl overflow-hidden bg-black yellow-glow">
            {/* biome-ignore lint/a11y/useMediaCaption: track is provided when subtitle URL is available */}
            <video
              src={video.video.getDirectURL()}
              controls
              className="w-full aspect-video"
              data-ocid="video.player"
              preload="metadata"
            >
              {meta?.subtitleUrl && (
                <track
                  kind="subtitles"
                  src={meta.subtitleUrl}
                  srcLang="en"
                  label="Subtitles"
                  default
                />
              )}
            </video>
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-start gap-2 mb-2">
              <Badge className="bg-primary text-primary-foreground border-0 font-semibold">
                {video.genre}
              </Badge>
              {meta && (
                <Badge
                  variant="outline"
                  className="border-primary/40 text-primary"
                >
                  Season {meta.season}
                </Badge>
              )}
              <Badge
                variant="outline"
                className="border-primary/40 text-primary"
              >
                Episode {video.episodeNumber.toString()}
              </Badge>
              {meta?.subtitleUrl && (
                <Badge
                  className="bg-primary/15 text-primary border-primary/30 gap-1"
                  data-ocid="video.cc_badge"
                >
                  <Captions className="w-3 h-3" />
                  CC
                </Badge>
              )}
            </div>
            <h1 className="font-display font-black text-2xl sm:text-3xl text-foreground mb-2">
              {video.title}
            </h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {meta?.description ?? video.description}
            </p>
          </div>
        </motion.div>

        {/* Episodes Section */}
        {seasons.length > 0 && (
          <>
            <Separator className="my-6 bg-border" />
            <motion.section
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
            >
              <h2 className="font-display font-bold text-xl text-foreground mb-4 flex items-center gap-2">
                <Layers className="w-5 h-5 text-primary" />
                Episodes
              </h2>
              <Tabs defaultValue={defaultSeasonTab}>
                <TabsList className="bg-secondary border border-border mb-4">
                  {seasons.map((s, si) => (
                    <TabsTrigger
                      key={s}
                      value={String(s)}
                      className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-semibold"
                      data-ocid={`video.season_tab.${si + 1}`}
                    >
                      Season {s}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {seasons.map((s) => {
                  const eps = (seasonMap[s] ?? []).sort(
                    (a, b) => Number(a.episodeNumber) - Number(b.episodeNumber),
                  );
                  return (
                    <TabsContent key={s} value={String(s)}>
                      <div className="space-y-2">
                        {eps.map((ep, ei) => {
                          const isCurrentEp = ep.id === id;
                          return (
                            <Link
                              key={ep.id}
                              to="/video/$id"
                              params={{ id: ep.id }}
                              data-ocid={`video.episode.item.${ei + 1}`}
                            >
                              <motion.div
                                whileHover={{ x: 4 }}
                                className={`flex gap-3 items-center p-3 rounded-lg transition-colors ${
                                  isCurrentEp
                                    ? "bg-primary/15 border border-primary/40"
                                    : "bg-card border border-border hover:border-primary/30 hover:bg-secondary"
                                }`}
                              >
                                <div className="relative flex-none w-20 h-12 rounded overflow-hidden bg-secondary">
                                  <img
                                    src={ep.thumbnail.getDirectURL()}
                                    alt={ep.title}
                                    className="w-full h-full object-cover"
                                  />
                                  {isCurrentEp && (
                                    <div className="absolute inset-0 bg-primary/30 flex items-center justify-center">
                                      <Play className="w-4 h-4 text-primary fill-current" />
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p
                                    className={`font-display font-semibold text-sm truncate ${
                                      isCurrentEp
                                        ? "text-primary"
                                        : "text-foreground"
                                    }`}
                                  >
                                    {ep.title}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    Episode {ep.episodeNumber.toString()}
                                  </p>
                                </div>
                                {isCurrentEp && (
                                  <Badge className="bg-primary text-primary-foreground border-0 text-xs flex-none">
                                    Now Playing
                                  </Badge>
                                )}
                              </motion.div>
                            </Link>
                          );
                        })}
                      </div>
                    </TabsContent>
                  );
                })}
              </Tabs>
            </motion.section>
          </>
        )}

        <Separator className="my-6 bg-border" />

        {/* Comments Section */}
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="font-display font-bold text-xl text-foreground mb-4 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            Comments
            <span className="text-muted-foreground text-sm font-normal">
              ({comments.length})
            </span>
          </h2>

          {/* Comment Input */}
          {isLoggedIn ? (
            <div className="flex gap-3 mb-6">
              <Avatar className="w-9 h-9 flex-none bg-primary/20 border border-primary/30">
                <AvatarFallback className="bg-primary/20 text-primary font-bold text-xs">
                  {(profile?.name ?? "A")[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-2">
                <Textarea
                  placeholder="Add a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="bg-secondary border-border text-foreground resize-none min-h-[80px] focus:ring-primary focus:border-primary"
                  data-ocid="video.comment_input"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCommentText("")}
                    className="text-muted-foreground"
                    data-ocid="video.comment.cancel_button"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    disabled={posting || !commentText.trim()}
                    onClick={handlePost}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
                    data-ocid="video.comment.submit_button"
                  >
                    {posting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                    ) : null}
                    Comment
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-secondary/40 rounded-lg p-4 mb-6 text-center text-sm text-muted-foreground border border-border">
              <span>Login to leave a comment</span>
            </div>
          )}

          {/* Comment List */}
          {commentsLoading ? (
            <div className="space-y-4" data-ocid="video.comment.loading_state">
              {SKELETON_KEYS.map((k) => (
                <div key={k} className="flex gap-3">
                  <Skeleton className="w-9 h-9 rounded-full flex-none" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : comments.length === 0 ? (
            <div
              className="text-center py-10 text-muted-foreground"
              data-ocid="video.comment.empty_state"
            >
              <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No comments yet. Be the first!</p>
            </div>
          ) : (
            <div className="space-y-5">
              {comments.map((comment, i) => {
                const isOwn =
                  myPrincipal && comment.author.toString() === myPrincipal;
                return (
                  <motion.div
                    key={comment.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex gap-3 group"
                    data-ocid={`video.comment.item.${i + 1}`}
                  >
                    <Avatar className="w-9 h-9 flex-none">
                      <AvatarFallback className="bg-primary/20 text-primary font-bold text-xs">
                        {comment.authorName[0]?.toUpperCase() ?? "A"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-sm text-foreground">
                          {comment.authorName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-foreground/90 leading-relaxed">
                        {comment.text}
                      </p>
                    </div>
                    {(isOwn || isAdmin) && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(comment.id)}
                        disabled={deleting}
                        className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10 flex-none w-8 h-8"
                        data-ocid={`video.comment.delete_button.${i + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.section>
      </div>
    </main>
  );
}
