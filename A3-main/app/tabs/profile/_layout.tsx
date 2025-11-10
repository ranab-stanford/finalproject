import { Stack } from "expo-router";
import { StyleSheet } from "react-native";
import Theme from "@/assets/theme";

export default function ProfileLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: styles.header,
        headerTintColor: Theme.colors.textPrimary,
        headerTitleStyle: styles.headerTitle,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "Profile",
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
