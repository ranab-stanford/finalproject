import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { User } from '@supabase/supabase-js';
import axios from 'axios';
import { supabase } from '../utils/supabase';
import { YOUTUBE_API_KEY } from '../config';
import { BottomTabParamList, ThumbnailItem, ThemeType, VideoDetails } from '../types';
import { ScreenContainer } from '../components/SharedComponents';
import { useIsFocused } from '@react-navigation/native';

type FeedScreenProps = {
  navigation: BottomTabNavigationProp<BottomTabParamList, 'Feed'>;
  theme: ThemeType;
  user: User | null;
  authLoading: boolean;
  authMessage: string;
  authError: string;
  isPlayerActive: boolean;
  saveVideoToLibrary: (video: ThumbnailItem) => Promise<void>;
  toggleVideoDetails: (videoId: string) => void;
};

const FeedPage = ({
  theme,
  user,
  saveVideoToLibrary,
  toggleVideoDetails
}: Omit<FeedScreenProps, 'navigation' | 'authLoading' | 'authMessage' | 'authError' | 'isPlayerActive'>) => {
  const [feedVideos, setFeedVideos] = useState<ThumbnailItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const isFocused = useIsFocused();

  const loadFeedVideos = async () => {
    try {
      const { data, error } = await supabase
        .from('saved_videos')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50); // Limit to 50 most recent videos

      if (error) {
        console.error('Error loading feed videos:', error);
        return;
      }

      if (data && data.length > 0) {
        // Convert database format to ThumbnailItem format
        // Group by video_id to show unique videos (most recent save)
        const videoMap = new Map<string, ThumbnailItem>();
        
        data.forEach(item => {
          if (!videoMap.has(item.video_id)) {
            videoMap.set(item.video_id, {
              id: item.video_id,
              url: item.thumbnail_url,
              title: item.title
            });
          }
        });

        const videos = Array.from(videoMap.values());

        // Fetch votes for these videos
        const videoIds = videos.map(v => v.id);
        const { data: votes, error: votesError } = await supabase
          .from('video_votes')
          .select('video_id, user_id, vote')
          .in('video_id', videoIds);

        if (votesError) {
          console.error('Error loading votes:', votesError);
          setFeedVideos(videos);
        } else if (votes) {
          const scoreMap = new Map<
            string,
            { score: number; userVote: -1 | 0 | 1 }
          >();

          votes.forEach((row: any) => {
            const vid = row.video_id as string;
            const vote = row.vote as -1 | 1;
            const current = scoreMap.get(vid) || { score: 0, userVote: 0 };
            current.score += vote;
            if (user && row.user_id === user.id) {
              current.userVote = vote;
            }
            scoreMap.set(vid, current);
          });

          const videosWithScores = videos.map(video => {
            const entry = scoreMap.get(video.id);
            return {
              ...video,
              score: entry?.score ?? 0,
              userVote: entry?.userVote ?? 0,
            };
          });

          setFeedVideos(videosWithScores);
        } else {
          setFeedVideos(videos);
        }
      }
    } catch (error) {
      console.error('Error loading feed videos:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Load feed whenever the Feed tab/screen becomes focused
  useEffect(() => {
    if (isFocused) {
      setLoading(true);
      loadFeedVideos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFocused]);

  const onRefresh = () => {
    setRefreshing(true);
    loadFeedVideos();
  };

  const fetchVideoDetails = async (videoId: string) => {
    try {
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
        
        // Update the video in feedVideos
        setFeedVideos(prevVideos =>
          prevVideos.map(video =>
            video.id === videoId
              ? {
                  ...video,
                  details,
                  isDetailsExpanded: true
                }
              : video.isDetailsExpanded
                ? { ...video, isDetailsExpanded: false }
                : video
          )
        );
      }
    } catch (error) {
      console.error('Error fetching video details:', error);
    }
  };

  const handleToggleDetails = async (videoId: string) => {
    const video = feedVideos.find(v => v.id === videoId);
    
    if (video?.details && video.isDetailsExpanded) {
      // Collapse
      setFeedVideos(prevVideos =>
        prevVideos.map(v =>
          v.id === videoId ? { ...v, isDetailsExpanded: false } : v
        )
      );
    } else if (video?.details) {
      // Expand
      setFeedVideos(prevVideos =>
        prevVideos.map(v =>
          v.id === videoId
            ? { ...v, isDetailsExpanded: true }
            : v.isDetailsExpanded
              ? { ...v, isDetailsExpanded: false }
              : v
        )
      );
    } else {
      // Fetch details
      await fetchVideoDetails(videoId);
    }
  };

  const handleVote = async (videoId: string, direction: -1 | 1) => {
    if (!user) {
      console.warn('User must be authenticated to vote');
      return;
    }

    const video = feedVideos.find(v => v.id === videoId);
    const previousVote = video?.userVote ?? 0;
    const newVote: -1 | 0 | 1 =
      previousVote === direction ? 0 : direction;

    // Optimistically update UI
    setFeedVideos(prevVideos =>
      prevVideos.map(v => {
        if (v.id !== videoId) return v;
        const prevScore = v.score ?? 0;
        const updatedScore = prevScore - previousVote + newVote;
        return {
          ...v,
          score: updatedScore,
          userVote: newVote,
        };
      })
    );

    try {
      if (newVote === 0) {
        // Remove vote
        const { error } = await supabase
          .from('video_votes')
          .delete()
          .eq('user_id', user.id)
          .eq('video_id', videoId);

        if (error) {
          console.error('Error removing vote:', error);
        }
      } else {
        // Upsert vote
        const { error } = await supabase.from('video_votes').upsert(
          {
            user_id: user.id,
            video_id: videoId,
            vote: newVote,
          },
          { onConflict: 'user_id,video_id' }
        );

        if (error) {
          console.error('Error saving vote:', error);
        }
      }
    } catch (err) {
      console.error('Error handling vote:', err);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: theme.text }}>Loading feed...</Text>
      </View>
    );
  }

  if (feedVideos.length === 0) {
    return (
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Text
          style={[
            styles.emptyFeedText,
            { color: theme.textSecondary, marginTop: 16 }
          ]}
        >
          No DJ sets in the feed yet. Be the first to add one!
        </Text>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.feedContainer}>
        <Text style={[styles.feedSubtitle, { color: theme.textSecondary, marginBottom: 20 }]}>
          Discover what everyone is listening to
        </Text>

        {feedVideos.map((item, index) => (
          <View
            key={`feed-${item.id}-${index}`}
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
                <View style={styles.voteContainer}>
                  <TouchableOpacity
                    onPress={() => handleVote(item.id, 1)}
                    style={[
                      styles.voteButton,
                      item.userVote === 1 && { backgroundColor: 'rgba(34,197,94,0.2)' },
                    ]}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="arrow-up"
                      size={18}
                      color={item.userVote === 1 ? theme.success : theme.textSecondary}
                    />
                  </TouchableOpacity>
                  <Text style={[styles.voteScore, { color: theme.text }]}>
                    {item.score ?? 0}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleVote(item.id, -1)}
                    style={[
                      styles.voteButton,
                      item.userVote === -1 && { backgroundColor: 'rgba(239,68,68,0.2)' },
                    ]}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="arrow-down"
                      size={18}
                      color={item.userVote === -1 ? theme.error : theme.textSecondary}
                    />
                  </TouchableOpacity>
                </View>
                <View style={styles.actionButtons}>
                  {user && (
                    <TouchableOpacity
                      style={[styles.addButton, { backgroundColor: 'rgba(255, 255, 255, 0.7)' }]}
                      onPress={() => saveVideoToLibrary(item)}
                    >
                      <Ionicons name="add-circle" size={28} color={theme.primary} />
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.infoButton, { backgroundColor: 'rgba(255, 255, 255, 0.7)' }]}
                    onPress={() => handleToggleDetails(item.id)}
                  >
                    <Ionicons
                      name={item.isDetailsExpanded ? 'chevron-up-circle' : 'information-circle'}
                      size={28}
                      color={theme.accent}
                    />
                  </TouchableOpacity>
                </View>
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
                      {parseInt(item.details.viewCount).toLocaleString()} views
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
      </View>
    </ScrollView>
  );
};

export const FeedScreen = ({
  navigation,
  theme,
  user,
  authLoading,
  authMessage,
  authError,
  isPlayerActive,
  saveVideoToLibrary,
  toggleVideoDetails
}: FeedScreenProps) => {
  // Convert bottom tab navigation to stack navigation for ScreenContainer
  const stackNavigation = navigation as any;

  return (
    <ScreenContainer
      theme={theme}
      navigation={stackNavigation}
      activeScreen="Discover" // Feed doesn't use the tab navigation, so use Discover as default
      savedVideosCount={0}
      user={user}
      authLoading={authLoading}
      authMessage={authMessage}
      authError={authError}
      isPlayerActive={isPlayerActive}
      showNavigationTabs={false}
      title="Community Feed"
    >
      <FeedPage
        theme={theme}
        user={user}
        saveVideoToLibrary={saveVideoToLibrary}
        toggleVideoDetails={toggleVideoDetails}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  feedContainer: {
    width: '100%',
    padding: 4,
  },
  feedTitle: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  feedSubtitle: {
    fontSize: 15,
    marginBottom: 24,
    textAlign: 'center',
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  emptyFeedText: {
    padding: 32,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.2,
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
    overflow: 'hidden',
  },
  thumbnailWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 320,
    minHeight: 180,
    borderRadius: 16,
    overflow: 'hidden',
  },
  thumbnail: {
    width: 320,
    height: 180,
    borderRadius: 16,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  voteContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: 'rgba(15,23,42,0.85)',
  },
  voteButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voteScore: {
    marginHorizontal: 8,
    fontSize: 14,
    fontWeight: '700',
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  infoButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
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
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    width: '100%',
    borderWidth: 1,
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
    lineHeight: 20,
    letterSpacing: 0.2,
  },
});

