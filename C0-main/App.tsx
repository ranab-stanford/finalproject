// IMPORTING things we need!
// View, Text, Image, and StyleSheet are core building blocks for React Native apps.
import React, {useState} from 'react';
import { Image, StyleSheet, Text, View, Pressable, ScrollView} from 'react-native';


// EXPORTING something we build!
// Remember, UI Components are functions under the hood and they return JSX (UI). This App component returns a "SafeAreaView" with more components nested underneath.
export default function App() {
  // Feel free to edit anything starting here! --------------------------------------------
  const welcomeMessage: string = "Hi, I'm Rana.";
  const [toggled, setToggled] = useState(false);
  const IMAGES =[
    require('./assets/rana1.png'),
    require('./assets/rana2.png'),
    require('./assets/rana3.png'),
    require('./assets/rana4.png'),
    require('./assets/rana5.png'),
  ];

  return (

    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.imageContainer}>
        <Image style={styles.logo} source={require('./assets/rana.png')} />
        <Image style={styles.logo} source={require('./assets/rana.png')} />
        <Image style={styles.logo} source={require('./assets/rana.png')} />
        <Image style={styles.logo} source={require('./assets/rana.png')} />
      </View>
      <Text style={styles.title}>{welcomeMessage}</Text>
      <View style={styles.imageContainer}>
        <Pressable onPress={() => setToggled(!toggled)}>
          <Image 
            style={styles.newimg} 
            source={
              toggled
                ? require('./assets/terminator.jpg') 
                : require('./assets/ranaa.png')
            }
              
            />
        </Pressable>
      </View>
      <Text style={styles.caption}>***this used to be my slack profile picture at my internship</Text>
      <Text style={styles.paragraph}>⬆️ tap me ⬆️</Text>
      <Text style={styles.leftText}>Some fun facts about me:</Text>
      <Text style={styles.leftTextBullets}>
        {'\u2022'} I'm a senior studying Computer Science and Product Design (Individually Designed Major){'\n'}
        {'\u2022'} Some of my hobbies include: playing guitar, skateboarding, djing, dancing (horribly), and eating gummy bears {'\n'}
        {'\u2022'}When I was 10, I accidentally sawed off part of my fingerpad while building a bunk bed {'\n'}
      </Text>
      <View style={styles.gallery}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
        >
          {IMAGES.map((src, i) => (
            <Image key={i} source={src} style={styles.galleryImage} />
          ))}
        </ScrollView>
          
      </View>

      

    </ScrollView>
  );
}


// STYLING for our app!
// Here, we define all the styling that we use in our app. 
// The format is always "const styles = StyleSheet.create({...})". 
// The "styles" object contains style objects. We can access a style X with "styles.X". 
// We will learn more about styles and the "StyleSheet" component next Tuesday :-)
const styles = StyleSheet.create({
  container: {
    flex: 1, // We'll learn about "flex" and other flexbox properties in class!
    flexDirection: 'column', // Try: 'row' or 'column'
    alignItems: 'center', // Try: 'flex-start' or 'center' or 'flex-end' 
    justifyContent: 'flex-start', // Try: 'flex-start' or 'flex-end' or 'space-between' or 'space-around' or 'space evenly'
    backgroundColor: '#000000', // Try different color hex codes!
    padding: 10, // Try changing this value!
    paddingBottom: 400, 
  },
  imageContainer: {
    flexDirection: 'row',
  },
  title: {
    fontSize: 48, // Try changing this value!
    fontWeight: 'bold', // Try: 'light' or 'normal' or 'bold'
    textAlign: 'center',
    color: '#ffffff', 
    marginTop: 12,
  },
  paragraph: {
    // Try changing these values!
    margin: 12,
    fontSize: 18,
    textAlign: 'center',
    color: '#ffffff'
  },
  logo: {
    // Try changing these values!
    height: 128,
    width: 128,
    margin: 12,
    borderRadius: 100,
  },
  newimg: {
    height: 256,
    width: 256,
    margin: 12,
  },
  caption: {
    margin: 0,
    fontSize: 8,
    textAlign: 'center',
    color: '#ffffff'
  }, 
  leftText: {
    textAlign: 'left',
    alignSelf: 'flex-start',
    marginLeft: 24, 
    fontSize: 20,
    color: '#ffffff',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  leftTextBullets: {
    textAlign: 'left',
    alignSelf: 'flex-start',
    marginLeft: 24, 
    fontSize: 14,
    color: '#ffffff',
  },
  gallery: { 
    height: 280 
  },
  galleryImage: { 
    height: 90, 
    width: 90,
    resizeMode: 'cover' 
  },


});