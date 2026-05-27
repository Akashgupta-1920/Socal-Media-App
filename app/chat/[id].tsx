import {
  View,
  TextInput,
  FlatList,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useAuth } from "@clerk/clerk-expo";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { COLORS } from "@/constants/theme";
import { useLocalSearchParams, useRouter } from "expo-router"; // ✅ Add useRouter
import { Ionicons } from "@expo/vector-icons"; // ✅ Add this import


export default function ChatScreen() {
  const { id } = useLocalSearchParams();
  const conversationId = id as Id<"conversations">;
  const { userId } = useAuth();
    const router = useRouter(); // ✅ Add this line


  const [text, setText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  // Set up online status tracking
  useOnlineStatus();

  const currentUser = useQuery(
    api.users.getUserByClerkId,
    userId ? { clerkId: userId } : "skip"
  );

  const messages = useQuery(
    api.messages.getMessages,
    conversationId ? { conversationId } : "skip"
  );

  const sendMessage = useMutation(api.messages.sendMessage);
  const sendTypingIndicator = useMutation(api.messages.sendTypingIndicator);
  const typingUsers = useQuery(
    api.messages.getTypingUsers,
    conversationId ? { conversationId } : "skip"
  );
  const markMessagesAsRead = useMutation(api.messages.markMessagesAsRead);

  const conversation = useQuery(
    api.conversations.getConversation,
    conversationId ? { conversationId } : "skip"
  );
  
  const otherUserId = conversation?.participants?.find(
    (id) => id !== currentUser?._id
  );
  
  const otherUser = useQuery(
    api.users.getUserById,
    otherUserId ? { userId: otherUserId } : "skip"
  );

  // Mark messages as read when entering chat
  useEffect(() => {
    if (conversationId && currentUser) {
      markMessagesAsRead({ conversationId }).catch(console.error);
    }
  }, [conversationId, currentUser]);

  // Handle typing indicator
  const handleTextChange = (newText: string) => {
    setText(newText);
    
    if (!isTyping && conversationId) {
      setIsTyping(true);
      sendTypingIndicator({ conversationId, isTyping: true }).catch(console.error);
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      if (conversationId) {
        sendTypingIndicator({ conversationId, isTyping: false }).catch(console.error);
      }
    }, 1500);
  };

  // Cleanup typing indicator on unmount
  useEffect(() => {
    return () => {
      if (isTyping && conversationId) {
        sendTypingIndicator({ conversationId, isTyping: false }).catch(console.error);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [isTyping, conversationId]);

  // Loading state
  if (messages === undefined || currentUser === undefined) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#000" }}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  // Group messages by date
  const groupMessagesByDate = () => {
    const groups: { [key: string]: any[] } = {};
    messages.forEach((message) => {
      const date = new Date(message.createdAt).toDateString();
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(message);
    });
    return groups;
  };

  const formatDateHeader = (dateString: string) => {
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    
    if (dateString === today) return "Today";
    if (dateString === yesterday) return "Yesterday";
    return new Date(dateString).toLocaleDateString([], {
      month: 'long',
      day: 'numeric',
    });
  };

  const formatMessageTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Flatten messages with date headers
  const messagesWithHeaders = () => {
    const groups = groupMessagesByDate();
    const result: any[] = [];
    
    Object.entries(groups).forEach(([date, msgs]) => {
      result.push({ type: 'header', date });
      msgs.forEach(msg => result.push({ type: 'message', ...msg }));
    });
    
    return result;
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#000" }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      {/* Header */}
      {/* Header */}
<View
  style={{
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "#262626",
    backgroundColor: "#000",
  }}
>
  {/* Back button */}
  <TouchableOpacity 
    onPress={() => router.back()}
    style={{ marginRight: 12 }}
  >
    <Text style={{ color: COLORS.primary, fontSize: 24 }}>←</Text>
  </TouchableOpacity>

  {/* Avatar */}
  <View
    style={{
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: COLORS.surface,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 12,
    }}
  >
    <Text style={{ color: "#FAFAFA", fontWeight: "600", fontSize: 16 }}>
      {otherUser?.username?.[0]?.toUpperCase() || "?"}
    </Text>
  </View>

  {/* Username and Status */}
  <View style={{ flex: 1 }}>
    <Text style={{ color: "#FAFAFA", fontWeight: "600", fontSize: 16 }}>
      {otherUser?.fullname || otherUser?.username || "User"}
    </Text>
    {typingUsers && typingUsers.length > 0 ? (
      <Text style={{ color: COLORS.primary, fontSize: 12 }}>
        Typing...
      </Text>
    ) : (
      <Text style={{ color: "#8E8E93", fontSize: 12 }}>
        {otherUser?.isOnline ? "Active now" : "Offline"}
      </Text>
    )}
  </View>

  {/* ✅ SCHEDULE BUTTON - Add this here */}
  {otherUser && (
    <TouchableOpacity
      onPress={() => router.push(`/schedule/${otherUser._id}`)}
      style={{
        marginLeft: 8,
        padding: 8,
      }}
    >
      <Ionicons name="calendar-outline" size={22} color={COLORS.primary} />
    </TouchableOpacity>
  )}
</View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}
        onContentSizeChange={() =>
          flatListRef.current?.scrollToEnd({ animated: true })
        }
        ListEmptyComponent={
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 40 }}>
            <Text style={{ color: "#8E8E93", textAlign: "center" }}>
              No messages yet
            </Text>
            <Text style={{ color: "#8E8E93", textAlign: "center", fontSize: 14, marginTop: 8 }}>
              Send a message to start the conversation
            </Text>
          </View>
        }
        renderItem={({ item, index }) => {
          const isMe = item.senderId === currentUser._id;
          const prevMessage = index > 0 ? messages[index - 1] : null;
          const nextMessage = index < messages.length - 1 ? messages[index + 1] : null;
          
          const showAvatar = !isMe && (!prevMessage || prevMessage.senderId !== item.senderId);
          const isLastInGroup = !nextMessage || nextMessage.senderId !== item.senderId;

          // Check if we need to show date header
          const currentDate = new Date(item.createdAt).toDateString();
          const prevDate = prevMessage ? new Date(prevMessage.createdAt).toDateString() : null;
          const showDateHeader = currentDate !== prevDate;

          return (
            <>
              {showDateHeader && (
                <View style={{ alignItems: "center", marginVertical: 16 }}>
                  <View
                    style={{
                      backgroundColor: COLORS.surface,
                      paddingHorizontal: 12,
                      paddingVertical: 4,
                      borderRadius: 12,
                    }}
                  >
                    <Text style={{ color: "#8E8E93", fontSize: 12, fontWeight: "500" }}>
                      {formatDateHeader(currentDate)}
                    </Text>
                  </View>
                </View>
              )}

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "flex-end",
                  justifyContent: isMe ? "flex-end" : "flex-start",
                  marginBottom: isLastInGroup ? 16 : 2,
                  marginLeft: isMe ? 40 : 0,
                  marginRight: isMe ? 0 : 40,
                }}
              >
                {/* Avatar for other user */}
                {!isMe && showAvatar && (
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: COLORS.surface,
                      justifyContent: "center",
                      alignItems: "center",
                      marginRight: 8,
                    }}
                  >
                    <Text style={{ color: "#FAFAFA", fontWeight: "600", fontSize: 12 }}>
                      {otherUser?.username?.[0]?.toUpperCase() || "?"}
                    </Text>
                  </View>
                )}

                {/* Message Bubble */}
                <View
                  style={{
                    maxWidth: "75%",
                    backgroundColor: isMe ? COLORS.primary : COLORS.surface,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    borderRadius: 18,
                    borderBottomRightRadius: isMe && isLastInGroup ? 4 : 18,
                    borderBottomLeftRadius: !isMe && isLastInGroup ? 4 : 18,
                    marginLeft: !isMe && !showAvatar ? 36 : 0,
                  }}
                >
                  <Text
                    style={{
                      color: "#FAFAFA",
                      fontSize: 15,
                      lineHeight: 20,
                    }}
                  >
                    {item.content}
                  </Text>
                </View>
              </View>

              {/* Timestamp */}
              {isLastInGroup && (
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: isMe ? "flex-end" : "flex-start",
                    marginBottom: 8,
                    marginLeft: isMe ? 0 : 44,
                    marginRight: isMe ? 8 : 0,
                  }}
                >
                  <Text style={{ color: "#8E8E93", fontSize: 11 }}>
                    {formatMessageTime(item.createdAt)}
                  </Text>
                  {isMe && (
                    <Text style={{ color: "#8E8E93", fontSize: 11, marginLeft: 4 }}>
                      • {item.read ? "Seen" : "Sent"}
                    </Text>
                  )}
                </View>
              )}
            </>
          );
        }}
      />

      {/* Input Bar */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 16,
          paddingVertical: 8,
          borderTopWidth: 0.5,
          borderTopColor: "#262626",
          backgroundColor: "#000",
          marginBottom: Platform.OS === "ios" ? 0 : 15 ,
          paddingBottom: Platform.OS === "ios" ? 30 : 36,
        }}
      >
        <TextInput
          value={text}
          onChangeText={handleTextChange}
          placeholder="Message..."
          placeholderTextColor="#8E8E93"
          multiline
          style={{
            flex: 1,
            backgroundColor: "#1C1C1E",
            color: "#FAFAFA",
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderRadius: 20,
            fontSize: 15,
            maxHeight: 100,
            marginRight: 8,
          }}
        />

        <TouchableOpacity
          onPress={async () => {
            if (!text.trim() || !conversationId) return;
            try {
              await sendMessage({
                conversationId,
                content: text.trim(),
              });
              setText("");
              setIsTyping(false);
              await sendTypingIndicator({ conversationId, isTyping: false });
            } catch (error) {
              console.error("Error sending message:", error);
            }
          }}
          disabled={!text.trim()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: text.trim() ? COLORS.primary : COLORS.surface,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text style={{ color: "#FAFAFA", fontSize: 20, fontWeight: "600" }}>
            ➤
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}