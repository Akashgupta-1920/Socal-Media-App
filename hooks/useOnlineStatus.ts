import { useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppState } from "react-native";

export function useOnlineStatus() {
  const updateOnlineStatus = useMutation(api.users.updateOnlineStatus);

  useEffect(() => {
    // Set user as online when app starts
    updateOnlineStatus({ isOnline: true });

    // Handle app state changes
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      updateOnlineStatus({ isOnline: nextAppState === "active" });
    });

    // Set user as offline when component unmounts
    return () => {
      subscription.remove();
      updateOnlineStatus({ isOnline: false });
    };
  }, []);
}