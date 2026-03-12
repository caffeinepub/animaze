import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Play, Tv } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import type { Video } from "../backend";
import { VideoCard } from "../components/VideoCard";
import { useListVideos } from "../hooks/useQueries";

const GENRE_SKELETON_KEYS = ["genre-sk-1", "genre-sk-2"];
const VIDEO_SKELETON_KEYS = ["v-sk-1", "v-sk-2", "v-sk-3", "v-sk-4", "v-sk-5"];

export function HomePage() {
  const { data: videos = [], isLoading } = useListVideos();
  const [featuredIndex, setFeaturedIndex] = useState(0);

  const featured = videos[featuredIndex] ?? null;

  useEffect(() => {
    if (videos.length <= 1) return;
    const interval = setInterval(() => {
      setFeaturedIndex((i) => (i + 1) % videos.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [videos.length]);

  // Group videos by genre
  const genreMap = videos.reduce<Record<string, Video[]>>((acc, v) => {
    if (!acc[v.genre]) acc[v.genre] = [];
    acc[v.genre].push(v);
    return acc;
  }, {});

  return (
    <main className="min-h-screen bg-background">
      {/* Hero Section */}
      <section
        data-ocid="home.hero_section"
        className="relative h-[70vh] min-h-[400px] overflow-hidden"
      >
        {isLoading ? (
          <div className="w-full h-full">
            <Skeleton
              className="w-full h-full"
              data-ocid="home.loading_state"
            />
          </div>
        ) : featured ? (
          <>
            <motion.div
              key={featured.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8 }}
              className="absolute inset-0"
            >
              <img
                src={featured.thumbnail.getDirectURL()}
                alt={featured.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 hero-gradient" />
            </motion.div>
            <div className="absolute bottom-0 left-0 right-0 p-8 sm:p-12 md:p-16 max-w-3xl">
              <motion.div
                key={`meta-${featured.id}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <Badge className="bg-primary text-primary-foreground border-0 font-semibold">
                    {featured.genre}
                  </Badge>
                  <span className="text-white/70 text-sm">
                    Episode {featured.episodeNumber.toString()}
                  </span>
                </div>
                <h1 className="font-display font-black text-3xl sm:text-4xl md:text-5xl text-white mb-3 leading-tight yellow-glow-text">
                  {featured.title}
                </h1>
                <p className="text-white/70 text-sm sm:text-base line-clamp-2 mb-6 max-w-xl">
                  {featured.description}
                </p>
                <div className="flex items-center gap-3">
                  <Link to="/video/$id" params={{ id: featured.id }}>
                    <Button className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold gap-2 px-6">
                      <Play className="w-4 h-4 fill-current" />
                      Watch Now
                    </Button>
                  </Link>
                  {videos.length > 1 && (
                    <div className="flex gap-1 ml-4">
                      {videos.slice(0, 5).map((v, i) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setFeaturedIndex(i)}
                          aria-label={`Show ${v.title}`}
                          className={`h-2 rounded-full transition-all ${
                            i === featuredIndex
                              ? "bg-primary w-6"
                              : "bg-white/40 hover:bg-white/70 w-2"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <Tv className="w-20 h-20 text-primary/30 mb-4" />
            <h2 className="font-display text-2xl font-bold text-foreground mb-2">
              No Anime Yet
            </h2>
            <p className="text-muted-foreground">
              Admin can upload videos to get started.
            </p>
          </div>
        )}
      </section>

      {/* Video Rows by Genre */}
      <div
        className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10"
        data-ocid="home.video_row"
      >
        {isLoading ? (
          GENRE_SKELETON_KEYS.map((gk) => (
            <div key={gk} className="space-y-4">
              <Skeleton className="h-7 w-40" />
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {VIDEO_SKELETON_KEYS.map((vk) => (
                  <Skeleton key={vk} className="aspect-video rounded-lg" />
                ))}
              </div>
            </div>
          ))
        ) : Object.keys(genreMap).length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-20 text-center"
            data-ocid="home.empty_state"
          >
            <Tv className="w-16 h-16 text-primary/20 mb-4" />
            <h3 className="font-display text-xl font-bold text-foreground mb-2">
              No Anime Available
            </h3>
            <p className="text-muted-foreground text-sm">
              The admin hasn&apos;t uploaded any videos yet. Check back soon!
            </p>
          </div>
        ) : (
          Object.entries(genreMap).map(([genre, genreVideos]) => (
            <motion.section
              key={genre}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-bold text-xl text-foreground flex items-center gap-2">
                  <span className="w-1 h-6 bg-primary rounded-full inline-block" />
                  {genre}
                </h2>
                <Link to="/browse" search={{ genre }}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-primary hover:text-primary/80 gap-1 text-xs"
                  >
                    See all <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
              <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
                {genreVideos.map((video, i) => (
                  <div key={video.id} className="flex-none w-48 sm:w-56">
                    <VideoCard video={video} index={i + 1} />
                  </div>
                ))}
              </div>
            </motion.section>
          ))
        )}
      </div>
    </main>
  );
}
