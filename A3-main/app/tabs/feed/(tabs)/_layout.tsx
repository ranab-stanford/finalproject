import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { withLayoutContext } from 'expo-router';
import { View, Text, StyleSheet } from 'react-native';
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import Theme from "@/assets/theme";

const { Navigator } = createMaterialTopTabNavigator();

export const MaterialTopTabs = withLayoutContext(Navigator);

export default function TopTabsLayout() {
  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <MaterialCommunityIcons
          name="bee"
          size={32}
          color={Theme.colors.iconHighlighted}
        />
        <Text style={styles.headerTitle}>Fizz</Text>
      </View>
      <MaterialTopTabs
        screenOptions={{
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: Theme.colors.textHighlighted,
          tabBarInactiveTintColor: Theme.colors.textSecondary,
          tabBarIndicatorStyle: styles.tabBarIndicator,
          tabBarLabelStyle: styles.tabBarLabel,
        }}
        initialRouteName="new"
      >
        <MaterialTopTabs.Screen
          name="new"
          options={{
            title: "New",
          }}
        />
        <MaterialTopTabs.Screen
          name="top"
          options={{
            title: "Top",
          }}
        />
      </MaterialTopTabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.backgroundPrimary,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.backgroundPrimary,
    paddingTop: 50,
    paddingBottom: 10,
    gap: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  tabBar: {
    backgroundColor: Theme.colors.backgroundPrimary,
  },
  tabBarIndicator: {
    backgroundColor: Theme.colors.iconHighlighted,
  },
  tabBarLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    textTransform: 'none',
  },
});
