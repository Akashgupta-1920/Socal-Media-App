import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthenticatedUser } from "./users";

export const sendTypingIndicator = mutation({
  args: {
    conversationId: v.id("conversations"),
    isTyping: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) throw new Error("Conversation not found");

    let typingUsers = conversation.typingUsers || [];
    
    if (args.isTyping) {
      if (!typingUsers.includes(user._id)) {
        typingUsers.push(user._id);
      }
    } else {
      typingUsers = typingUsers.filter(id => id !== user._id);
    }

    await ctx.db.patch(args.conversationId, { typingUsers });
  },
});

export const getTypingUsers = query({
  args: {
    conversationId: v.id("conversations"),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) return [];

    const typingUsers = conversation.typingUsers || [];
    const otherTypingUsers = typingUsers.filter(id => id !== user._id);
    
    const userDetails = await Promise.all(
      otherTypingUsers.map(async (userId) => {
        const user = await ctx.db.get(userId);
        return user ? { username: user.username } : null;
      })
    );

    return userDetails.filter(Boolean);
  },
});

export const sendMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);

    // Insert the message
    const messageId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: user._id,
      content: args.content,
      createdAt: Date.now(),
      read: false,
    });

    // Get conversation to find other participant
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) throw new Error("Conversation not found");

    const otherUserId = conversation.participants.find(id => id !== user._id);

    // Create notification for the other user
    if (otherUserId) {
      await ctx.db.insert("notifications", {
        receiverId: otherUserId,
        senderId: user._id,
        type: "message",
        conversationId: args.conversationId,
        read: false,
        createdAt: Date.now(),
      });
    }

    // Update conversation with last message and clear typing
    await ctx.db.patch(args.conversationId, {
      lastMessage: args.content,
      lastMessageTime: Date.now(),
      typingUsers: [],
    });

    return messageId;
  },
});

export const getMessages = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const user = await getAuthenticatedUser(ctx);
    
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => 
        q.eq("conversationId", conversationId)
      )
      .order("asc")
      .collect();

    return messages;
  },
});

export const markMessagesAsRead = mutation({
  args: {
    conversationId: v.id("conversations"),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx);
    
    const unreadMessages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => 
        q.eq("conversationId", args.conversationId)
      )
      .filter((q) => 
        q.and(
          q.neq(q.field("senderId"), user._id),
          q.eq(q.field("read"), false)
        )
      )
      .collect();

    for (const message of unreadMessages) {
      await ctx.db.patch(message._id, { read: true });
    }

    return unreadMessages.length;
  },
});

