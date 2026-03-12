import { Heart } from "lucide-react";

export function Footer() {
  const year = new Date().getFullYear();
  const hostname = encodeURIComponent(window.location.hostname);

  return (
    <footer className="border-t border-border bg-background py-8 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <img
            src="/assets/generated/animaze-logo-v2-transparent.dim_220x60.png"
            alt="Animaze"
            className="h-7 w-auto object-contain opacity-80"
          />
        </div>
        <p className="text-muted-foreground text-xs text-center sm:text-right max-w-sm">
          Animaze does not own any rights to the anime content displayed. All
          content is sourced through third-party applications.
        </p>
        <p className="text-muted-foreground text-sm flex items-center gap-1">
          &copy; {year}. Built with{" "}
          <Heart className="w-3.5 h-3.5 text-primary inline" /> using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${hostname}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            caffeine.ai
          </a>
        </p>
      </div>
    </footer>
  );
}
