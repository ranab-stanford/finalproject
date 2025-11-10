import { Stack } from "expo-router";
import { Platform, StyleSheet } from "react-native";
import Theme from "@/assets/theme";

export default function FeedStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: styles.header,
        headerTintColor: Theme.colors.textPrimary,
        headerTitleStyle: styles.headerTitle,
        headerTitleAlign: "center",
      }}
    >
      <Stack.Screen
        name="(tabs)"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="details"
        options={{
          title: "Comments",
          headerBackTitle: Platform.OS === "ios" ? "Back" : undefined,
        }}
      />
      <Stack.Screen
        name="newpost"
        options={{
          title: "New Post",
          presentation: "modal",
          headerTitleAlign: "center",
        }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: Theme.colors.backgroundPrimary,
  },
  headerTitle: {
    fontWeight: "bold",
  },
});
