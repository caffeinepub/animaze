import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export interface Video {
    id: string;
    title: string;
    thumbnail: ExternalBlob;
    video: ExternalBlob;
    description: string;
    genre: Genre;
    episodeNumber: bigint;
    uploadedAt: Time;
}
export type Time = bigint;
export interface Comment {
    id: string;
    createdAt: Time;
    text: string;
    authorName: string;
    author: Principal;
    videoId: string;
}
export type Genre = string;
export interface UserProfile {
    name: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createVideo(id: string, title: string, description: string, genre: Genre, episodeNumber: bigint, thumbnail: ExternalBlob, video: ExternalBlob): Promise<void>;
    deleteComment(commentId: string, videoId: string): Promise<void>;
    deleteVideo(id: string): Promise<void>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getLatestVideos(count: bigint): Promise<Array<Video>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getVideo(id: string): Promise<Video>;
    isCallerAdmin(): Promise<boolean>;
    listComments(videoId: string): Promise<Array<Comment>>;
    listVideos(): Promise<Array<Video>>;
    listVideosByGenre(genre: Genre): Promise<Array<Video>>;
    postComment(videoId: string, authorName: string, text: string): Promise<string>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    updateVideo(id: string, title: string, description: string, genre: Genre, episodeNumber: bigint, thumbnail: ExternalBlob, video: ExternalBlob): Promise<void>;
}
