import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  Captions,
  Edit2,
  Film,
  ImageIcon,
  Loader2,
  ShieldOff,
  Trash2,
  Upload,
  Video as VideoIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ExternalBlob } from "../backend";
import type { Video } from "../backend";
import {
  useCreateVideo,
  useDeleteVideo,
  useIsAdmin,
  useListVideos,
  useUpdateVideo,
} from "../hooks/useQueries";
import { encodeVideoMeta, parseVideoMeta } from "../utils/videoMeta";

interface UploadFormState {
  title: string;
  description: string;
  genre: string;
  episodeNumber: string;
  season: string;
  thumbnailFile: File | null;
  videoFile: File | null;
  subtitleFile: File | null;
}

const emptyForm: UploadFormState = {
  title: "",
  description: "",
  genre: "",
  episodeNumber: "1",
  season: "1",
  thumbnailFile: null,
  videoFile: null,
  subtitleFile: null,
};

const LOADING_SKELETON_KEYS = ["lsk-1", "lsk-2", "lsk-3"];

export function AdminPage() {
  const { data: isAdmin, isLoading: adminLoading } = useIsAdmin();
  const { data: videos = [], isLoading: videosLoading } = useListVideos();
  const { mutateAsync: createVideo } = useCreateVideo();
  const { mutateAsync: updateVideo } = useUpdateVideo();
  const { mutateAsync: deleteVideo } = useDeleteVideo();

  const [form, setForm] = useState<UploadFormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [thumbProgress, setThumbProgress] = useState(0);
  const [videoProgress, setVideoProgress] = useState(0);
  const [subtitleProgress, setSubtitleProgress] = useState(0);

  const thumbRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const subtitleRef = useRef<HTMLInputElement>(null);

  const updateField = (
    field: keyof UploadFormState,
    value: string | File | null,
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleEdit = (video: Video) => {
    setEditingId(video.id);
    const meta = parseVideoMeta(video.description);
    setForm({
      title: video.title,
      description: meta.description,
      genre: video.genre,
      episodeNumber: video.episodeNumber.toString(),
      season: meta.season.toString(),
      thumbnailFile: null,
      videoFile: null,
      subtitleFile: null,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(emptyForm);
    setThumbProgress(0);
    setVideoProgress(0);
    setSubtitleProgress(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.genre.trim()) {
      toast.error("Title and genre are required");
      return;
    }
    if (!editingId && (!form.thumbnailFile || !form.videoFile)) {
      toast.error("Thumbnail and video file are required for new uploads");
      return;
    }

    setUploading(true);
    setThumbProgress(0);
    setVideoProgress(0);
    setSubtitleProgress(0);

    try {
      let thumbnailBlob: ExternalBlob;
      let videoBlob: ExternalBlob;

      if (form.thumbnailFile) {
        const thumbBytes = new Uint8Array(
          await form.thumbnailFile.arrayBuffer(),
        );
        thumbnailBlob = ExternalBlob.fromBytes(thumbBytes).withUploadProgress(
          (pct) => setThumbProgress(Math.round(pct)),
        );
      } else {
        const existingVideo = videos.find((v) => v.id === editingId);
        if (!existingVideo) throw new Error("Video not found");
        thumbnailBlob = existingVideo.thumbnail;
      }

      if (form.videoFile) {
        const videoBytes = new Uint8Array(await form.videoFile.arrayBuffer());
        videoBlob = ExternalBlob.fromBytes(videoBytes).withUploadProgress(
          (pct) => setVideoProgress(Math.round(pct)),
        );
      } else {
        const existingVideo = videos.find((v) => v.id === editingId);
        if (!existingVideo) throw new Error("Video not found");
        videoBlob = existingVideo.video;
      }

      // Handle optional subtitle upload
      let subtitleUrl: string | null = null;
      if (form.subtitleFile) {
        const subBytes = new Uint8Array(await form.subtitleFile.arrayBuffer());
        const subBlob = ExternalBlob.fromBytes(subBytes).withUploadProgress(
          (pct) => setSubtitleProgress(Math.round(pct)),
        );
        // The URL will be resolved when the blob is uploaded via createVideo/updateVideo
        // We store it as the direct URL from the blob after upload
        subtitleUrl = subBlob.getDirectURL();
      } else if (editingId) {
        // Preserve existing subtitle if editing without uploading new one
        const existingVideo = videos.find((v) => v.id === editingId);
        if (existingVideo) {
          const existingMeta = parseVideoMeta(existingVideo.description);
          subtitleUrl = existingMeta.subtitleUrl;
        }
      }

      const season = Number.parseInt(form.season) || 1;
      const encodedDescription = encodeVideoMeta(
        season,
        subtitleUrl,
        form.description,
      );
      const episodeNumber = BigInt(Number.parseInt(form.episodeNumber) || 1);

      if (editingId) {
        await updateVideo({
          id: editingId,
          title: form.title,
          description: encodedDescription,
          genre: form.genre,
          episodeNumber,
          thumbnail: thumbnailBlob,
          video: videoBlob,
        });
        toast.success("Video updated successfully!");
      } else {
        const id = crypto.randomUUID();
        await createVideo({
          id,
          title: form.title,
          description: encodedDescription,
          genre: form.genre,
          episodeNumber,
          thumbnail: thumbnailBlob,
          video: videoBlob,
        });
        toast.success("Video uploaded successfully!");
      }

      handleCancel();
    } catch (err) {
      console.error(err);
      toast.error("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteVideo(id);
      toast.success("Video deleted");
    } catch {
      toast.error("Failed to delete video");
    }
  };

  if (adminLoading) {
    return (
      <main
        className="min-h-screen bg-background pt-20 flex items-center justify-center"
        data-ocid="admin.loading_state"
      >
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-center">
          <ShieldOff className="w-16 h-16 text-primary/30 mx-auto mb-4" />
          <h2 className="font-display text-2xl font-bold text-foreground mb-2">
            Access Denied
          </h2>
          <p className="text-muted-foreground">
            You need admin privileges to access this page.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background pt-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display font-black text-3xl text-foreground mb-1">
            Admin Dashboard
          </h1>
          <p className="text-muted-foreground text-sm">
            Upload and manage anime videos
          </p>
        </motion.div>

        {/* Upload / Edit Form */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-card border border-border rounded-xl p-6 mb-10"
        >
          <h2 className="font-display font-bold text-xl text-foreground mb-6 flex items-center gap-2">
            <Upload className="w-5 h-5 text-primary" />
            {editingId ? "Edit Video" : "Upload New Anime"}
          </h2>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 gap-6"
          >
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title" className="text-foreground font-medium">
                Title *
              </Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="e.g. Naruto Shippuden"
                className="bg-secondary border-border text-foreground"
                data-ocid="admin.title_input"
                required
              />
            </div>

            {/* Genre */}
            <div className="space-y-2">
              <Label htmlFor="genre" className="text-foreground font-medium">
                Genre *
              </Label>
              <Input
                id="genre"
                value={form.genre}
                onChange={(e) => updateField("genre", e.target.value)}
                placeholder="e.g. Action, Romance, Fantasy"
                className="bg-secondary border-border text-foreground"
                data-ocid="admin.genre_input"
                required
              />
            </div>

            {/* Season */}
            <div className="space-y-2">
              <Label htmlFor="season" className="text-foreground font-medium">
                Season Number
              </Label>
              <Input
                id="season"
                type="number"
                min="1"
                value={form.season}
                onChange={(e) => updateField("season", e.target.value)}
                className="bg-secondary border-border text-foreground"
                data-ocid="admin.season_input"
              />
            </div>

            {/* Episode */}
            <div className="space-y-2">
              <Label htmlFor="episode" className="text-foreground font-medium">
                Episode Number
              </Label>
              <Input
                id="episode"
                type="number"
                min="1"
                value={form.episodeNumber}
                onChange={(e) => updateField("episodeNumber", e.target.value)}
                className="bg-secondary border-border text-foreground"
                data-ocid="admin.episode_input"
              />
            </div>

            {/* Description */}
            <div className="space-y-2 sm:col-span-2">
              <Label
                htmlFor="description"
                className="text-foreground font-medium"
              >
                Description
              </Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Brief synopsis of the episode..."
                className="bg-secondary border-border text-foreground resize-none"
                rows={3}
                data-ocid="admin.description_input"
              />
            </div>

            {/* Thumbnail Upload */}
            <div className="space-y-2">
              <Label className="text-foreground font-medium">
                Thumbnail Image {!editingId && "*"}
              </Label>
              <button
                type="button"
                onClick={() => thumbRef.current?.click()}
                className="w-full border-2 border-dashed border-primary/30 hover:border-primary rounded-lg p-4 cursor-pointer transition-colors text-center"
                data-ocid="admin.thumbnail_upload"
              >
                <ImageIcon className="w-8 h-8 text-primary/50 mx-auto mb-1" />
                <p className="text-sm text-muted-foreground">
                  {form.thumbnailFile
                    ? form.thumbnailFile.name
                    : "Click to upload thumbnail"}
                </p>
                <input
                  ref={thumbRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    updateField("thumbnailFile", e.target.files?.[0] ?? null)
                  }
                />
              </button>
              {thumbProgress > 0 && thumbProgress < 100 && (
                <Progress value={thumbProgress} className="h-1.5" />
              )}
            </div>

            {/* Video Upload */}
            <div className="space-y-2">
              <Label className="text-foreground font-medium">
                Video File {!editingId && "*"}
              </Label>
              <button
                type="button"
                onClick={() => videoRef.current?.click()}
                className="w-full border-2 border-dashed border-primary/30 hover:border-primary rounded-lg p-4 cursor-pointer transition-colors text-center"
                data-ocid="admin.video_upload"
              >
                <VideoIcon className="w-8 h-8 text-primary/50 mx-auto mb-1" />
                <p className="text-sm text-muted-foreground">
                  {form.videoFile
                    ? form.videoFile.name
                    : "Click to upload video"}
                </p>
                <input
                  ref={videoRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) =>
                    updateField("videoFile", e.target.files?.[0] ?? null)
                  }
                />
              </button>
              {videoProgress > 0 && videoProgress < 100 && (
                <Progress value={videoProgress} className="h-1.5" />
              )}
            </div>

            {/* Subtitle Upload */}
            <div className="space-y-2 sm:col-span-2">
              <Label className="text-foreground font-medium flex items-center gap-1.5">
                <Captions className="w-4 h-4 text-primary" />
                Subtitle File (SRT/VTT) —{" "}
                <span className="text-muted-foreground font-normal">
                  optional
                </span>
              </Label>
              <button
                type="button"
                onClick={() => subtitleRef.current?.click()}
                className="w-full border-2 border-dashed border-primary/20 hover:border-primary/60 rounded-lg p-3 cursor-pointer transition-colors text-center"
                data-ocid="admin.subtitle_upload"
              >
                <Captions className="w-6 h-6 text-primary/40 mx-auto mb-1" />
                <p className="text-sm text-muted-foreground">
                  {form.subtitleFile
                    ? form.subtitleFile.name
                    : "Click to upload .srt or .vtt subtitle file"}
                </p>
                <input
                  ref={subtitleRef}
                  type="file"
                  accept=".srt,.vtt"
                  className="hidden"
                  onChange={(e) =>
                    updateField("subtitleFile", e.target.files?.[0] ?? null)
                  }
                />
              </button>
              {subtitleProgress > 0 && subtitleProgress < 100 && (
                <Progress value={subtitleProgress} className="h-1.5" />
              )}
            </div>

            {/* Actions */}
            <div className="sm:col-span-2 flex gap-3 justify-end">
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  className="border-border text-foreground"
                  data-ocid="admin.cancel_button"
                >
                  Cancel
                </Button>
              )}
              <Button
                type="submit"
                disabled={uploading}
                className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold gap-2 min-w-[140px]"
                data-ocid="admin.submit_button"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    {editingId ? "Update Video" : "Upload Anime"}
                  </>
                )}
              </Button>
            </div>
          </form>
        </motion.div>

        <Separator className="mb-8 bg-border" />

        {/* Video List */}
        <div>
          <h2 className="font-display font-bold text-xl text-foreground mb-4 flex items-center gap-2">
            <Film className="w-5 h-5 text-primary" />
            Uploaded Videos
            <Badge className="bg-primary/20 text-primary border-0 ml-1">
              {videos.length}
            </Badge>
          </h2>

          {videosLoading ? (
            <div className="space-y-3" data-ocid="admin.loading_state">
              {LOADING_SKELETON_KEYS.map((k) => (
                <div
                  key={k}
                  className="bg-card border border-border rounded-lg p-4 flex gap-4"
                >
                  <div className="w-24 h-16 bg-secondary rounded animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-secondary rounded w-1/2 animate-pulse" />
                    <div className="h-3 bg-secondary rounded w-1/3 animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : videos.length === 0 ? (
            <div
              className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-xl"
              data-ocid="admin.video.empty_state"
            >
              <Film className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No videos uploaded yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {videos.map((video, i) => {
                const meta = parseVideoMeta(video.description);
                return (
                  <motion.div
                    key={video.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-card border border-border rounded-lg p-4 flex gap-4 items-center"
                    data-ocid={`admin.video.item.${i + 1}`}
                  >
                    <div className="w-24 h-16 flex-none rounded overflow-hidden bg-secondary">
                      <img
                        src={video.thumbnail.getDirectURL()}
                        alt={video.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display font-semibold text-foreground text-sm truncate">
                        {video.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge
                          variant="outline"
                          className="border-primary/30 text-primary text-xs py-0"
                        >
                          {video.genre}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          S{meta.season} · EP {video.episodeNumber.toString()}
                        </span>
                        {meta.subtitleUrl && (
                          <Badge className="bg-primary/10 text-primary border-primary/20 text-xs py-0 gap-1">
                            <Captions className="w-2.5 h-2.5" /> CC
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 flex-none">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleEdit(video)}
                        className="border-primary/30 text-primary hover:bg-primary/10 w-8 h-8"
                        data-ocid={`admin.video.edit_button.${i + 1}`}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            className="border-destructive/30 text-destructive hover:bg-destructive/10 w-8 h-8"
                            data-ocid={`admin.video.delete_button.${i + 1}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="bg-card border-border">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="font-display text-foreground">
                              Delete Video?
                            </AlertDialogTitle>
                            <AlertDialogDescription className="text-muted-foreground">
                              This will permanently delete &ldquo;{video.title}
                              &rdquo;.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel
                              className="border-border text-foreground"
                              data-ocid="admin.video.cancel_button"
                            >
                              Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(video.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              data-ocid={`admin.video.confirm_button.${i + 1}`}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
