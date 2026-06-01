// ===== Core domain types for ReelGCC =====
// These types are the shared contract across the entire app.

export type ID = string;

export interface User {
  id: ID;
  username: string; // unique handle, no @
  displayName: string;
  displayNameAr?: string; // Arabic display name
  avatar: string; // url
  bio: string;
  bioAr?: string;
  country: GccCountry;
  verified: boolean;
  isCreator: boolean;
  followers: ID[]; // user ids that follow this user
  following: ID[]; // user ids this user follows
  createdAt: number;
  // auth-only (present on the local account record)
  passwordHash?: string;
}

export type GccCountry = 'SA' | 'AE' | 'QA' | 'KW' | 'BH' | 'OM';

export interface Reel {
  id: ID;
  authorId: ID;
  videoUrl: string; // mp4 / hls or blob url
  poster: string; // thumbnail url
  caption: string;
  captionAr?: string;
  hashtags: string[];
  soundId: ID;
  likes: ID[]; // user ids
  saves: ID[]; // user ids
  shares: number;
  viewsBase: number; // seed views, real views add on top
  commentCount: number; // denormalised for fast render
  createdAt: number;
  aspect?: '9:16';
  location?: string;
}

export interface Sound {
  id: ID;
  title: string;
  artist: string;
  cover: string;
  usageCount: number;
  original?: boolean; // original audio by a creator
  authorId?: ID;
}

export interface Comment {
  id: ID;
  reelId: ID;
  authorId: ID;
  text: string;
  likes: ID[];
  createdAt: number;
  replyToId?: ID;
}

export interface Conversation {
  id: ID;
  participantIds: ID[];
  updatedAt: number;
}

export interface Message {
  id: ID;
  conversationId: ID;
  senderId: ID;
  text: string;
  createdAt: number;
  read: boolean;
  sharedReelId?: ID;
}

export type NotificationType = 'like' | 'comment' | 'follow' | 'mention' | 'system';

export interface AppNotification {
  id: ID;
  userId: ID; // recipient
  actorId?: ID; // who triggered it
  type: NotificationType;
  reelId?: ID;
  text: string;
  read: boolean;
  createdAt: number;
}

export interface Story {
  id: ID;
  authorId: ID;
  image: string;
  createdAt: number;
  seenBy: ID[];
}

// Hydrated shapes used by the UI (author/sound resolved)
export interface HydratedReel extends Reel {
  author: User;
  sound: Sound;
  liked: boolean;
  saved: boolean;
  following: boolean;
}

export interface HydratedComment extends Comment {
  author: User;
  liked: boolean;
}

export interface HydratedConversation extends Conversation {
  participants: User[];
  lastMessage?: Message;
  unread: number;
}
