import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, Image, Animated, Easing } from 'react-native';
import { useState, useRef, useEffect } from 'react';
import { NavigationContainer, DefaultTheme as NavigationDefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { User } from '@supabase/supabase-js';
import { YOUTUBE_API_KEY } from './config';
import axios from 'axios';
import { supabase } from './utils/supabase';
import { ForYouStackParamList, BottomTabParamList, ThumbnailItem, VideoDetails, Colors } from './types';
import { DiscoverScreen } from './screens/DiscoverScreen';
import { MyDJCollectionScreen } from './screens/MyDJCollectionScreen';
import { FeedScreen } from './screens/FeedScreen';

const ForYouStack = createNativeStackNavigator<ForYouStackParamList>();
const BottomTab = createBottomTabNavigator<BottomTabParamList>();

export default function App() {
  // Always use dark mode regardless of system settings
  const theme = Colors.dark;
  
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [authError, setAuthError] = useState('');
  const [validationMessage, setValidationMessage] = useState('');
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [thumbnails, setThumbnails] = useState<ThumbnailItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [savedVideos, setSavedVideos] = useState<ThumbnailItem[]>([]);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [currentlyPlayingItem, setCurrentlyPlayingItem] = useState<ThumbnailItem | null>(null);
  
  // Animation value for rotation
  const spinValue = useRef(new Animated.Value(0)).current;
  
  // Start spinning animation
  const startSpinning = () => {
    spinValue.setValue(0);
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 3000, // One rotation takes 3 seconds
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  };
  
  // Stop spinning animation
  const stopSpinning = () => {
    spinValue.stopAnimation();
  };
  
  // We'll control the spinning animation directly from the onChangeState handlers
  // instead of using this effect, but we'll keep the cleanup
  useEffect(() => {
    return () => {
      // Cleanup animation when component unmounts
      stopSpinning();
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      // Check if user already has a session
      const { data: sessionData } = await supabase.auth.getSession();
      
      if (!isMounted) return;
      
      if (sessionData.session?.user) {
        // User already has a session
        setUser(sessionData.session.user);
        setAuthMessage('Your collection is saved on this device');
      } else {
        // No session, create anonymous user automatically
        setAuthLoading(true);
        const { data: anonData, error } = await supabase.auth.signInAnonymously();
        
        if (!isMounted) return;
        
        if (error) {
          setAuthError('Unable to initialize app. Please restart.');
          console.error('Anonymous sign-in error:', error);
        } else if (anonData.user) {
          setUser(anonData.user);
          setAuthMessage('Your collection is saved on this device');
        }
        setAuthLoading(false);
      }
    };

    initAuth();

    // Listen for auth state changes
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isMounted) {
        setUser(session?.user ?? null);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load saved videos when user is authenticated
  useEffect(() => {
    if (user) {
      loadSavedVideosFromDatabase();
    }
  }, [user]);

  const extractVideoId = (url: string): string | null => {
    try {
      // Try to create a URL object
      let urlObj;
      try {
        urlObj = new URL(url);
      } catch (e) {
        // If URL is not properly formatted, try adding https://
        try {
          urlObj = new URL(`https://${url}`);
        } catch (e2) {
          console.error('Invalid URL format:', url);
          return null;
        }
      }
      
      // Extract from youtu.be short links
      if (urlObj.hostname === 'youtu.be') {
        return urlObj.pathname.substring(1);
      }
      
      // Extract from youtube.com domain
      if (urlObj.hostname === 'youtube.com' || urlObj.hostname === 'www.youtube.com') {
        // Handle watch URLs
        if (urlObj.pathname === '/watch') {
          const videoParam = urlObj.searchParams.get('v');
          if (videoParam) return videoParam;
        }
        
        // Handle /v/ URLs
        if (urlObj.pathname.startsWith('/v/')) {
          return urlObj.pathname.split('/')[2];
        }
        
        // Handle embed URLs
        if (urlObj.pathname.startsWith('/embed/')) {
          return urlObj.pathname.split('/')[2];
        }
      }
      
      // If we couldn't extract using URL object, try regex as fallback
      const fallbackRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
      const match = url.match(fallbackRegex);
      
      return match ? match[1] : null;
    } catch (error) {
      console.error('Error extracting YouTube video ID:', error);
      return null;
    }
  };

  const validateYoutubeUrl = (url: string) => {
    // Check if the URL is a valid YouTube URL
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+/;
    return youtubeRegex.test(url);
  };

  const fetchThumbnail = async (videoId: string) => {
    setLoading(true);
    try {
      const response = await axios.get('https://www.googleapis.com/youtube/v3/videos', {
        params: {
          part: 'snippet',
          id: videoId,
          key: YOUTUBE_API_KEY
        }
      });
      
      const data = response.data;
      
      if (data.items && data.items.length > 0) {
        // Get the highest quality thumbnail available
        const videoThumbnails = data.items[0].snippet.thumbnails;
        const highestQuality = 
          videoThumbnails.maxres || 
          videoThumbnails.high || 
          videoThumbnails.medium || 
          videoThumbnails.standard || 
          videoThumbnails.default;
        
        const videoTitle = data.items[0].snippet.title;
        
        // Create video object
        const videoObject = {
          id: videoId,
          url: highestQuality.url,
          title: videoTitle
        };
        
        // Add the new thumbnail to the array
        setThumbnails(prevThumbnails => [
          ...prevThumbnails,
          videoObject
        ]);
        
        setValidationMessage('DJ set found! Click + to add to your collection.');
      } else {
        setValidationMessage('Could not find video thumbnail.');
      }
    } catch (error) {
      console.error('Error fetching thumbnail:', error);
      setValidationMessage('Error fetching thumbnail.');
    } finally {
      setLoading(false);
    }
  };
  
  const searchVideos = async (query: string) => {
    setLoading(true);
    try {
      const response = await axios.get('https://www.googleapis.com/youtube/v3/search', {
        params: {
          part: 'snippet',
          maxResults: 10,
          q: query,
          type: 'video', // This ensures only videos are returned (not channels or playlists)
          videoEmbeddable: true, // Only return videos that can be embedded
          videoSyndicated: true, // Only return videos that can be played outside youtube.com
          key: YOUTUBE_API_KEY
        }
      });
      
      const data = response.data;
      
      if (data.items && data.items.length > 0) {
        // Map the search results to our thumbnail format
        const searchResults = data.items.map((item: any) => ({
          id: item.id.videoId,
          url: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
          title: item.snippet.title
        }));
        
        // Replace the current thumbnails with search results
        setThumbnails(searchResults);
        setValidationMessage(`Found ${searchResults.length} DJ sets for "${query}"`);
      } else {
        setThumbnails([]);
        setValidationMessage(`No DJ sets found for "${query}"`);
      }
    } catch (error) {
      console.error('Error searching videos:', error);
      setValidationMessage('Error searching for DJ sets');
      setThumbnails([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchVideoDetails = async (videoId: string, isInLibrary: boolean = false) => {
    try {
      setValidationMessage('Fetching DJ set details...');
      setIsValid(true);
      
      const response = await axios.get('https://www.googleapis.com/youtube/v3/videos', {
        params: {
          part: 'statistics,snippet',
          id: videoId,
          key: YOUTUBE_API_KEY
        }
      });
      
      if (response.data.items && response.data.items.length > 0) {
        const videoData = response.data.items[0];
        const statistics = videoData.statistics;
        const snippet = videoData.snippet;
        
        const details: VideoDetails = {
          viewCount: statistics.viewCount || '0',
          likeCount: statistics.likeCount || '0',
          description: snippet.description || 'No description available'
        };
        
        // Update the video in the appropriate array
        if (isInLibrary) {
          setSavedVideos(prevVideos => 
            prevVideos.map(video => 
              video.id === videoId 
                ? { 
                    ...video, 
                    details, 
                    isDetailsExpanded: true 
                  }
                : video.id !== videoId && video.isDetailsExpanded 
                  ? { ...video, isDetailsExpanded: false }
                  : video
            )
          );
        } else {
          setThumbnails(prevVideos => 
            prevVideos.map(video => 
              video.id === videoId 
                ? { 
                    ...video, 
                    details, 
                    isDetailsExpanded: true 
                  }
                : video.id !== videoId && video.isDetailsExpanded 
                  ? { ...video, isDetailsExpanded: false }
                  : video
            )
          );
        }
        
        setValidationMessage('DJ set details loaded');
      } else {
        setValidationMessage('Could not fetch DJ set details');
      }
    } catch (error) {
      console.error('Error fetching DJ set details:', error);
      
      // More detailed error message for debugging
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const message = error.response?.data?.error?.message || error.message;
        setValidationMessage(`Error fetching video details: ${status} - ${message}`);
        
        // Check for common API key issues
        if (status === 400 && message.includes('API key')) {
          setValidationMessage('API key error: Please check your YouTube API key configuration');
        } else if (status === 403) {
          setValidationMessage('Access denied: API quota exceeded or restricted');
        }
      } else {
        setValidationMessage('Error fetching DJ set details');
      }
    }
  };

  const toggleVideoPlayback = (videoId: string) => {
    // Only allow starting a video, not stopping it
    if (playingVideoId !== videoId) {
      // Start playing this video
      setPlayingVideoId(videoId);
      
      // Find the item in either thumbnails or savedVideos
      const item = savedVideos.find(v => v.id === videoId) || 
                   thumbnails.find(v => v.id === videoId);
      
      if (item) {
        setCurrentlyPlayingItem(item);
      }
    }
  };

  // Database functions
  const loadSavedVideosFromDatabase = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('saved_videos')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error loading saved videos:', error);
        setValidationMessage('Could not load your saved videos');
        return;
      }
      
      if (data) {
        // Convert database format to ThumbnailItem format
        const videos: ThumbnailItem[] = data.map(item => ({
          id: item.video_id,
          url: item.thumbnail_url,
          title: item.title
        }));
        setSavedVideos(videos);
      }
    } catch (error) {
      console.error('Error loading saved videos:', error);
    }
  };

  const saveVideoToDatabase = async (video: ThumbnailItem) => {
    if (!user) {
      setValidationMessage('Please wait for app to initialize');
      return false;
    }
    
    try {
      const { error } = await supabase
        .from('saved_videos')
        .insert({
          user_id: user.id,
          video_id: video.id,
          title: video.title,
          thumbnail_url: video.url
        });
      
      if (error) {
        // Check if it's a duplicate error
        if (error.code === '23505') {
          setValidationMessage(`ℹ️ "${video.title}" is already in your DJ collection`);
          setIsValid(true);
          return false;
        }
        console.error('Error saving video:', error);
        setValidationMessage('Could not save video to collection');
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Error saving video:', error);
      return false;
    }
  };

  const deleteVideoFromDatabase = async (videoId: string) => {
    if (!user) return false;
    
    try {
      const { error } = await supabase
        .from('saved_videos')
        .delete()
        .eq('user_id', user.id)
        .eq('video_id', videoId);
      
      if (error) {
        console.error('Error deleting video:', error);
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Error deleting video:', error);
      return false;
    }
  };

  const toggleVideoDetails = (videoId: string, isInLibrary: boolean = false) => {
    if (isInLibrary) {
      const video = savedVideos.find(v => v.id === videoId);
      
      if (video?.details && video.isDetailsExpanded) {
        // If details are already loaded and expanded, just collapse
        setSavedVideos(prevVideos => 
          prevVideos.map(v => 
            v.id === videoId 
              ? { ...v, isDetailsExpanded: false }
              : v
          )
        );
      } else if (video?.details) {
        // If details are loaded but collapsed, just expand
        setSavedVideos(prevVideos => 
          prevVideos.map(v => 
            v.id === videoId 
              ? { ...v, isDetailsExpanded: true }
              : v.isDetailsExpanded ? { ...v, isDetailsExpanded: false } : v
          )
        );
      } else {
        // If details aren't loaded, fetch them
        fetchVideoDetails(videoId, true);
      }
    } else {
      const video = thumbnails.find(v => v.id === videoId);
      
      if (video?.details && video.isDetailsExpanded) {
        // If details are already loaded and expanded, just collapse
        setThumbnails(prevVideos => 
          prevVideos.map(v => 
            v.id === videoId 
              ? { ...v, isDetailsExpanded: false }
              : v
          )
        );
      } else if (video?.details) {
        // If details are loaded but collapsed, just expand
        setThumbnails(prevVideos => 
          prevVideos.map(v => 
            v.id === videoId 
              ? { ...v, isDetailsExpanded: true }
              : v.isDetailsExpanded ? { ...v, isDetailsExpanded: false } : v
          )
        );
      } else {
        // If details aren't loaded, fetch them
        fetchVideoDetails(videoId, false);
      }
    }
  };
  
  const saveVideoToLibrary = async (video: ThumbnailItem) => {
    // Save to database
    const success = await saveVideoToDatabase(video);
    
    if (success) {
      // Add to local state immediately for better UX
      setSavedVideos(prevSavedVideos => [...prevSavedVideos, video]);
        setValidationMessage(`✅ Added "${video.title}" to your DJ collection`);
        setIsValid(true);
    }
  };

  const deleteVideoFromLibrary = async (videoId: string) => {
    // Find the video for messaging before deleting
    const video = savedVideos.find(v => v.id === videoId);

    const success = await deleteVideoFromDatabase(videoId);

    if (!success) {
      setValidationMessage('Could not remove DJ set from your collection');
      return;
    }

    // Remove from local state
    setSavedVideos(prevSavedVideos => prevSavedVideos.filter(v => v.id !== videoId));

    // If this video was playing, stop the player
    if (playingVideoId === videoId) {
      setPlayingVideoId(null);
      setCurrentlyPlayingItem(null);
      stopSpinning();
    }

    if (video) {
      setValidationMessage(`🗑 Removed "${video.title}" from your DJ collection`);
    }
  };
  
  const handleSubmit = (inputUrl: string) => {
    if (validateYoutubeUrl(inputUrl)) {
      // Handle as YouTube URL
      console.log('URL validated as YouTube URL:', inputUrl);
      const videoId = extractVideoId(inputUrl);
      console.log('Extracted video ID:', videoId);
      
      if (videoId) {
        setIsValid(true);
        fetchThumbnail(videoId);
      } else {
        setIsValid(false);
        setValidationMessage('Could not extract video ID from URL. Please check format (e.g. https://www.youtube.com/watch?v=VIDEO_ID)');
      }
    } else {
      // Handle as search query
      if (inputUrl.trim()) {
        setIsValid(true);
        searchVideos(inputUrl.trim());
      } else {
        setIsValid(false);
        setValidationMessage('Please enter a YouTube URL or search for a DJ set.');
      }
    }
  };

  // ForYouStack Navigator Component (nested stack for Discover and MyDJCollection)
  const ForYouStackNavigator = () => (
    <ForYouStack.Navigator 
      initialRouteName="MyDJCollection"
      screenOptions={{ 
        headerShown: false,
        animation: 'none' // Disable transition animation - instant switch
      }}
    >
      <ForYouStack.Screen 
        name="MyDJCollection"
        options={{ animation: 'none' }}
      >
        {(screenProps) => (
          <MyDJCollectionScreen
            navigation={screenProps.navigation}
            theme={theme}
            savedVideos={savedVideos}
            savedVideosCount={savedVideos.length}
            user={user}
            authLoading={authLoading}
            authMessage={authMessage}
            authError={authError}
            isPlayerActive={!!playingVideoId}
            playingVideoId={playingVideoId}
            toggleVideoPlayback={toggleVideoPlayback}
            startSpinning={startSpinning}
            stopSpinning={stopSpinning}
            setPlayingVideoId={setPlayingVideoId}
            setCurrentlyPlayingItem={setCurrentlyPlayingItem}
            toggleVideoDetails={toggleVideoDetails}
            deleteVideoFromLibrary={deleteVideoFromLibrary}
          />
        )}
      </ForYouStack.Screen>
      <ForYouStack.Screen 
        name="Discover"
        options={{ animation: 'none' }}
      >
        {(screenProps) => (
          <DiscoverScreen
            navigation={screenProps.navigation}
            theme={theme}
            savedVideosCount={savedVideos.length}
            user={user}
            authLoading={authLoading}
            authMessage={authMessage}
            authError={authError}
            isPlayerActive={!!playingVideoId}
            validateYoutubeUrl={validateYoutubeUrl}
            handleSubmit={handleSubmit}
            isValid={isValid}
            setIsValid={setIsValid}
            validationMessage={validationMessage}
            setValidationMessage={setValidationMessage}
            loading={loading}
            thumbnails={thumbnails}
            saveVideoToLibrary={saveVideoToLibrary}
            toggleVideoDetails={toggleVideoDetails}
          />
        )}
      </ForYouStack.Screen>
    </ForYouStack.Navigator>
  );

  const navigationTheme = {
    ...NavigationDefaultTheme,
    colors: {
      ...NavigationDefaultTheme.colors,
      background: 'transparent',
      card: theme.background,
      primary: theme.primary,
      text: theme.text,
      border: theme.border
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <NavigationContainer theme={navigationTheme}>
        <BottomTab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarStyle: {
                    backgroundColor: theme.card,
              borderTopColor: theme.border,
              borderTopWidth: 1.5,
              height: 70,
              paddingBottom: 12,
              paddingTop: 12,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: -4 },
              shadowOpacity: 0.15,
              shadowRadius: 12,
              elevation: 15,
            },
            tabBarActiveTintColor: theme.primary,
            tabBarInactiveTintColor: theme.tabInactiveText,
            tabBarShowLabel: false, // Hide labels
            tabBarIconStyle: {
              marginBottom: 8, // Add margin under icons
            },
          }}
        >
          <BottomTab.Screen
            name="ForYou"
            component={ForYouStackNavigator}
            options={{
              tabBarIcon: ({ color, focused }) => (
                <Ionicons 
                  name={focused ? "person" : "person-outline"} 
                  size={focused ? 32 : 28} 
                  color={color} 
                />
              ),
            }}
          />
          <BottomTab.Screen
            name="Feed"
            options={{
              tabBarIcon: ({ color, focused }) => (
                      <Ionicons 
                  name={focused ? "globe" : "globe-outline"} 
                  size={focused ? 32 : 28} 
                  color={color} 
                />
              ),
            }}
          >
            {(screenProps) => (
              <FeedScreen
                navigation={screenProps.navigation}
                theme={theme}
                user={user}
                authLoading={authLoading}
                authMessage={authMessage}
                authError={authError}
                isPlayerActive={!!playingVideoId}
                saveVideoToLibrary={saveVideoToLibrary}
                toggleVideoDetails={(videoId) => toggleVideoDetails(videoId, false)}
              />
            )}
          </BottomTab.Screen>
        </BottomTab.Navigator>
      </NavigationContainer>

      <StatusBar style="light" />

    {playingVideoId && currentlyPlayingItem && (
      <View style={styles.bottomPlayerContainer}>
        <View style={styles.playerContent}>
          <View style={styles.playerInfoContainer}>
              <Animated.View
                style={[
              styles.bottomCircularContainer,
              {
                    transform: [
                      {
                  rotate: spinValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '360deg']
                  })
              }
                    ]
                  }
                ]}
              >
              <Image 
                source={{ uri: currentlyPlayingItem.url }} 
                style={styles.bottomCircularThumbnail} 
                resizeMode="cover"
              />
            </Animated.View>
            <View style={styles.playerTextContainer}>
              <Text style={styles.nowPlayingText} numberOfLines={1}>
                {currentlyPlayingItem.title}
              </Text>
            </View>
          </View>
        </View>
      </View>
    )}
  </View>
  );
}

