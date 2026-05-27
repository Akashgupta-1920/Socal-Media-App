import { View, Text, Image, TouchableOpacity, Dimensions, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useState, useEffect } from "react";
import { COLORS } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width, height } = Dimensions.get("window");

export default function StoryViewer() {
  const { userId } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(0);
  
  const storiesData = useQuery(api.stories.getStories);
  const viewStory = useMutation(api.stories.viewStory);
  
  const userStories = storiesData?.find(s => s.user._id === userId);
  
  useEffect(() => {
    if (userStories && userStories.stories[currentIndex]) {
      const story = userStories.stories[currentIndex];
      if (!story.hasViewed) {
        viewStory({ storyId: story._id });
      }
    }
  }, [currentIndex, userStories]);

  useEffect(() => {
    // Auto advance stories
    if (userStories && currentIndex < userStories.stories.length - 1) {
      const timer = setTimeout(() => {
        setCurrentIndex(prev => prev + 1);
      }, 5000);
      
      return () => clearTimeout(timer);
    } else if (userStories && currentIndex === userStories.stories.length - 1) {
      // Close after last story
      const timer = setTimeout(() => {
        router.back();
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [currentIndex, userStories]);

  if (!userStories) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#000" }}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  const currentStory = userStories.stories[currentIndex];

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      {/* Progress bars */}
      <View style={{
        position: "absolute",
        top: insets.top,
        left: 0,
        right: 0,
        flexDirection: "row",
        paddingHorizontal: 8,
        gap: 4,
        zIndex: 10,
      }}>
        {userStories.stories.map((story, index) => (
          <View
            key={story._id}
            style={{
              flex: 1,
              height: 2,
              backgroundColor: "rgba(255,255,255,0.3)",
              overflow: "hidden",
            }}
          >
            <View
              style={{
                width: index < currentIndex ? "100%" : 
                       index === currentIndex ? "100%" : "0%",
                height: "100%",
                backgroundColor: COLORS.white,
              }}
            />
          </View>
        ))}
      </View>

      {/* Header */}
      <View style={{
        position: "absolute",
        top: insets.top + 10,
        left: 0,
        right: 0,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        zIndex: 10,
      }}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={COLORS.white} />
        </TouchableOpacity>
        
        <View style={{ flexDirection: "row", alignItems: "center", marginLeft: 16 }}>
          {userStories.user.image && (
            <Image
              source={{ uri: userStories.user.image }}
              style={{ width: 32, height: 32, borderRadius: 16, marginRight: 8 }}
            />
          )}
          <Text style={{ color: COLORS.white, fontWeight: "600" }}>
            {userStories.user.username}
          </Text>
          <Text style={{ color: "rgba(255,255,255,0.6)", marginLeft: 8, fontSize: 12 }}>
            {new Date(currentStory.createdAt).toLocaleTimeString([], { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </Text>
        </View>
      </View>

      {/* Story Image */}
      <Image
        source={{ uri: currentStory.imageUrl }}
        style={{ width, height }}
        resizeMode="contain"
      />

      {/* Caption */}
      {currentStory.caption && (
        <View style={{
          position: "absolute",
          bottom: insets.bottom + 20,
          left: 16,
          right: 16,
          backgroundColor: "rgba(0,0,0,0.5)",
          padding: 12,
          borderRadius: 8,
        }}>
          <Text style={{ color: COLORS.white }}>{currentStory.caption}</Text>
        </View>
      )}

      {/* Navigation tap areas */}
      <TouchableOpacity
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: width / 3,
        }}
        onPress={() => {
          if (currentIndex > 0) {
            setCurrentIndex(prev => prev - 1);
          }
        }}
      />
      
      <TouchableOpacity
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          bottom: 0,
          width: width / 3,
        }}
        onPress={() => {
          if (currentIndex < userStories.stories.length - 1) {
            setCurrentIndex(prev => prev + 1);
          } else {
            router.back();
          }
        }}
      />
    </View>
  );
}