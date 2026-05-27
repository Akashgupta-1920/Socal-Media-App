import { View, Text, ScrollView, TouchableOpacity, Image, ActivityIndicator } from "react-native";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { styles } from "@/styles/feed.styles";
import { COLORS } from "@/constants/theme";
import { useRouter } from "expo-router";
import { useAuth } from "@clerk/clerk-expo";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react"; // ✅ Add useState import
import { Id } from "@/convex/_generated/dataModel";

const StoriesSection = () => {
  const router = useRouter();
  const { userId } = useAuth();
  const [isUploading, setIsUploading] = useState(false); // ✅ Define state
  
  const storiesData = useQuery(api.stories.getStories);
  const generateUploadUrl = useMutation(api.stories.generateUploadUrl);
  const createStory = useMutation(api.stories.createStory);
  
  const currentUser = useQuery(
    api.users.getUserByClerkId,
    userId ? { clerkId: userId } : "skip"
  );

  if (!storiesData || !currentUser) {
    return (
      <View style={styles.storiesContainer}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

const handleAddStory = async () => {
  try {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (!permissionResult.granted) {
      alert("Permission to access camera roll is required!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [9, 16],
      quality: 1,
    });

    if (!result.canceled) {
      setIsUploading(true);

      // Step 1: Get upload URL
      const uploadUrl = await generateUploadUrl();
      console.log("Upload URL:", uploadUrl);

      // Step 2: Upload the image and get the storageId from response
      const response = await fetch(result.assets[0].uri);
      const blob = await response.blob();
      
      const uploadResponse = await fetch(uploadUrl, {
        method: "POST",
        body: blob,
        headers: {
          "Content-Type": result.assets[0].mimeType || "image/jpeg",
        },
      });

      if (!uploadResponse.ok) {
        throw new Error(`Upload failed: ${uploadResponse.status}`);
      }

      // ✅ Step 3: Get storageId from the upload response
      const responseData = await uploadResponse.json();
      console.log("Upload response:", responseData);
      
      const storageId = responseData.storageId;
      
      if (!storageId) {
        console.error("Response data:", responseData);
        throw new Error("No storageId in upload response");
      }

      console.log("Got storageId:", storageId);

      // Step 4: Create story with the storageId
      await createStory({
        storageId: storageId as Id<"_storage">,
        caption: "My Story",
      });

      setIsUploading(false);
      alert("Story created successfully!");
    }
  } catch (error) {
    console.error("Error adding story:", error);
    setIsUploading(false);
    alert("Failed to add story. Please try again.");
  }
};

  return (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false} 
      style={styles.storiesContainer}
    >
      {/* Add Story Button */}
      <TouchableOpacity 
        style={styles.storyWrapper}
        onPress={handleAddStory}
        disabled={isUploading}
      >
        <View style={[styles.storyRing, styles.noStory]}>
          {isUploading ? (
            <ActivityIndicator color={COLORS.primary} style={styles.storyAvatar} />
          ) : (
            <>
              {currentUser.image ? (
                <Image source={{ uri: currentUser.image }} style={styles.storyAvatar} />
              ) : (
                <View style={[styles.storyAvatar, { 
                  backgroundColor: COLORS.surface,
                  justifyContent: "center",
                  alignItems: "center" 
                }]}>
                  <Text style={{ color: COLORS.white, fontSize: 20 }}>
                    {currentUser.username?.[0]?.toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={{
                position: "absolute",
                bottom: -2,
                right: -2,
                backgroundColor: COLORS.primary,
                borderRadius: 15,
                width: 20,
                height: 20,
                justifyContent: "center",
                alignItems: "center",
                borderWidth: 2,
                borderColor: COLORS.background,
              }}>
                <Ionicons name="add" size={14} color={COLORS.white} />
              </View>
            </>
          )}
        </View>
        <Text style={styles.storyUsername}>
          {isUploading ? "Uploading..." : "Your Story"}
        </Text>
      </TouchableOpacity>

      {/* Other users' stories */}
      {storiesData.map((userStories) => {
        if (userStories.user._id === currentUser._id) return null;
        
        return (
          <TouchableOpacity 
            key={userStories.user._id}
            style={styles.storyWrapper}
            onPress={() => router.push({
              pathname: "/story/[userId]",
              params: { userId: userStories.user._id }
            })}
          >
            <View style={[
              styles.storyRing, 
              !userStories.hasUnviewed && styles.noStory
            ]}>
              {userStories.user.image ? (
                <Image 
                  source={{ uri: userStories.user.image }} 
                  style={styles.storyAvatar} 
                />
              ) : (
                <View style={[styles.storyAvatar, { 
                  backgroundColor: COLORS.surface,
                  justifyContent: "center",
                  alignItems: "center" 
                }]}>
                  <Text style={{ color: COLORS.white, fontSize: 20 }}>
                    {userStories.user.username?.[0]?.toUpperCase()}
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.storyUsername} numberOfLines={1}>
              {userStories.user.username}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

export default StoriesSection;