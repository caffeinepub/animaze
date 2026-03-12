import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useSearch } from "@tanstack/react-router";
import { Search, Tv } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import type { Video } from "../backend";
import { VideoCard } from "../components/VideoCard";
import { useListVideos } from "../hooks/useQueries";
import { parseVideoMeta } from "../utils/videoMeta";

const SKELETON_KEYS = [
  "bsk-1",
  "bsk-2",
  "bsk-3",
  "bsk-4",
  "bsk-5",
  "bsk-6",
  "bsk-7",
  "bsk-8",
  "bsk-9",
  "bsk-10",
];

/** Group videos that share the same genre into a "series" keyed by genre. */
function groupBySeries(videos: Video[]): Record<string, Video[]> {
  return videos.reduce<Record<string, Video[]>>((acc, v) => {
    if (!acc[v.genre]) acc[v.genre] = [];
    acc[v.genre].push(v);
    return acc;
  }, {});
}

export function BrowsePage() {
  const search = useSearch({ from: "/browse" });
  const initialGenre = (search as { genre?: string }).genre ?? "All";
  const [activeGenre, setActiveGenre] = useState(initialGenre);
  const [query, setQuery] = useState("");

  const { data: videos = [], isLoading } = useListVideos();

  const genres = ["All", ...Array.from(new Set(videos.map((v) => v.genre)))];

  const filtered = videos.filter((v) => {
    const matchesGenre = activeGenre === "All" || v.genre === activeGenre;
    const matchesSearch =
      !query || v.title.toLowerCase().includes(query.toLowerCase());
    return matchesGenre && matchesSearch;
  });

  // When a specific genre is selected and it has multiple seasons, group by series
  const seriesMap = activeGenre !== "All" ? groupBySeries(filtered) : null;

  // For series view: group the single genre's videos by season
  const seasonMap =
    seriesMap && activeGenre !== "All"
      ? filtered.reduce<Record<number, Video[]>>((acc, v) => {
          const { season } = parseVideoMeta(v.description);
          if (!acc[season]) acc[season] = [];
          acc[season].push(v);
          return acc;
        }, {})
      : null;

  const hasMultipleSeasons =
    seasonMap != null && Object.keys(seasonMap).length > 1;

  return (
    <main className="min-h-screen bg-background pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display font-black text-3xl text-foreground mb-1">
            Browse Anime
          </h1>
          <p className="text-muted-foreground text-sm">
            Explore all available titles
          </p>
        </motion.div>

        {/* Search + Genre Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search anime..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9 bg-secondary border-border text-foreground"
              data-ocid="browse.search_input"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {genres.map((genre) => (
              <Button
                key={genre}
                variant={activeGenre === genre ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveGenre(genre)}
                data-ocid="browse.genre_tab"
                className={
                  activeGenre === genre
                    ? "bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
                    : "border-primary/30 text-primary hover:bg-primary/10 hover:border-primary"
                }
              >
                {genre}
              </Button>
            ))}
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
            data-ocid="browse.loading_state"
          >
            {SKELETON_KEYS.map((k) => (
              <Skeleton key={k} className="aspect-video rounded-lg" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-24 text-center"
            data-ocid="browse.video.empty_state"
          >
            <Tv className="w-16 h-16 text-primary/20 mb-4" />
            <h3 className="font-display text-xl font-bold text-foreground mb-2">
              No Anime Found
            </h3>
            <p className="text-muted-foreground text-sm">
              {videos.length === 0
                ? "Admin hasn't uploaded any videos yet."
                : "Try a different search or genre filter."}
            </p>
          </div>
        ) : hasMultipleSeasons && seasonMap ? (
          // Series view: grouped by season
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-10"
          >
            {Object.entries(seasonMap)
              .sort(([a], [b]) => Number(a) - Number(b))
              .map(([seasonNum, eps]) => (
                <div key={seasonNum}>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display font-bold text-lg text-foreground flex items-center gap-2">
                      <span className="w-1 h-5 bg-primary rounded-full inline-block" />
                      {activeGenre} — Season {seasonNum}
                    </h2>
                    <Badge className="bg-primary/20 text-primary border-primary/30">
                      {eps.length} ep{eps.length !== 1 ? "s" : ""}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {eps
                      .sort(
                        (a, b) =>
                          Number(a.episodeNumber) - Number(b.episodeNumber),
                      )
                      .map((video, i) => (
                        <motion.div
                          key={video.id}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.03 }}
                          data-ocid={`browse.video.item.${i + 1}`}
                        >
                          <VideoCard video={video} index={i + 1} />
                        </motion.div>
                      ))}
                  </div>
                </div>
              ))}
          </motion.div>
        ) : (
          // Flat grid view
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
          >
            {filtered.map((video, i) => (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
                data-ocid={`browse.video.item.${i + 1}`}
              >
                <VideoCard video={video} index={i + 1} />
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </main>
  );
}
