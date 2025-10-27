import React from 'react';
import { View, Text, StyleSheet, Dimensions, Image } from 'react-native';

const windowHeight = Dimensions.get('window').height;

export default function Header() {
  return (
    <View style={styles.header}>
      <Text style={styles.titleText}>550 Menu</Text>
      <Image
        source={require('../assets/IMG_1116.jpg')}
        style={styles.image}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: windowHeight * 0.08,
    alignItems: 'center',
  },
  titleText: {
    fontFamily: 'papyrus',
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  image: {
    width: 300,
    height: 200,
    borderRadius: 12,
  },
});
