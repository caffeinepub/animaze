import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ExternalBlob } from "../backend";
import type { UserProfile, Video } from "../backend";
import { useActor } from "./useActor";

export function useListVideos() {
  const { actor, isFetching } = useActor();
  return useQuery<Video[]>({
    queryKey: ["videos"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listVideos();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetVideo(id: string) {
  const { actor, isFetching } = useActor();
  return useQuery<Video>({
    queryKey: ["video", id],
    queryFn: async () => {
      if (!actor) throw new Error("No actor");
      return actor.getVideo(id);
    },
    enabled: !!actor && !isFetching && !!id,
  });
}

export function useListVideosByGenre(genre: string) {
  const { actor, isFetching } = useActor();
  return useQuery<Video[]>({
    queryKey: ["videos", "genre", genre],
    queryFn: async () => {
      if (!actor || !genre) return [];
      return actor.listVideosByGenre(genre);
    },
    enabled: !!actor && !isFetching && !!genre,
  });
}

export function useListComments(videoId: string) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["comments", videoId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listComments(videoId);
    },
    enabled: !!actor && !isFetching && !!videoId,
  });
}

export function useIsAdmin() {
  const { actor, isFetching } = useActor();
  return useQuery<boolean>({
    queryKey: ["isAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetCallerProfile() {
  const { actor, isFetching } = useActor();
  return useQuery<UserProfile | null>({
    queryKey: ["callerProfile"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !isFetching,
  });
}

export function usePostComment(videoId: string) {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      authorName,
      text,
    }: { authorName: string; text: string }) => {
      if (!actor) throw new Error("No actor");
      return actor.postComment(videoId, authorName, text);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["comments", videoId] });
    },
  });
}

export function useDeleteComment(videoId: string) {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (commentId: string) => {
      if (!actor) throw new Error("No actor");
      return actor.deleteComment(commentId, videoId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["comments", videoId] });
    },
  });
}

export function useCreateVideo() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: string;
      title: string;
      description: string;
      genre: string;
      episodeNumber: bigint;
      thumbnail: ExternalBlob;
      video: ExternalBlob;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.createVideo(
        data.id,
        data.title,
        data.description,
        data.genre,
        data.episodeNumber,
        data.thumbnail,
        data.video,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["videos"] });
    },
  });
}

export function useUpdateVideo() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      id: string;
      title: string;
      description: string;
      genre: string;
      episodeNumber: bigint;
      thumbnail: ExternalBlob;
      video: ExternalBlob;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.updateVideo(
        data.id,
        data.title,
        data.description,
        data.genre,
        data.episodeNumber,
        data.thumbnail,
        data.video,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["videos"] });
    },
  });
}

export function useDeleteVideo() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!actor) throw new Error("No actor");
      return actor.deleteVideo(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["videos"] });
    },
  });
}

export function useSaveProfile() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error("No actor");
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["callerProfile"] });
    },
  });
}
