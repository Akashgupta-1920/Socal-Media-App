import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    username: v.string(),
    fullname: v.string(),
    email: v.string(),
    bio: v.optional(v.string()),
    image: v.string(),
    followers: v.number(),
    following: v.number(),
    posts: v.number(),
    clerkId: v.string(),
    isOnline: v.optional(v.boolean()),
    lastSeen: v.optional(v.number()),
  }).index("by_clerk_id", ["clerkId"]),

  posts: defineTable({
    userId: v.id("users"),
    imageUrl: v.string(),
    storageId: v.id("_storage"),
    caption: v.optional(v.string()),
    likes: v.number(),
    comments: v.number(),
  }).index("by_user", ["userId"]),

  likes: defineTable({
    userId: v.id("users"),
    postId: v.id("posts"),
  })
    .index("by_post", ["postId"])
    .index("by_user_and_post", ["userId", "postId"]),

  comments: defineTable({
    userId: v.id("users"),
    postId: v.id("posts"),
    content: v.string(),
  }).index("by_post", ["postId"]),

  follows: defineTable({
    followerId: v.id("users"),
    followingId: v.id("users"),
  })
    .index("by_follower", ["followerId"])
    .index("by_following", ["followingId"])
    .index("by_both", ["followerId", "followingId"]),

  notifications: defineTable({
    receiverId: v.id("users"),
    senderId: v.id("users"),
    type: v.union(
      v.literal("like"), 
      v.literal("comment"), 
      v.literal("follow"),
      v.literal("message") // Added for message notifications
    ),
    postId: v.optional(v.id("posts")),
    commentId: v.optional(v.id("comments")),
    conversationId: v.optional(v.id("conversations")), // For message notifications
    read: v.optional(v.boolean()), // Track if notification is read
    createdAt: v.optional(v.number()), // Add timestamp
  })
    .index("by_receiver", ["receiverId"])
    .index("by_post", ["postId"]),

  bookmarks: defineTable({
    userId: v.id("users"),
    postId: v.id("posts"),
  })
    .index("by_user", ["userId"])
    .index("by_post", ["postId"])
    .index("by_user_and_post", ["userId", "postId"]),

  conversations: defineTable({
    participants: v.array(v.id("users")),
    lastMessage: v.optional(v.string()),
    lastMessageTime: v.optional(v.number()),
    createdAt: v.number(),
    typingUsers: v.optional(v.array(v.id("users"))), // Track who's typing
  }),

  messages: defineTable({
    conversationId: v.id("conversations"),
    senderId: v.id("users"),
    content: v.string(),
    createdAt: v.number(),
    read: v.optional(v.boolean()), // Track if message is read
  }).index("by_conversation", ["conversationId"]),

   stories: defineTable({
    userId: v.id("users"),
    imageUrl: v.string(),
    storageId: v.id("_storage"),
    caption: v.optional(v.string()),
    createdAt: v.number(),
    expiresAt: v.number(), // Stories expire after 24 hours
    viewers: v.optional(v.array(v.id("users"))), // Track who viewed
  })
    .index("by_user", ["userId"])
    .index("by_expiresAt", ["expiresAt"]),

      scheduledMessages: defineTable({
    senderId: v.id("users"),
    receiverId: v.id("users"),
    conversationId: v.optional(v.id("conversations")),
    content: v.string(),
    scheduledFor: v.number(), // Timestamp when to send
    status: v.union(
      v.literal("pending"),
      v.literal("sent"),
      v.literal("failed"),
      v.literal("cancelled")
    ),
    type: v.union(
      v.literal("message"),
      v.literal("birthday_wish"),
      v.literal("anniversary"),
      v.literal("custom")
    ),
    createdAt: v.number(),
    sentAt: v.optional(v.number()),
    repeat: v.optional(v.union(
      v.literal("yearly"),
      v.literal("monthly"),
      v.literal("none")
    )),
    mediaUrl: v.optional(v.string()), // For scheduled posts with images
    mediaStorageId: v.optional(v.id("_storage")),
  })
    .index("by_sender", ["senderId"])
    .index("by_receiver", ["receiverId"])
    .index("by_status_and_time", ["status", "scheduledFor"])
    .index("by_conversation", ["conversationId"]),

  scheduledPosts: defineTable({
    userId: v.id("users"),
    caption: v.optional(v.string()),
    imageUrl: v.string(),
    storageId: v.id("_storage"),
    scheduledFor: v.number(),
    status: v.union(
      v.literal("pending"),
      v.literal("published"),
      v.literal("failed")
    ),
    type: v.optional(v.string()), // birthday, regular, etc.
    taggedUsers: v.optional(v.array(v.id("users"))),
    createdAt: v.number(),
    publishedAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_status_and_time", ["status", "scheduledFor"]),
});