const styles = StyleSheet.create({
  authSection: {
    width: '100%',
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 20,
    alignItems: 'center',
  },
  authStatusText: {
    fontSize: 14,
    textAlign: 'center',
  },
  authButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authButtonText: {
    fontWeight: '600',
    marginLeft: 6,
  },
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    padding: 20,
  },
  bottomPlayerContainer: {
    position: 'absolute',
    bottom: 70, // Position above bottom tab bar (70px height)
    left: 0,
    right: 0,
    height: 160,
    backgroundColor: '#1A1A24',
    borderTopWidth: 2,
    borderTopColor: '#3F3F4F',
    paddingVertical: 16,
    paddingHorizontal: 20,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 20,
    zIndex: 1000,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  playerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  videoPlayerWrapper: {
    width: 200,
    height: 120,
    backgroundColor: '#000',
    borderRadius: 8,
    overflow: 'hidden',
  },
  playerInfoContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 15,
  },
  bottomCircularContainer: {
    width: 70,
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCircularThumbnail: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 3,
    borderColor: '#6366F1',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  playerTextContainer: {
    flex: 1,
    marginLeft: 16,
  },
  nowPlayingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  nowPlayingStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(66, 133, 244, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    marginRight: 10,
  },
  nowPlayingLabel: {
    color: '#4285F4',
    fontWeight: 'bold',
    fontSize: 12,
    marginLeft: 5,
  },
  youtubePlayerContainer: {
    width: 320,
    height: 180,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 10,
  },
  videoControlsOverlay: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    zIndex: 10,
  },
  tabContainer: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: 20,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  activeTab: {
    backgroundColor: '#4285F4',
  },
  tabText: {
    fontWeight: '500',
    color: '#666',
  },
  activeTabText: {
    color: 'white',
    fontWeight: 'bold',
  },
  emptyLibraryText: {
    padding: 20,
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 40,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    paddingHorizontal: 10,
    marginBottom: 20,
  },
  errorMessage: {
    color: 'red',
    marginTop: 10,
    marginBottom: 10,
  },
  validMessage: {
    color: 'green',
    marginTop: 10,
    marginBottom: 10,
  },
  resultsBox: {
    width: '100%',
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f0f0f0',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  resultsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  collapseButton: {
    padding: 5,
  },
  thumbnailsContainer: {
    width: '100%',
    padding: 10,
  },
  thumbnailContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    minHeight: 200,
  },
  thumbnailWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 320,
    minHeight: 180,
  },
  thumbnail: {
    width: 320,
    height: 180,
    borderRadius: 8,
  },
  circularContainer: {
    width: 250,
    height: 250,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  circularThumbnail: {
    width: 250,
    height: 250,
    borderRadius: 125,
    alignSelf: 'center',
  },
  centerPlayButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -24,
    marginTop: -24,
    backgroundColor: 'transparent',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  addButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 16,
    padding: 2,
    marginRight: 8,
  },
  infoButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 16,
    padding: 2,
  },
  thumbnailTitle: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '500',
    maxWidth: 320,
    color: '#333',
  },
  detailsContainer: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
    width: '100%',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 8,
    justifyContent: 'space-between',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#555',
    fontWeight: '500',
  },
  descriptionText: {
    fontSize: 12,
    color: '#333',
    lineHeight: 18,
  },
  playerContainer: {
    width: 320,
    height: 180,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 8,
  },
  closeButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 16,
    padding: 2,
    zIndex: 10,
  },
  playOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  audioPlayingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  audioControlButton: {
    marginBottom: 8,
  },
  audioPlayingText: {
    color: 'white',
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  audioPlayerContainer: {
    width: '100%',
    alignItems: 'center',
    marginVertical: 10,
    backgroundColor: '#000',
    borderRadius: 8,
    overflow: 'hidden',
  },
});
