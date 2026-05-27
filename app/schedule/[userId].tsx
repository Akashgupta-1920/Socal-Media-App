import { View, Text, TextInput, TouchableOpacity, ScrollView, Platform } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { COLORS } from "@/constants/theme";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";

export default function ScheduleMessageScreen() {
  const { userId } = useLocalSearchParams();
  const router = useRouter();
  
  const [content, setContent] = useState("");
  const [scheduledDate, setScheduledDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [messageType, setMessageType] = useState<"birthday_wish" | "custom">("custom");
  const [repeat, setRepeat] = useState<"none" | "yearly">("none");
  
  const receiver = useQuery(api.users.getUserById, { userId: userId as any });
  const scheduleMessage = useMutation(api.scheduledMessages.scheduleMessage);

  const handleSchedule = async () => {
    try {
      // For birthday wishes, set time to 12:00 AM
      let finalDate = scheduledDate;
      if (messageType === "birthday_wish") {
        finalDate = new Date(scheduledDate);
        finalDate.setHours(0, 0, 0, 0);
      }

      await scheduleMessage({
        receiverId: userId as any,
        content,
        scheduledFor: finalDate.getTime(),
        type: messageType,
        repeat: messageType === "birthday_wish" ? "yearly" : repeat,
      });

      alert("Message scheduled successfully!");
      router.back();
    } catch (error) {
      console.error(error);
      alert("Failed to schedule message");
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      const newDate = new Date(scheduledDate);
      newDate.setFullYear(selectedDate.getFullYear());
      newDate.setMonth(selectedDate.getMonth());
      newDate.setDate(selectedDate.getDate());
      setScheduledDate(newDate);
    }
  };

  const handleTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (selectedTime) {
      const newDate = new Date(scheduledDate);
      newDate.setHours(selectedTime.getHours());
      newDate.setMinutes(selectedTime.getMinutes());
      setScheduledDate(newDate);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }}>
      <View style={{ padding: 16 }}>
        {/* Header */}
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 24 }}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="close" size={28} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: "600", marginLeft: 16 }}>
            Schedule Message
          </Text>
        </View>

        {/* Receiver Info */}
        <View style={{ 
          flexDirection: "row", 
          alignItems: "center", 
          marginBottom: 24,
          backgroundColor: COLORS.surface,
          padding: 12,
          borderRadius: 12,
        }}>
          <View style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: COLORS.primary,
            justifyContent: "center",
            alignItems: "center",
            marginRight: 12,
          }}>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "600" }}>
              {receiver?.username?.[0]?.toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: "600" }}>
              {receiver?.fullname}
            </Text>
            <Text style={{ color: "#8E8E93", fontSize: 14 }}>
              @{receiver?.username}
            </Text>
          </View>
        </View>

        {/* Message Type */}
        <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: "600", marginBottom: 8 }}>
          Message Type
        </Text>
        <View style={{ flexDirection: "row", gap: 12, marginBottom: 24 }}>
          <TouchableOpacity
            onPress={() => setMessageType("birthday_wish")}
            style={{
              flex: 1,
              padding: 12,
              borderRadius: 12,
              backgroundColor: messageType === "birthday_wish" ? COLORS.primary : COLORS.surface,
              alignItems: "center",
            }}
          >
            <Text style={{ color: COLORS.white, fontSize: 24, marginBottom: 4 }}>🎂</Text>
            <Text style={{ color: COLORS.white, fontWeight: "600" }}>Birthday Wish</Text>
            <Text style={{ color: "#8E8E93", fontSize: 12, marginTop: 4 }}>
              Auto-sends at 12 AM
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setMessageType("custom")}
            style={{
              flex: 1,
              padding: 12,
              borderRadius: 12,
              backgroundColor: messageType === "custom" ? COLORS.primary : COLORS.surface,
              alignItems: "center",
            }}
          >
            <Text style={{ color: COLORS.white, fontSize: 24, marginBottom: 4 }}>📅</Text>
            <Text style={{ color: COLORS.white, fontWeight: "600" }}>Custom</Text>
            <Text style={{ color: "#8E8E93", fontSize: 12, marginTop: 4 }}>
              Choose date & time
            </Text>
          </TouchableOpacity>
        </View>

        {/* Date Picker */}
        <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: "600", marginBottom: 8 }}>
          {messageType === "birthday_wish" ? "Birthday Date" : "Delivery Date"}
        </Text>
        <TouchableOpacity
          onPress={() => setShowDatePicker(true)}
          style={{
            backgroundColor: COLORS.surface,
            padding: 16,
            borderRadius: 12,
            marginBottom: 16,
          }}
        >
          <Text style={{ color: COLORS.white, fontSize: 16 }}>
            {scheduledDate.toLocaleDateString()}
          </Text>
        </TouchableOpacity>

        {/* Time Picker (only for custom messages) */}
        {messageType === "custom" && (
          <>
            <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: "600", marginBottom: 8 }}>
              Delivery Time
            </Text>
            <TouchableOpacity
              onPress={() => setShowTimePicker(true)}
              style={{
                backgroundColor: COLORS.surface,
                padding: 16,
                borderRadius: 12,
                marginBottom: 16,
              }}
            >
              <Text style={{ color: COLORS.white, fontSize: 16 }}>
                {scheduledDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* Repeat Option */}
        {messageType !== "birthday_wish" && (
          <View style={{ marginBottom: 24 }}>
            <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: "600", marginBottom: 8 }}>
              Repeat
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <TouchableOpacity
                onPress={() => setRepeat("none")}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: repeat === "none" ? COLORS.primary : COLORS.surface,
                  alignItems: "center",
                }}
              >
                <Text style={{ color: COLORS.white }}>Once</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setRepeat("yearly")}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: repeat === "yearly" ? COLORS.primary : COLORS.surface,
                  alignItems: "center",
                }}
              >
                <Text style={{ color: COLORS.white }}>Yearly</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Message Input */}
        <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: "600", marginBottom: 8 }}>
          Message
        </Text>
        <TextInput
          value={content}
          onChangeText={setContent}
          placeholder={messageType === "birthday_wish" ? "Happy Birthday! 🎉..." : "Type your message..."}
          placeholderTextColor="#8E8E93"
          multiline
          numberOfLines={4}
          style={{
            backgroundColor: COLORS.surface,
            color: COLORS.white,
            padding: 16,
            borderRadius: 12,
            fontSize: 16,
            minHeight: 120,
            textAlignVertical: "top",
            marginBottom: 24,
          }}
        />

        {/* Schedule Button */}
        <TouchableOpacity
          onPress={handleSchedule}
          disabled={!content.trim()}
          style={{
            backgroundColor: content.trim() ? COLORS.primary : COLORS.surface,
            padding: 16,
            borderRadius: 12,
            alignItems: "center",
            marginBottom: 32,
          }}
        >
          <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: "600" }}>
            Schedule Message
          </Text>
        </TouchableOpacity>

        {/* Date/Time Pickers */}
        {showDatePicker && (
          <DateTimePicker
            value={scheduledDate}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={handleDateChange}
            minimumDate={new Date()}
          />
        )}

        {showTimePicker && (
          <DateTimePicker
            value={scheduledDate}
            mode="time"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={handleTimeChange}
          />
        )}
      </View>
    </ScrollView>
  );
}