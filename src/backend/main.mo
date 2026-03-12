import Map "mo:core/Map";
import Array "mo:core/Array";
import List "mo:core/List";
import Text "mo:core/Text";
import Order "mo:core/Order";
import Iter "mo:core/Iter";
import Time "mo:core/Time";
import Int "mo:core/Int";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import MixinAuthorization "authorization/MixinAuthorization";
import MixinStorage "blob-storage/Mixin";
import AccessControl "authorization/access-control";
import Storage "blob-storage/Storage";

actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);
  include MixinStorage();

  type Genre = Text;

  type Video = {
    id : Text;
    title : Text;
    description : Text;
    genre : Genre;
    episodeNumber : Nat;
    thumbnail : Storage.ExternalBlob;
    video : Storage.ExternalBlob;
    uploadedAt : Time.Time;
  };

  module Video {
    public func compareByUploadedAt(video1 : Video, video2 : Video) : Order.Order {
      Int.compare(video2.uploadedAt, video1.uploadedAt);
    };
  };

  type Comment = {
    id : Text;
    videoId : Text;
    authorName : Text;
    text : Text;
    createdAt : Time.Time;
    author : Principal;
  };

  public type UserProfile = {
    name : Text;
  };

  let videos = Map.empty<Text, Video>();
  let comments = Map.empty<Text, List.List<Comment>>();
  let userProfiles = Map.empty<Principal, UserProfile>();

  // User Profile Management
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Videos
  public query ({ caller }) func listVideos() : async [Video] {
    videos.values().toArray();
  };

  public query ({ caller }) func getVideo(id : Text) : async Video {
    switch (videos.get(id)) {
      case (null) { Runtime.trap("Video does not exist") };
      case (?video) { video };
    };
  };

  public query ({ caller }) func listVideosByGenre(genre : Genre) : async [Video] {
    videos.values().toArray().filter(func(v) { v.genre == genre });
  };

  public query ({ caller }) func getLatestVideos(count : Nat) : async [Video] {
    let sorted = videos.values().toArray().sort(Video.compareByUploadedAt);
    sorted.sliceToArray(0, if (sorted.size() < count) { sorted.size() } else { count });
  };

  public shared ({ caller }) func createVideo(
    id : Text,
    title : Text,
    description : Text,
    genre : Genre,
    episodeNumber : Nat,
    thumbnail : Storage.ExternalBlob,
    video : Storage.ExternalBlob,
  ) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can create videos");
    };

    let newVideo : Video = {
      id;
      title;
      description;
      genre;
      episodeNumber;
      thumbnail;
      video;
      uploadedAt = Time.now();
    };
    videos.add(id, newVideo);
  };

  public shared ({ caller }) func updateVideo(
    id : Text,
    title : Text,
    description : Text,
    genre : Genre,
    episodeNumber : Nat,
    thumbnail : Storage.ExternalBlob,
    video : Storage.ExternalBlob,
  ) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can update videos");
    };

    switch (videos.get(id)) {
      case (null) { Runtime.trap("Video not found") };
      case (?_) {
        let updatedVideo : Video = {
          id;
          title;
          description;
          genre;
          episodeNumber;
          thumbnail;
          video;
          uploadedAt = Time.now();
        };
        videos.add(id, updatedVideo);
      };
    };
  };

  public shared ({ caller }) func deleteVideo(id : Text) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can delete videos");
    };
    if (not videos.containsKey(id)) {
      Runtime.trap("Video not found");
    };
    videos.remove(id);
  };

  // Comments
  public shared ({ caller }) func postComment(videoId : Text, authorName : Text, text : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can post comments");
    };

    if (authorName == "") { Runtime.trap("Author name cannot be empty") };

    switch (videos.get(videoId)) {
      case (null) { Runtime.trap("Video does not exist") };
      case (?_) {
        let commentId = videoId.concat(authorName).concat(Time.now().toText());
        let comment : Comment = {
          id = commentId;
          videoId;
          authorName;
          text;
          createdAt = Time.now();
          author = caller;
        };

        let existingComments = switch (comments.get(videoId)) {
          case (null) { List.empty<Comment>() };
          case (?c) { c };
        };

        existingComments.add(comment);
        comments.add(videoId, existingComments);
        commentId;
      };
    };
  };

  public query ({ caller }) func listComments(videoId : Text) : async [Comment] {
    switch (comments.get(videoId)) {
      case (null) { Runtime.trap("Video does not exist or no comments") };
      case (?videoComments) { videoComments.toArray() };
    };
  };

  public shared ({ caller }) func deleteComment(commentId : Text, videoId : Text) : async () {
    switch (comments.get(videoId)) {
      case (null) { Runtime.trap("No comments found for video") };
      case (?videoComments) {
        // Use find to locate the comment to delete
        switch (videoComments.toArray().find(func(comment) { comment.id == commentId })) {
          case (?foundComment) {
            if (
              AccessControl.isAdmin(accessControlState, caller) or
              foundComment.author == caller
            ) {
              // Use filter to remove the comment from the list
              let nonDeleted = videoComments.toArray().filter(func(c) { c.id != commentId });
              comments.add(videoId, List.fromArray<Comment>(nonDeleted));
            } else {
              Runtime.trap("Unauthorized: Can't delete this comment");
            };
          };
          case (null) { Runtime.trap("Comment not found") };
        };
      };
    };
  };
};
