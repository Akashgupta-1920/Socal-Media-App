import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthenticatedUser } from "./users";
import { Doc, Id } from "./_generated/dataModel";

// Generate upload URL for story
export const generateUploadUrl = mutation(async (ctx) => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Unauthorized");
  return await ctx.storage.generateUploadUrl();
});

// Create a new story
export const createStory = mutation({
  args: {
    storageId: v.id("_storage"),
    caption: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const currentUser = await getAuthenticatedUser(ctx);

    const imageUrl = await ctx.storage.getUrl(args.storageId);
    if (!imageUrl) throw new Error("Image not found");

    const now = Date.now();
    const expiresAt = now + 24 * 60 * 60 * 1000; // 24 hours from now

    const storyId = await ctx.db.insert("stories", {
      userId: currentUser._id,
      imageUrl,
      storageId: args.storageId,
      caption: args.caption,
      createdAt: now,
      expiresAt,
      viewers: [],
    });

    return storyId;
  },
});

// Get stories for feed (users you follow + your own)
export const getStories = query({
  handler: async (ctx) => {
    const currentUser = await getAuthenticatedUser(ctx);
    const now = Date.now();

    // Get users that current user follows
    const following = await ctx.db
      .query("follows")
      .withIndex("by_follower", (q) => q.eq("followerId", currentUser._id))
      .collect();

    const followingIds = following.map((f) => f.followingId);
    
    // Include current user in the list
    const relevantUserIds = [currentUser._id, ...followingIds];

    // Get active stories from these users
    const stories = await ctx.db
      .query("stories")
      .filter((q) => 
        q.and(
          q.gt(q.field("expiresAt"), now),
          q.or(...relevantUserIds.map(id => q.eq(q.field("userId"), id)))
        )
      )
      .order("desc")
      .collect();

    // Group stories by user
    const storiesByUser = new Map();
    
    for (const story of stories) {
      if (!storiesByUser.has(story.userId)) {
        const user = await ctx.db.get(story.userId);
        storiesByUser.set(story.userId, {
          user: {
            _id: user!._id,
            username: user!.username,
            fullname: user!.fullname,
            image: user!.image,
          },
          stories: [],
          hasUnviewed: false,
        });
      }
      
      const userStories = storiesByUser.get(story.userId);
      const hasViewed = story.viewers?.includes(currentUser._id) || false;
      
      userStories.stories.push({
        ...story,
        hasViewed,
      });
      
      if (!hasViewed) {
        userStories.hasUnviewed = true;
      }
    }

    // Convert map to array and sort (current user first, then by username)
    const result = Array.from(storiesByUser.values()).sort((a, b) => {
      if (a.user._id === currentUser._id) return -1;
      if (b.user._id === currentUser._id) return 1;
      return a.user.username.localeCompare(b.user.username);
    });

    return result;
  },
});

// Mark story as viewed
export const viewStory = mutation({
  args: {
    storyId: v.id("stories"),
  },
  handler: async (ctx, args) => {
    const currentUser = await getAuthenticatedUser(ctx);
    
    const story = await ctx.db.get(args.storyId);
    if (!story) throw new Error("Story not found");

    const viewers = story.viewers || [];
    
    if (!viewers.includes(currentUser._id)) {
      viewers.push(currentUser._id);
      await ctx.db.patch(args.storyId, { viewers });
    }
  },
});

// Delete expired stories (can be run as a cron job)
export const deleteExpiredStories = mutation({
  handler: async (ctx) => {
    const now = Date.now();
    
    const expiredStories = await ctx.db
      .query("stories")
      .withIndex("by_expiresAt", (q) => q.lt("expiresAt", now))
      .collect();

    for (const story of expiredStories) {
      // Delete the image from storage
      await ctx.storage.delete(story.storageId);
      // Delete the story
      await ctx.db.delete(story._id);
    }

    return expiredStories.length;
  },
});