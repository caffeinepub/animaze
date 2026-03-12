import { Badge } from "@/components/ui/badge";
import { Link } from "@tanstack/react-router";
import { PlayCircle } from "lucide-react";
import type { Video } from "../backend";

interface VideoCardProps {
  video: Video;
  index?: number;
}

export function VideoCard({ video, index = 1 }: VideoCardProps) {
  return (
    <Link
      to="/video/$id"
      params={{ id: video.id }}
      data-ocid={`browse.video.item.${index}`}
    >
      <div className="relative bg-card rounded-lg overflow-hidden card-hover cursor-pointer group">
        <div className="aspect-video relative overflow-hidden">
          <img
            src={video.thumbnail.getDirectURL()}
            alt={video.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 gradient-overlay" />
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <PlayCircle className="w-14 h-14 text-primary drop-shadow-lg" />
          </div>
          <div className="absolute bottom-2 left-2 right-2 flex items-end justify-between">
            <Badge className="bg-primary/90 text-primary-foreground text-xs font-semibold border-0">
              {video.genre}
            </Badge>
            <span className="text-xs text-white/80 bg-black/50 px-1.5 py-0.5 rounded">
              EP {video.episodeNumber.toString()}
            </span>
          </div>
        </div>
        <div className="p-3">
          <h3 className="font-display font-semibold text-foreground text-sm line-clamp-2 group-hover:text-primary transition-colors">
            {video.title}
          </h3>
        </div>
      </div>
    </Link>
  );
}
