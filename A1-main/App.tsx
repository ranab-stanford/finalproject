import { useCallback, useState } from "react";
import { StyleSheet, View, StatusBar } from "react-native";

import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";

import { Themes } from "./assets/Themes";
import Header from "./app/components/Header";
import Body from "./app/components/Body";
import Footer from "./app/components/Footer";

SplashScreen.preventAutoHideAsync();

export default function App() {
  const [fontsLoaded] = useFonts({
    Sydney: require("./assets/Fonts/Sydney-Serial-Regular.ttf"),
    "Sydney-Bold": require("./assets/Fonts/Sydney-Serial-Bold.ttf"),
  });

  const [isDark, setIsDark] = useState(false);
  const theme = isDark ? Themes.dark : Themes.light;

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  StatusBar.setBarStyle(theme.statusBar);

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]} onLayout={onLayoutRootView}>
      <Header isDark={isDark} toggleTheme={() => setIsDark(!isDark)} />
      <Body theme={theme} isDark={isDark} />
      <Footer theme={theme} isDark={isDark} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
  },
});
