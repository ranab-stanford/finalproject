import { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  Pressable,
  Image,
  StatusBar,
  FlatList,
  ActivityIndicator,
  View,
  TextInput,
} from "react-native";
import { SafeAreaView, SafeAreaProvider } from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";

import getEnv from "./utils/env";
import { Themes } from "./assets/Themes";
import { useSpotifyAuth } from "./utils/useSpotifyAuth";

import { Track } from "./utils/types";
import { getMyTopTracks, getAlbumTracks, searchTracks } from "./utils/apiOptions"; 

import Song from "./components/Song";

WebBrowser.maybeCompleteAuthSession();

export default function App() {
  const [token, setToken] = useState<string | null>(null);

  /****** PART 2: Authentication */

  const { authResponse, getSpotifyAuth } = useSpotifyAuth();

  useEffect(() => {
    if (authResponse && authResponse.access_token) {
      setToken(authResponse.access_token);
      console.log("access token:", authResponse.access_token);
    }
  }, [authResponse] ) ;
  
  /***** END PART 2: Authentication */

  /****** PART 3: Get Tracks */

  const [tracks, setTracks] = useState<Track[] | null>(null);
  const {ALBUM_ID, SPOTIFY_API: {TOP_TRACKS_API, ALBUM_TRACK_API_GETTER},} = getEnv();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const handleSearch = () => {
    if (token && searchQuery.trim()) {
      setIsSearching(true);
      searchTracks(searchQuery, token).then((results) => {
        if (results) {
          setTracks(results);
        }
        setIsSearching(false);
      });
    }
  };


  useEffect(() => {
    if (token && !isLoading) {
      setIsLoading(true); 
      getMyTopTracks(token).then((newTracks) => {
        if (newTracks) {
          setTracks(newTracks);
        }
        setIsLoading(false);
      });
    } 
  }, [token]);
  
  /***** END PART 3: Get Tracks */
  /****** PART 4: Display Song List. See also Song.tsx */

  let content = null;
  if (!token) {
    content = (
      <Pressable style={styles.authButton} onPress={() => getSpotifyAuth()}>
        <Image
          source={require("./assets/spotify-logo.png")}
          style={styles.authButtonIcon}
        />
        <Text style={styles.authButtonText}>Connect with Spotify</Text>
      </Pressable>
    );
  } else {

    content = (
      <View style={styles.contentContainer}>
        <Text style={styles.headerText}>My Top Tracks</Text>
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search for tracks..."
            placeholderTextColor={Themes.colors.gray}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <Pressable 
            style={styles.searchButton} 
            onPress={handleSearch}
            disabled={isSearching}
          >
            <Text style={styles.searchButtonText}>Search</Text>
          </Pressable>
        </View>
        
        {isSearching ? (
          <ActivityIndicator size="large" color={Themes.colors.spotify} />
        ) : (
          <FlatList
            data={tracks}
            renderItem={({ item, index }) => <Song index={index} track={item} />}
            keyExtractor={(item, index) => index.toString()}
            style={styles.list}
            ListFooterComponent={() => 
              isLoading ? (
                <ActivityIndicator size="large" color={Themes.colors.spotify} />
              ) : null
            }
          />
        )}
      </View>
    );
  }
  /***** END PART 4: Display Song List. See also Song.tsx */

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        {content}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Themes.colors.background,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
  },
  authButton: {
    flexDirection: "row",
    gap: 5,
    borderRadius: 40,
    padding: 12,
    backgroundColor: Themes.colors.spotify,
    alignItems: "center",
    justifyContent: "center",
  },
  authButtonText: {
    fontSize: 12,
    fontWeight: "bold",
    color: Themes.colors.white,
    textTransform: "uppercase",
    textAlign: "center",
  },
  authButtonIcon: {
    height: 15,
    width: 15,
  },
  text: {
    color: Themes.colors.white,
  },
  contentContainer: {
    flex: 1,
    width: '100%',
    paddingTop: 10,
  },
  headerText: {
    color: Themes.colors.white,
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    height: 40,
    backgroundColor: '#333',
    color: Themes.colors.white,
    borderRadius: 20,
    paddingHorizontal: 16,
    marginRight: 8,
  },
  searchButton: {
    backgroundColor: Themes.colors.spotify,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  searchButtonText: {
    color: Themes.colors.white,
    fontWeight: 'bold',
  },
  list: {
    width: '100%',
  },
});
