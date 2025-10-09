import {
  StyleSheet,
  Text,
  View,
  Image,
  Dimensions,
} from "react-native";
import { Icons, Themes } from "../../assets/Themes";

const windowWidth = Dimensions.get("window").width;

type Theme = (typeof Themes)["light"] | (typeof Themes)["dark"];

const Footer = ({ theme, isDark }: { theme: Theme; isDark: boolean }) => {
  const navBg = theme.navigation;
  const labelColor = theme.textSecondary;
  const discoverSrc = isDark ? Icons.discover.dark : Icons.discover.light;
  const heartSrc = isDark ? Icons.heart.dark : Icons.heart.light;
  const messagesSrc = isDark ? Icons.messages.dark : Icons.messages.light;

  return (
    <View style={[styles.navigationContainer, { backgroundColor: navBg, width: windowWidth }]}>
      <View style={styles.iconContainer}>
        <Image source={discoverSrc} style={styles.discoverIcon} />
        <Text style={[styles.buttonName, { color: labelColor }]}>Discover</Text>
      </View>
      <View style={styles.iconContainer}>
        <Image source={heartSrc} style={styles.heartIcon} />
        <Text style={[styles.buttonName, { color: labelColor }]}>Matches</Text>
      </View>
      <View style={styles.iconContainer}>
        <Image source={messagesSrc} style={styles.messagesIcon} />
        <Text style={[styles.buttonName, { color: labelColor }]}>DMs</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  navigationContainer: {
    bottom: 0,
    position: "absolute",
    flexDirection: "row",
    padding: 10,
  },
  discoverIcon: {
    height: 30,
    resizeMode: "contain",
  },
  heartIcon: {
    height: 30,
    resizeMode: "contain",
  },
  messagesIcon: {
    height: 30,
    resizeMode: "contain",
  },
  iconContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "column",
  },
  buttonName: {
    fontFamily: "Sydney",
    fontSize: 16,
    marginTop: 8,
  },
});

export default Footer;
