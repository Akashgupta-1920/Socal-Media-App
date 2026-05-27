import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthenticatedUser } from "./users";

// ✅ Get a single conversation by ID
export const getConversation = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const conversation = await ctx.db.get(conversationId);
    if (!conversation) throw new Error("Conversation not found");
    return conversation;
  },
});

// ✅ Get all conversations for the current user
export const getUserConversations = query({
  handler: async (ctx) => {
    const user = await getAuthenticatedUser(ctx);

    const allConversations = await ctx.db.query("conversations").collect();

    const userConversations = allConversations.filter((c) =>
      c.participants.includes(user._id)
    );

    const enrichedConversations = await Promise.all(
      userConversations.map(async (conversation) => {
        const otherUserId = conversation.participants.find(
          (id) => id !== user._id
        );
        
        const otherUser = otherUserId ? await ctx.db.get(otherUserId) : null;

        // Count unread messages
        const unreadMessages = await ctx.db
          .query("messages")
          .withIndex("by_conversation", (q) => 
            q.eq("conversationId", conversation._id)
          )
          .filter((q) => 
            q.and(
              q.neq(q.field("senderId"), user._id),
              q.eq(q.field("read"), false)
            )
          )
          .collect();

        return {
          _id: conversation._id,
          participants: conversation.participants,
          lastMessage: conversation.lastMessage,
          lastMessageTime: conversation.lastMessageTime || conversation.createdAt,
          unreadCount: unreadMessages.length,
          otherUser: otherUser ? {
            _id: otherUser._id,
            username: otherUser.username,
            fullname: otherUser.fullname,
            image: otherUser.image,
            isOnline: otherUser.isOnline,
          } : null,
        };
      })
    );

    return enrichedConversations.sort((a, b) => {
      if (!a.lastMessageTime) return 1;
      if (!b.lastMessageTime) return -1;
      return b.lastMessageTime - a.lastMessageTime;
    });
  },
});

// ✅ Create or get existing conversation - MOVED HERE
export const getOrCreateConversation = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const currentUser = await getAuthenticatedUser(ctx);
    const participants = [currentUser._id, userId].sort();

    const existing = await ctx.db
      .query("conversations")
      .filter((q) => q.eq(q.field("participants"), participants))
      .first();

    if (existing) return existing._id;

    return await ctx.db.insert("conversations", {
      participants,
      createdAt: Date.now(),
    });
  },
});