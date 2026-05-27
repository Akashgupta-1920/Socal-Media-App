import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { getAuthenticatedUser } from "./users";
import { internal } from "./_generated/api";

// Schedule a message
export const scheduleMessage = mutation({
  args: {
    receiverId: v.id("users"),
    content: v.string(),
    scheduledFor: v.number(),
    type: v.union(
      v.literal("message"),
      v.literal("birthday_wish"),
      v.literal("anniversary"),
      v.literal("custom")
    ),
    repeat: v.optional(v.union(
      v.literal("yearly"),
      v.literal("monthly"),
      v.literal("none")
    )),
    mediaUrl: v.optional(v.string()),
    mediaStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const currentUser = await getAuthenticatedUser(ctx);
    
    // Check if conversation exists, if not create it
    const participants = [currentUser._id, args.receiverId].sort();
    let conversation = await ctx.db
      .query("conversations")
      .filter((q) => q.eq(q.field("participants"), participants))
      .first();

    if (!conversation) {
      const conversationId = await ctx.db.insert("conversations", {
        participants,
        createdAt: Date.now(),
      });
      conversation = await ctx.db.get(conversationId);
    }

    const scheduledId = await ctx.db.insert("scheduledMessages", {
      senderId: currentUser._id,
      receiverId: args.receiverId,
      conversationId: conversation!._id,
      content: args.content,
      scheduledFor: args.scheduledFor,
      status: "pending",
      type: args.type,
      createdAt: Date.now(),
      repeat: args.repeat || "none",
      mediaUrl: args.mediaUrl,
      mediaStorageId: args.mediaStorageId,
    });

    return scheduledId;
  },
});

// Get user's scheduled messages
export const getScheduledMessages = query({
  handler: async (ctx) => {
    const currentUser = await getAuthenticatedUser(ctx);
    
    const scheduled = await ctx.db
      .query("scheduledMessages")
      .withIndex("by_sender", (q) => q.eq("senderId", currentUser._id))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .order("asc")
      .collect();

    // Enrich with receiver info
    const enriched = await Promise.all(
      scheduled.map(async (msg) => {
        const receiver = await ctx.db.get(msg.receiverId);
        return {
          ...msg,
          receiver: {
            _id: receiver!._id,
            username: receiver!.username,
            fullname: receiver!.fullname,
            image: receiver!.image,
          },
        };
      })
    );

    return enriched;
  },
});

// Cancel scheduled message
export const cancelScheduledMessage = mutation({
  args: {
    scheduledId: v.id("scheduledMessages"),
  },
  handler: async (ctx, args) => {
    const currentUser = await getAuthenticatedUser(ctx);
    
    const scheduled = await ctx.db.get(args.scheduledId);
    if (!scheduled) throw new Error("Scheduled message not found");
    
    if (scheduled.senderId !== currentUser._id) {
      throw new Error("Unauthorized");
    }

    await ctx.db.patch(args.scheduledId, { 
      status: "cancelled" 
    });
  },
});

// Internal mutation to process scheduled messages (runs every minute via cron)
export const processScheduledMessages = internalMutation({
  handler: async (ctx) => {
    const now = Date.now();
    const fiveMinutesAgo = now - 5 * 60 * 1000;
    
    // Get all pending messages that are due
    const dueMessages = await ctx.db
      .query("scheduledMessages")
      .withIndex("by_status_and_time", (q) => 
        q.eq("status", "pending").lte("scheduledFor", now)
      )
      .collect();

    for (const scheduled of dueMessages) {
      try {
        // Get or create conversation
        const participants = [scheduled.senderId, scheduled.receiverId].sort();
        let conversation = await ctx.db
          .query("conversations")
          .filter((q) => q.eq(q.field("participants"), participants))
          .first();

        if (!conversation) {
          const conversationId = await ctx.db.insert("conversations", {
            participants,
            createdAt: Date.now(),
          });
          conversation = await ctx.db.get(conversationId);
        }

        // Insert the message
        await ctx.db.insert("messages", {
          conversationId: conversation!._id,
          senderId: scheduled.senderId,
          content: scheduled.content,
          createdAt: now,
          read: false,
        });

        // Update conversation
        await ctx.db.patch(conversation!._id, {
          lastMessage: scheduled.content,
          lastMessageTime: now,
        });

        // Create notification
        await ctx.db.insert("notifications", {
          receiverId: scheduled.receiverId,
          senderId: scheduled.senderId,
          type: "message",
          conversationId: conversation!._id,
          read: false,
          createdAt: now,
        });

        // Mark as sent
        await ctx.db.patch(scheduled._id, {
          status: "sent",
          sentAt: now,
        });

        // Handle recurring messages
        if (scheduled.repeat === "yearly") {
          const nextYear = new Date(scheduled.scheduledFor);
          nextYear.setFullYear(nextYear.getFullYear() + 1);
          
          await ctx.db.insert("scheduledMessages", {
            senderId: scheduled.senderId,
            receiverId: scheduled.receiverId,
            conversationId: conversation!._id,
            content: scheduled.content,
            scheduledFor: nextYear.getTime(),
            status: "pending",
            type: scheduled.type,
            createdAt: now,
            repeat: "yearly",
            mediaUrl: scheduled.mediaUrl,
            mediaStorageId: scheduled.mediaStorageId,
          });
        }

      } catch (error) {
        console.error("Failed to send scheduled message:", error);
        await ctx.db.patch(scheduled._id, { 
          status: "failed" 
        });
      }
    }

    return dueMessages.length;
  },
});
// Manual trigger for testing - call this from the app
export const processNow = mutation({
  handler: async (ctx) => {
    const now = Date.now();
    
    // Get all pending messages that are due (including future ones for testing)
    const dueMessages = await ctx.db
      .query("scheduledMessages")
      .withIndex("by_status_and_time", (q) => 
        q.eq("status", "pending")
      )
      .collect();

    console.log(`Found ${dueMessages.length} pending messages`);

    for (const scheduled of dueMessages) {
      try {
        console.log(`Processing message for ${scheduled.receiverId}, scheduled for ${new Date(scheduled.scheduledFor)}`);
        
        // Force process even if not due yet (for testing)
        const participants = [scheduled.senderId, scheduled.receiverId].sort();
        let conversation = await ctx.db
          .query("conversations")
          .filter((q) => q.eq(q.field("participants"), participants))
          .first();

        if (!conversation) {
          const conversationId = await ctx.db.insert("conversations", {
            participants,
            createdAt: Date.now(),
          });
          conversation = await ctx.db.get(conversationId);
        }

        // Insert the message
        await ctx.db.insert("messages", {
          conversationId: conversation!._id,
          senderId: scheduled.senderId,
          content: scheduled.content,
          createdAt: now,
          read: false,
        });

        // Update conversation
        await ctx.db.patch(conversation!._id, {
          lastMessage: scheduled.content,
          lastMessageTime: now,
        });

        // Create notification
        await ctx.db.insert("notifications", {
          receiverId: scheduled.receiverId,
          senderId: scheduled.senderId,
          type: "message",
          conversationId: conversation!._id,
          read: false,
          createdAt: now,
        });

        // Mark as sent
        await ctx.db.patch(scheduled._id, {
          status: "sent",
          sentAt: now,
        });

        console.log(`✅ Message sent successfully to ${scheduled.receiverId}`);

      } catch (error) {
        console.error(`❌ Failed to send message:`, error);
        await ctx.db.patch(scheduled._id, { 
          status: "failed" 
        });
      }
    }

    return dueMessages.length;
  },
});