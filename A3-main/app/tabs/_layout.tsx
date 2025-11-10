import { Tabs } from "expo-router";
import { StyleSheet } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import Theme from "@/assets/theme";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        lazy: false,
        tabBarActiveTintColor: Theme.colors.textPrimary,
        tabBarInactiveTintColor: Theme.colors.textSecondary,
        tabBarStyle: styles.tabBar,
        headerStyle: styles.header,
        headerTintColor: Theme.colors.textPrimary,
      }}
    >
      <Tabs.Screen
        name="feed"
        options={{
          title: "Feed",
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="beehive-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <FontAwesome name="user" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Theme.colors.backgroundPrimary,
    borderTopColor: Theme.colors.tabBarBorder,
  },
  header: {
    backgroundColor: Theme.colors.backgroundPrimary,
  },
});
