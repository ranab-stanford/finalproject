import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, TextInput, Button, Image, ScrollView, TouchableOpacity, Animated, Easing } from 'react-native';
import { useState, useCallback, useRef, useEffect } from 'react';
import { YOUTUBE_API_KEY } from './config';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import YoutubePlayer from 'react-native-youtube-iframe';

interface VideoDetails {
  viewCount: string;
  likeCount: string;
  description: string;
}

interface ThumbnailItem {
  id: string;
  url: string;
  title: string;
  details?: VideoDetails;
  isDetailsExpanded?: boolean;
  isPlaying?: boolean;
}

// Theme colors for light and dark mode
const Colors = {
  light: {
    primary: '#4285F4',
    accent: '#FF5722',
    background: '#FFFFFF',
    card: '#FFFFFF',
    surface: '#F5F5F5',
    text: '#333333',
    textSecondary: '#666666',
    textLight: '#999999',
    border: '#DDDDDD',
    input: '#FFFFFF',
    error: '#FF3B30',
    success: '#34C759',
    overlay: 'rgba(0, 0, 0, 0.2)',
    tabInactive: '#F5F5F5',
    tabInactiveText: '#666666',
    detailsBackground: '#F5F5F5',
    detailsBorder: '#E0E0E0',
    shadow: '#000000',
  },
  dark: {
    primary: '#4285F4',
    accent: '#FF7043',
    background: '#121212',
    card: '#1E1E1E',
    surface: '#2C2C2C',
    text: '#FFFFFF',
    textSecondary: '#CCCCCC',
    textLight: '#999999',
    border: '#444444',
    input: '#2C2C2C',
    error: '#FF453A',
    success: '#30D158',
    overlay: 'rgba(0, 0, 0, 0.5)',
    tabInactive: '#2C2C2C',
    tabInactiveText: '#AAAAAA',
    detailsBackground: '#2C2C2C',
    detailsBorder: '#444444',
    shadow: '#000000',
  }
};

