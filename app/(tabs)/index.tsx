import { Loader } from "@/components/Loader";
import Post from "@/components/Post";
import StoriesSection from "@/components/Stories";
import { COLORS } from "@/constants/theme";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from "react-native";
import { styles } from "../../styles/feed.styles";
import { useState } from "react";
import { useRouter } from "expo-router";


export default function Index() {
  const router = useRouter();
  const { signOut } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const posts = useQuery(api.posts.getFeedPosts);

  if (posts === undefined) return <Loader />;
  if (posts.length === 0) return <NoPostsFound />;

  // this does nothing
  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 2000);
  };

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>spotlight</Text>

        <View style={{ flexDirection: "row", gap: 15 }}>
  {/* 💬 CHAT ICON */}
<TouchableOpacity
  onPress={() => router.push("/chat")}
  style={{
    backgroundColor: COLORS.primary,
    padding: 10,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
  }}
>
  <Ionicons name="chatbubble-ellipses-outline" size={24} color={COLORS.white} />
</TouchableOpacity>

  {/* 🔔 (optional later) */}
  {/* <Ionicons name="heart-outline" size={24} color={COLORS.white} /> */}

  {/* 🚪 LOGOUT
  <TouchableOpacity onPress={() => signOut()}>
    <Ionicons name="log-out-outline" size={24} color={COLORS.white} />
  </TouchableOpacity> */}
</View>
      </View>

      <FlatList
        data={posts}
        renderItem={({ item }) => <Post post={item} />}
        keyExtractor={(item) => item._id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 60 }}
        ListHeaderComponent={<StoriesSection />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
      />
    </View>
  );
}

const NoPostsFound = () => (
  <View
    style={{
      flex: 1,
      backgroundColor: COLORS.background,
      justifyContent: "center",
      alignItems: "center",
    }}
  >
    <Text style={{ fontSize: 20, color: COLORS.primary }}>No posts yet</Text>
  </View>
);
