import { View, Text, FlatList, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@clerk/clerk-expo";
import { COLORS } from "@/constants/theme";


export default function ChatListScreen() {
  const router = useRouter();
  const { userId } = useAuth();

  const currentUser = useQuery(
    api.users.getUserByClerkId,
    userId ? { clerkId: userId } : "skip"
  );

  const conversations = useQuery(api.conversations.getUserConversations);

  if (!conversations || !currentUser) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#000" }}>
        <Text style={{ color: "#FAFAFA" }}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      {/* Header */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderBottomWidth: 0.5,
          borderBottomColor: "#262626",
        }}
      >
        <Text style={{ color: "#FAFAFA", fontSize: 24, fontWeight: "700" }}>
          Messages
        </Text>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ paddingHorizontal: 8 }}
        ListEmptyComponent={
          <View style={{ alignItems: "center", paddingTop: 60 }}>
            <View
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                backgroundColor: "#262626",
                justifyContent: "center",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <Text style={{ fontSize: 40 }}>💬</Text>
            </View>
            <Text style={{ color: "#FAFAFA", fontSize: 18, fontWeight: "600", marginBottom: 8 }}>
              No messages yet
            </Text>
            <Text style={{ color: "#8E8E93", textAlign: "center", fontSize: 14 }}>
              When you start a conversation,{"\n"}it will appear here
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <ChatItem
            item={item}
            currentUserId={currentUser._id}
            router={router}
          />
        )}
      />
    </View>
  );
}

function ChatItem({ item, currentUserId, router }) {
  const otherUser = item.otherUser;

  if (!otherUser) return null;

  // ✅ Add formatTime function here
  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      // Today - show time
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      // Yesterday
      return "Yesterday";
    } else if (diffDays < 7) {
      // Within a week - show day name
      return date.toLocaleDateString([], { weekday: 'short' });
    } else {
      // Older - show date
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  return (
    <TouchableOpacity
      onPress={() => router.push(`/chat/${item._id}`)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 8,
        paddingHorizontal: 8,
      }}
      activeOpacity={0.7}
    >
      {/* Avatar with online indicator */}
      <View style={{ position: "relative", marginRight: 12 }}>
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: "#262626",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text style={{ color: "#FAFAFA", fontWeight: "600", fontSize: 20 }}>
            {otherUser.username?.[0]?.toUpperCase() || "?"}
          </Text>
        </View>
        {otherUser.isOnline && (
          <View
            style={{
              position: "absolute",
              bottom: 2,
              right: 2,
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: "#00C853",
              borderWidth: 2,
              borderColor: "#000",
            }}
          />
        )}
      </View>

      {/* Info */}
      <View style={{ flex: 1 }}>
        <Text style={{ color: "#FAFAFA", fontWeight: "600", fontSize: 15, marginBottom: 4 }}>
          {otherUser.fullname || otherUser.username}
        </Text>
        <Text 
          style={{ 
            color: item.unreadCount > 0 ? "#FAFAFA" : "#8E8E93", 
            fontSize: 13,
            fontWeight: item.unreadCount > 0 ? "500" : "400",
          }} 
          numberOfLines={1}
        >
          {item.lastMessage || "Start chatting"}
        </Text>
      </View>

      {/* Time & Unread */}
      <View style={{ alignItems: "flex-end" }}>
        <Text style={{ color: "#8E8E93", fontSize: 12, marginBottom: 4 }}>
          {formatTime(item.lastMessageTime)}
        </Text>
        {item.unreadCount > 0 && (
          <View
            style={{
              backgroundColor: COLORS.primary,
              borderRadius: 12,
              minWidth: 20,
              height: 20,
              justifyContent: "center",
              alignItems: "center",
              paddingHorizontal: 6,
            }}
          >
            <Text style={{ color: "#FAFAFA", fontSize: 11, fontWeight: "600" }}>
              {item.unreadCount > 99 ? "99+" : item.unreadCount}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}