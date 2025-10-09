import React, { useState } from "react";
import { 
  View, 
  StyleSheet, 
  Image, 
  Dimensions,
  Text,
  Pressable,
} from "react-native";
import Profiles from "../../assets/Profiles";
import { Themes } from "../../assets/Themes";
import Icons from "../../assets/Icons";

const windowHeight = Dimensions.get("window").height;

type Theme = (typeof Themes)["light"] | (typeof Themes)["dark"];

const Body = ({ theme, isDark }: { theme: Theme; isDark: boolean }) => {
  const [liked, setLiked] = useState(false);
  const press = () => {
    setLiked(!liked);
  };

  const borderColor = theme.border;

  const likeSrc = liked
    ? (isDark ? Icons.likeOn.dark : Icons.likeOn.light)
    : (isDark ? Icons.likeOff.dark : Icons.likeOff.light);

  const playerSrc = isDark ? Icons.player.dark : Icons.player.light;
  const waveSrc = isDark ? Icons.audioWave.dark : Icons.audioWave.light;

  return (
    <View style={styles.container}>
      <View style={[styles.container_photo, { borderColor }]}>
        <View style={[styles.whiteBox, { backgroundColor: theme.bgSecondary }]}>
          <Text style={[styles.introduction, { color: theme.text }]}>Me and my best friend</Text>
        </View>
        <Image source={Profiles.landay.image} style={styles.image} />
        <Pressable style={[styles.whiteCircle, { backgroundColor: theme.bgSecondary }]} onPress={press}>
          <Image source={likeSrc} style={styles.likeIcon} />
        </Pressable>
      </View>
      <View style={[styles.container_audio, { borderColor, backgroundColor: theme.bgSecondary }]}>
        <Text style={[styles.hotTake, { color: theme.text }]}>My hottest take</Text>
        <View style={styles.container_player}>
          <Image source={playerSrc} style={styles.lightIcon} />
          <Image source={waveSrc} style={styles.audioIcon} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  container_audio: {
    borderRadius: 12,
    borderWidth: 1.5,
    width: 300,
    padding: 15,
  },
  container_player: { 
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  lightIcon: {
    height: 50,
    width: 50,
    marginRight: 10,
  },
  audioIcon: {
    height: 40,
    resizeMode: "contain",
    flexShrink: 1,
  },
  container_photo: {
    margin: windowHeight*0.03,
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1.5,
  },
  likeIcon: {
    height: 35,
    aspectRatio: 1,
  },
  whiteCircle: {
    borderRadius: 100,
    position: "absolute",
    bottom: 0,
    right: 0,
    margin: 10,
    width: 60,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  introduction: {
    fontFamily: "Sydney-Bold",
    fontSize: 20,
    marginLeft: 16,
  },
  hotTake: {
    fontFamily: "Sydney-Bold",
    fontSize: 20,
    marginBottom: 15,
  },
  whiteBox: {
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    height: 70,
    width: 300,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  image: {
    height: 300,
    aspectRatio: 1,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
});

export default Body;
