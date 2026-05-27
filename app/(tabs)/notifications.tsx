import { View, Text, FlatList, TouchableOpacity, Image } from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/theme";


export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const notifications = useQuery(api.notifications.getNotifications);
  const markAsRead = useMutation(api.notifications.markAsRead);
  const markAllAsRead = useMutation(api.notifications.markAllAsRead);

  if (!notifications) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#000" }}>
        <Text style={{ color: "#FAFAFA" }}>Loading...</Text>
      </View>
    );
  }

 const handleNotificationPress = async (notification: any) => {
  if (!notification.read) {
    await markAsRead({ notificationId: notification._id });
  }

  switch (notification.type) {
    case "like":
    case "comment":
      if (notification.postId) {
        router.push(`/user/${notification.sender._id}`); // ✅ FIXED
      }
      break;

    case "follow":
      router.push(`/user/${notification.sender._id}`); // ✅ FIXED
      break;

    case "message":
      if (notification.conversationId) {
        router.push(`/chat/${notification.conversationId}`); // ✅ OK
      }
      break;
  }
};

  const getNotificationText = (notification: any) => {
    switch (notification.type) {
      case "like":
        return "liked your post";
      case "comment":
        return `commented: ${notification.comment || ""}`;
      case "follow":
        return "started following you";
      case "message":
        return "sent you a message";
      default:
        return "";
    }
  };

  const getTimeAgo = (timestamp: number) => {
    if (!timestamp) return "";
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d`;
    if (hours > 0) return `${hours}h`;
    if (minutes > 0) return `${minutes}m`;
    return "now";
  };

  const hasUnread = notifications.some(n => !n.read);

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <View
        style={{
          paddingTop: insets.top,
          paddingHorizontal: 16,
          paddingBottom: 12,
          borderBottomWidth: 0.5,
          borderBottomColor: "#262626",
          backgroundColor: "#000",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ color: "#FAFAFA", fontSize: 24, fontWeight: "700" }}>
            Activity
          </Text>
          
          {hasUnread && (
            <TouchableOpacity onPress={() => markAllAsRead()}>
              <Text style={{ color: COLORS.primary, fontSize: 14, fontWeight: "600" }}>
                Mark all as read
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ flexGrow: 1 }}
        ListEmptyComponent={
          <View style={{ alignItems: "center", paddingTop: 80 }}>
            <Ionicons name="notifications-off-outline" size={60} color="#262626" />
            <Text style={{ color: "#FAFAFA", fontSize: 18, fontWeight: "600", marginTop: 16 }}>
              No notifications yet
            </Text>
            <Text style={{ color: "#8E8E93", textAlign: "center", fontSize: 14, marginTop: 8 }}>
              When someone interacts with your{"\n"}content, you'll see it here
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => handleNotificationPress(item)}
            style={{
              flexDirection: "row",
              padding: 16,
              borderBottomWidth: 0.5,
              borderBottomColor: "#262626",
              backgroundColor: item.read ? "#000" : "rgba(0, 149, 246, 0.05)",
            }}
            activeOpacity={0.7}
          >
            <Image
              source={{ uri: item.sender.image }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                marginRight: 12,
              }}
            />

            <View style={{ flex: 1 }}>
              <Text style={{ color: "#FAFAFA", fontSize: 14, lineHeight: 20 }}>
                <Text style={{ fontWeight: "600" }}>
                  {item.sender.username}
                </Text>
                {" "}{getNotificationText(item)}
              </Text>
              <Text style={{ color: "#8E8E93", fontSize: 12, marginTop: 4 }}>
                {getTimeAgo(item.createdAt)}
              </Text>
            </View>

            {item.type === "like" && item.post && (
              <Image
                source={{ uri: item.post.imageUrl }}
                style={{
                  width: 44,
                  height: 44,
                  marginLeft: 12,
                }}
              />
            )}

            {!item.read && (
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: COLORS.primary,
                  marginLeft: 8,
                  alignSelf: "center",
                }}
              />
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}