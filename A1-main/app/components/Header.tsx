import { StyleSheet, View, Text, Image, Dimensions, Pressable } from "react-native";

import Profiles from "../../assets/Profiles";
import { Themes } from "../../assets/Themes";
import Icons from "../../assets/Icons";

const windowWidth = Dimensions.get("window").width;
const windowHeight = Dimensions.get("window").height;

const Header = ({ isDark, toggleTheme }: { isDark: boolean; toggleTheme: () => void }) => {
  return (
    <View style={styles.header}>
      <View style={styles.nameAndPronoun}>
        <Text style={[styles.name, { color: isDark ? Themes.dark.text : Themes.light.text }]}>{Profiles.landay.name}</Text>
        <Text style={[styles.pronouns, { color: isDark ? Themes.dark.text : Themes.light.text }]}>{Profiles.landay.pronouns}</Text>
      </View>
      <Pressable onPress={toggleTheme} hitSlop={10}>
        <Image
          source={isDark ? Icons.moon : Icons.sun}
          style={styles.headerIcon}
        />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  headerIcon: {
    height: windowWidth * 0.1,
    width: windowWidth * 0.1,
  },
  header: {
    flexDirection: "row",
    paddingTop: windowHeight * 0.1,
    paddingHorizontal: windowHeight * 0.03,
    justifyContent: "space-between",
    width: "100%",
    alignItems: "center",
  },
  name: {
    fontFamily: "Sydney-Bold",
    fontSize: 32,
  },
  pronouns: {
    fontFamily: "Sydney",
    fontSize: 16,
  },
  nameAndPronoun: {
    alignItems: "flex-start",
  },
});

export default Header;