export default function App() {
  // Always use dark mode regardless of system settings
  const theme = Colors.dark;
  
  const [videoUrl, setVideoUrl] = useState('');
  const [validationMessage, setValidationMessage] = useState('');
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [thumbnails, setThumbnails] = useState<ThumbnailItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSearchResult, setIsSearchResult] = useState(false);
  const [savedVideos, setSavedVideos] = useState<ThumbnailItem[]>([]);
  const [showSavedVideos, setShowSavedVideos] = useState(false);
  const [isLibraryExpanded, setIsLibraryExpanded] = useState(true);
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
        setIsSearchResult(false);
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
    setIsSearchResult(true);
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
  
  const saveVideoToLibrary = (video: ThumbnailItem) => {
    // Check if video is already in saved videos
    const isAlreadySaved = savedVideos.some(savedVideo => savedVideo.id === video.id);
    
    if (!isAlreadySaved) {
      setSavedVideos(prevSavedVideos => [...prevSavedVideos, video]);
        setValidationMessage(`✅ Added "${video.title}" to your DJ collection`);
        setIsValid(true);
      } else {
        setValidationMessage(`ℹ️ "${video.title}" is already in your DJ collection`);
        setIsValid(true);
    }
  };
  
  const handleSubmit = () => {
    if (validateYoutubeUrl(videoUrl)) {
      // Handle as YouTube URL
      console.log('URL validated as YouTube URL:', videoUrl);
      const videoId = extractVideoId(videoUrl);
      console.log('Extracted video ID:', videoId);
      
      if (videoId) {
        setIsValid(true);
        fetchThumbnail(videoId);
        // Clear the input field after successful submission
        setVideoUrl('');
      } else {
        setIsValid(false);
        setValidationMessage('Could not extract video ID from URL. Please check format (e.g. https://www.youtube.com/watch?v=VIDEO_ID)');
      }
    } else {
      // Handle as search query
      if (videoUrl.trim()) {
        setIsValid(true);
        searchVideos(videoUrl.trim());
        // Clear the input field after successful submission
        setVideoUrl('');
      } else {
        setIsValid(false);
        setValidationMessage('Please enter a YouTube URL or search for a DJ set.');
      }
    }
  };

  return (
    <View style={{flex: 1, backgroundColor: theme.background}}>
      <ScrollView 
        contentContainerStyle={[
          styles.scrollContainer, 
          {backgroundColor: theme.background},
          // Add bottom padding if player is active
          playingVideoId ? {paddingBottom: 160} : {}
        ]}
      >
        <View style={[styles.container, {backgroundColor: theme.background, paddingTop: 50}]}>
        
        <Text style={[styles.title, {color: theme.text}]}>DJ Set Library</Text>
        
        <View style={[styles.tabContainer, {borderColor: theme.border}]}>
          <TouchableOpacity 
            style={[
              styles.tab, 
              {backgroundColor: theme.tabInactive},
              !showSavedVideos && [styles.activeTab, {backgroundColor: theme.primary}]
            ]}
            onPress={() => setShowSavedVideos(false)}
          >
            <Text style={[
              styles.tabText, 
              {color: theme.tabInactiveText},
              !showSavedVideos && [styles.activeTabText, {color: 'white'}]
            ]}>Discover Sets</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[
              styles.tab, 
              {backgroundColor: theme.tabInactive},
              showSavedVideos && [styles.activeTab, {backgroundColor: theme.primary}]
            ]}
            onPress={() => setShowSavedVideos(true)}
          >
            <Text style={[
              styles.tabText, 
              {color: theme.tabInactiveText},
              showSavedVideos && [styles.activeTabText, {color: 'white'}]
            ]}>My DJ Collection ({savedVideos.length})</Text>
          </TouchableOpacity>
        </View>
        
        {!showSavedVideos && (
          <>
            <TextInput
              style={[styles.input, {
                backgroundColor: theme.input, 
                borderColor: theme.border,
                color: theme.text
              }]}
              placeholder="Enter YouTube URL or search for DJ sets..."
              placeholderTextColor={theme.textLight}
              value={videoUrl}
              onChangeText={(text) => {
                setVideoUrl(text);
                setIsValid(null);
                setValidationMessage('');
              }}
            />
            <Button
              title={validateYoutubeUrl(videoUrl) ? "Get DJ Set" : "Search DJ Sets"}
              onPress={handleSubmit}
              disabled={loading}
              color={theme.primary}
            />
          </>
        )}
      {isValid !== null && (
        <Text style={isValid ? [styles.validMessage, {color: theme.success}] : [styles.errorMessage, {color: theme.error}]}>
          {validationMessage}
        </Text>
      )}
      {loading && <Text style={{color: theme.text}}>Loading thumbnail...</Text>}
      
      {!showSavedVideos && thumbnails.length > 0 && (
        <View style={styles.thumbnailsContainer}>
          {thumbnails.map((item, index) => (
            <View 
              key={`${item.id}-${index}`} 
              style={[
                styles.thumbnailContainer, 
                {
                  backgroundColor: theme.card,
                  shadowColor: theme.shadow
                }
              ]}
            >
              <View style={styles.thumbnailWrapper}>
                <Image 
                  source={{ uri: item.url }} 
                  style={styles.thumbnail} 
                  resizeMode="contain"
                />
                <View style={styles.buttonContainer}>
                  <TouchableOpacity 
                    style={[styles.addButton, {backgroundColor: 'rgba(255, 255, 255, 0.7)'}]}
                    onPress={() => saveVideoToLibrary(item)}
                  >
                    <Ionicons name="add-circle" size={32} color={theme.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.infoButton, {backgroundColor: 'rgba(255, 255, 255, 0.7)'}]}
                    onPress={() => toggleVideoDetails(item.id)}
                  >
                    <Ionicons 
                      name={item.isDetailsExpanded ? "chevron-up-circle" : "information-circle"} 
                      size={32} 
                      color={theme.accent} 
                    />
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={[styles.thumbnailTitle, {color: theme.text}]} numberOfLines={1}>
                {item.title}
              </Text>
              {item.details && item.isDetailsExpanded && (
                <View style={[
                  styles.detailsContainer, 
                  {
                    backgroundColor: theme.detailsBackground,
                    borderColor: theme.detailsBorder
                  }
                ]}>
                  <View style={styles.statsRow}>
                    <View style={styles.statItem}>
                      <Ionicons name="eye-outline" size={16} color={theme.textSecondary} />
                      <Text style={[styles.statText, {color: theme.textSecondary}]}>
                        {parseInt(item.details.viewCount).toLocaleString()} views
                      </Text>
                    </View>
                    <View style={styles.statItem}>
                      <Ionicons name="thumbs-up-outline" size={16} color={theme.textSecondary} />
                      <Text style={[styles.statText, {color: theme.textSecondary}]}>
                        {parseInt(item.details.likeCount).toLocaleString()} likes
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.descriptionText, {color: theme.text}]} numberOfLines={5}>
                    {item.details.description}
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>
      )}
      
      {showSavedVideos && (
        <>
          {savedVideos.length > 0 ? (
            savedVideos.map((item, index) => (
              <View 
                key={`saved-${item.id}-${index}`} 
                style={[
                  styles.thumbnailContainer, 
                  {
                    backgroundColor: theme.card,
                    shadowColor: theme.shadow
                  }
                ]}
              >
                <View style={styles.youtubePlayerContainer}>
                  <YoutubePlayer
                    height={180}
                    width={320}
                    videoId={item.id}
                    play={playingVideoId === item.id}
                    onReady={() => {
                      // Video is ready to play
                    }}
                    onChangeState={(state: string) => {
                      if (state === 'playing') {
                        if (playingVideoId !== item.id) {
                          // If this video starts playing and it's not the current one, update the currently playing video
                          toggleVideoPlayback(item.id);
                        }
                        // Always start spinning animation when playing (both initial play and unpause)
                        startSpinning();
                      } else if (state === 'paused' && playingVideoId === item.id) {
                        // If this video is paused, stop the spinning animation
                        stopSpinning();
                      } else if (state === 'ended' && playingVideoId === item.id) {
                        // If this video ends and it's the current one, stop playback
                        setPlayingVideoId(null);
                        setCurrentlyPlayingItem(null);
                        stopSpinning();
                      }
                    }}
                    webViewProps={{
                      mediaPlaybackRequiresUserAction: false,
                      allowsInlineMediaPlayback: true
                    }}
                    initialPlayerParams={{
                      modestbranding: true,
                      rel: 0,
                      showinfo: 0
                    }}
                  />
                  <View style={styles.videoControlsOverlay}>
                    <TouchableOpacity 
                      style={styles.infoButton}
                      onPress={() => toggleVideoDetails(item.id, true)}
                    >
                      <Ionicons 
                        name={item.isDetailsExpanded ? "chevron-up-circle" : "information-circle"} 
                        size={28} 
                        color={theme.accent} 
                      />
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={[styles.thumbnailTitle, {color: theme.text}]} numberOfLines={1}>
                  {item.title}
                </Text>
                {item.details && item.isDetailsExpanded && (
                  <View style={[
                    styles.detailsContainer, 
                    {
                      backgroundColor: theme.detailsBackground,
                      borderColor: theme.detailsBorder
                    }
                  ]}>
                    <View style={styles.statsRow}>
                      <View style={styles.statItem}>
                        <Ionicons name="eye-outline" size={16} color={theme.textSecondary} />
                        <Text style={[styles.statText, {color: theme.textSecondary}]}>
                          {parseInt(item.details.viewCount).toLocaleString()} plays
                        </Text>
                      </View>
                      <View style={styles.statItem}>
                        <Ionicons name="thumbs-up-outline" size={16} color={theme.textSecondary} />
                        <Text style={[styles.statText, {color: theme.textSecondary}]}>
                          {parseInt(item.details.likeCount).toLocaleString()} likes
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.descriptionText, {color: theme.text}]} numberOfLines={5}>
                      {item.details.description}
                    </Text>
                  </View>
                )}
              </View>
            ))
          ) : (
            <Text style={[styles.emptyLibraryText, {color: theme.textSecondary}]}>
              No DJ sets in your collection yet. Add sets by clicking the + button on search results.
            </Text>
          )}
        </>
      )}
      <StatusBar style="light" />
      </View>
    </ScrollView>

    {/* Bottom player when a video is playing */}
    {playingVideoId && currentlyPlayingItem && (
      <View style={styles.bottomPlayerContainer}>
        <View style={styles.playerContent}>
          
          {/* Video info and spinning disc */}
          <View style={styles.playerInfoContainer}>
            <Animated.View style={[
              styles.bottomCircularContainer,
              {
                transform: [{
                  rotate: spinValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '360deg']
                  })
                }]
              }
            ]}>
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
    bottom: 0,
    left: 0,
    right: 0,
    height: 150,
    backgroundColor: '#1A1A1A',
    borderTopWidth: 1,
    borderTopColor: '#333',
    paddingVertical: 10,
    paddingHorizontal: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 10,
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
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCircularThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#4285F4',
  },
  playerTextContainer: {
    flex: 1,
    marginLeft: 10,
  },
  nowPlayingText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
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
