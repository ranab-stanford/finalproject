import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { User } from '@supabase/supabase-js';
import YoutubePlayer from 'react-native-youtube-iframe';
import { RootStackParamList, ThumbnailItem, ThemeType } from '../types';
import { ScreenContainer } from '../components/SharedComponents';

type MyDJCollectionScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MyDJCollection'>;
  theme: ThemeType;
  savedVideos: ThumbnailItem[];
  savedVideosCount: number;
  user: User | null;
  authLoading: boolean;
  authMessage: string;
  authError: string;
  isPlayerActive: boolean;
  playingVideoId: string | null;
  toggleVideoPlayback: (videoId: string) => void;
  startSpinning: () => void;
  stopSpinning: () => void;
  setPlayingVideoId: (id: string | null) => void;
  setCurrentlyPlayingItem: (item: ThumbnailItem | null) => void;
  toggleVideoDetails: (videoId: string, isInLibrary?: boolean) => void;
  deleteVideoFromLibrary: (videoId: string) => Promise<void>;
};

const MyDJCollectionPage = ({
  theme,
  savedVideos,
  playingVideoId,
  toggleVideoPlayback,
  startSpinning,
  stopSpinning,
  setPlayingVideoId,
  setCurrentlyPlayingItem,
  toggleVideoDetails,
  deleteVideoFromLibrary
}: Omit<MyDJCollectionScreenProps, 'navigation' | 'savedVideosCount' | 'user' | 'authLoading' | 'authMessage' | 'authError' | 'isPlayerActive'>) => {
  if (savedVideos.length === 0) {
    return (
      <Text
        style={[
          styles.emptyLibraryText,
          { color: theme.textSecondary, marginTop: 16 }
        ]}
      >
        No DJ sets in your collection yet. Add sets by clicking the + button on search
        results.
      </Text>
    );
  }

  return (
    <>
      {savedVideos.map((item, index) => (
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
              onChangeState={(state: string) => {
                if (state === 'playing') {
                  if (playingVideoId !== item.id) {
                    toggleVideoPlayback(item.id);
                  }
                  startSpinning();
                } else if (state === 'paused' && playingVideoId === item.id) {
                  stopSpinning();
                } else if (state === 'ended' && playingVideoId === item.id) {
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
                style={[styles.controlButton, { marginRight: 8, backgroundColor: 'rgba(239, 68, 68, 0.9)' }]}
                onPress={() => deleteVideoFromLibrary(item.id)}
                activeOpacity={0.8}
              >
                <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.controlButton, styles.infoButton]}
                onPress={() => toggleVideoDetails(item.id, true)}
              >
                <Ionicons
                  name={item.isDetailsExpanded ? 'chevron-up-circle' : 'information-circle'}
                  size={28}
                  color={theme.accent}
                />
              </TouchableOpacity>
            </View>
          </View>
          <Text style={[styles.thumbnailTitle, { color: theme.text }]} numberOfLines={1}>
            {item.title}
          </Text>
          {item.details && item.isDetailsExpanded && (
            <View
              style={[
                styles.detailsContainer,
                {
                  backgroundColor: theme.detailsBackground,
                  borderColor: theme.detailsBorder
                }
              ]}
            >
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Ionicons name="eye-outline" size={16} color={theme.textSecondary} />
                  <Text style={[styles.statText, { color: theme.textSecondary }]}>
                    {parseInt(item.details.viewCount).toLocaleString()} plays
                  </Text>
                </View>
                <View style={styles.statItem}>
                  <Ionicons name="thumbs-up-outline" size={16} color={theme.textSecondary} />
                  <Text style={[styles.statText, { color: theme.textSecondary }]}>
                    {parseInt(item.details.likeCount).toLocaleString()} likes
                  </Text>
                </View>
              </View>
              <Text style={[styles.descriptionText, { color: theme.text }]} numberOfLines={5}>
                {item.details.description}
              </Text>
            </View>
          )}
        </View>
      ))}
    </>
  );
};

export const MyDJCollectionScreen = ({
  navigation,
  theme,
  savedVideos,
  savedVideosCount,
  user,
  authLoading,
  authMessage,
  authError,
  isPlayerActive,
  playingVideoId,
  toggleVideoPlayback,
  startSpinning,
  stopSpinning,
  setPlayingVideoId,
  setCurrentlyPlayingItem,
  toggleVideoDetails,
  deleteVideoFromLibrary
}: MyDJCollectionScreenProps) => {
  const stackNavigation = navigation as unknown as NativeStackNavigationProp<RootStackParamList>;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenContainer
        theme={theme}
        navigation={stackNavigation}
        activeScreen="MyDJCollection"
        savedVideosCount={savedVideosCount}
        user={user}
        authLoading={authLoading}
        authMessage={authMessage}
        authError={authError}
        isPlayerActive={isPlayerActive}
        showNavigationTabs={false}
      >
        <MyDJCollectionPage
          theme={theme}
          savedVideos={savedVideos}
          playingVideoId={playingVideoId}
          toggleVideoPlayback={toggleVideoPlayback}
          startSpinning={startSpinning}
          stopSpinning={stopSpinning}
          setPlayingVideoId={setPlayingVideoId}
          setCurrentlyPlayingItem={setCurrentlyPlayingItem}
          toggleVideoDetails={toggleVideoDetails}
          deleteVideoFromLibrary={deleteVideoFromLibrary}
        />
      </ScreenContainer>
      <TouchableOpacity
        style={[
          styles.searchIconButton, 
          { 
            backgroundColor: theme.primary,
            // When player is active, float just above it; otherwise sit close to bottom nav
            bottom: isPlayerActive ? 240 : 20
          }
        ]}
        onPress={() => navigation.navigate('Discover')}
        activeOpacity={0.8}
      >
        <Ionicons name="search" size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  searchIconButton: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 1000,
  },
  emptyLibraryText: {
    padding: 20,
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
  },
  thumbnailContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
    padding: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    minHeight: 200,
  },
  youtubePlayerContainer: {
    width: 320,
    height: 180,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 12,
  },
  videoControlsOverlay: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    zIndex: 10,
  },
  controlButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
  },
  infoButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  thumbnailTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '700',
    maxWidth: 320,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  detailsContainer: {
    backgroundColor: '#f5f5f5',
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    width: '100%',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 12,
    justifyContent: 'space-around',
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  statText: {
    marginLeft: 6,
    fontSize: 13,
    fontWeight: '600',
  },
  descriptionText: {
    fontSize: 13,
    color: '#333',
    lineHeight: 20,
    letterSpacing: 0.2,
  },
});

