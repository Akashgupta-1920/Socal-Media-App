import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { getAuthenticatedUser } from "./users";

export const schedulePost = mutation({
  args: {
    caption: v.optional(v.string()),
    storageId: v.id("_storage"),
    scheduledFor: v.number(),
    taggedUsers: v.optional(v.array(v.id("users"))),
    type: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const currentUser = await getAuthenticatedUser(ctx);
    
    const imageUrl = await ctx.storage.getUrl(args.storageId);
    if (!imageUrl) throw new Error("Image not found");

    const scheduledId = await ctx.db.insert("scheduledPosts", {
      userId: currentUser._id,
      caption: args.caption,
      imageUrl,
      storageId: args.storageId,
      scheduledFor: args.scheduledFor,
      status: "pending",
      type: args.type,
      taggedUsers: args.taggedUsers,
      createdAt: Date.now(),
    });

    return scheduledId;
  },
});

export const getScheduledPosts = query({
  handler: async (ctx) => {
    const currentUser = await getAuthenticatedUser(ctx);
    
    return await ctx.db
      .query("scheduledPosts")
      .withIndex("by_user", (q) => q.eq("userId", currentUser._id))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .order("asc")
      .collect();
  },
});

export const cancelScheduledPost = mutation({
  args: {
    scheduledId: v.id("scheduledPosts"),
  },
  handler: async (ctx, args) => {
    const currentUser = await getAuthenticatedUser(ctx);
    
    const scheduled = await ctx.db.get(args.scheduledId);
    if (!scheduled) throw new Error("Scheduled post not found");
    
    if (scheduled.userId !== currentUser._id) {
      throw new Error("Unauthorized");
    }

    await ctx.db.patch(args.scheduledId, { 
      status: "failed" 
    });
  },
});

export const processScheduledPosts = internalMutation({
  handler: async (ctx) => {
    const now = Date.now();
    
    const duePosts = await ctx.db
      .query("scheduledPosts")
      .withIndex("by_status_and_time", (q) => 
        q.eq("status", "pending").lte("scheduledFor", now)
      )
      .collect();

    for (const scheduled of duePosts) {
      try {
        // Create the post
        await ctx.db.insert("posts", {
          userId: scheduled.userId,
          imageUrl: scheduled.imageUrl,
          storageId: scheduled.storageId,
          caption: scheduled.caption,
          likes: 0,
          comments: 0,
        });

        // Update user's post count
        const user = await ctx.db.get(scheduled.userId);
        if (user) {
          await ctx.db.patch(user._id, {
            posts: (user.posts || 0) + 1,
          });
        }

        // Mark as published
        await ctx.db.patch(scheduled._id, {
          status: "published",
          publishedAt: now,
        });

        // Notify tagged users
        if (scheduled.taggedUsers) {
          for (const taggedUserId of scheduled.taggedUsers) {
            await ctx.db.insert("notifications", {
              receiverId: taggedUserId,
              senderId: scheduled.userId,
              type: "comment", // Or create a "tagged" type
              read: false,
              createdAt: now,
            });
          }
        }

      } catch (error) {
        console.error("Failed to publish scheduled post:", error);
        await ctx.db.patch(scheduled._id, { 
          status: "failed" 
        });
      }
    }

    return duePosts.length;
  },
});