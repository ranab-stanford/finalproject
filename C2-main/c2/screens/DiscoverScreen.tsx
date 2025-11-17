import React, { useEffect } from 'react';
import { View, Text, TextInput, Button, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { User } from '@supabase/supabase-js';
import { RootStackParamList, ThumbnailItem, ThemeType } from '../types';
import { ScreenContainer } from '../components/SharedComponents';

type DiscoverScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Discover'>;
  theme: ThemeType;
  savedVideosCount: number;
  user: User | null;
  authLoading: boolean;
  authMessage: string;
  authError: string;
  isPlayerActive: boolean;
  validateYoutubeUrl: (url: string) => boolean;
  handleSubmit: (inputUrl: string) => void;
  isValid: boolean | null;
  setIsValid: (value: boolean | null) => void;
  validationMessage: string;
  setValidationMessage: (value: string) => void;
  loading: boolean;
  thumbnails: ThumbnailItem[];
  saveVideoToLibrary: (video: ThumbnailItem) => Promise<void>;
  toggleVideoDetails: (videoId: string, isInLibrary?: boolean) => void;
};

type DiscoverPageProps = Omit<
  DiscoverScreenProps,
  | 'navigation'
  | 'savedVideosCount'
  | 'user'
  | 'authLoading'
  | 'authMessage'
  | 'authError'
  | 'isPlayerActive'
> & {
  videoUrl: string;
  setVideoUrl: (value: string) => void;
  handleSubmit: (inputUrl: string) => void;
};

const DiscoverPage = ({
  theme,
  videoUrl,
  setVideoUrl,
  validateYoutubeUrl,
  handleSubmit,
  isValid,
  validationMessage,
  loading,
  thumbnails,
  saveVideoToLibrary,
  toggleVideoDetails,
  setIsValid,
  setValidationMessage
}: DiscoverPageProps) => {
  return (
    <>
      <View style={styles.searchContainer}>
        <View style={[styles.inputWrapper, { backgroundColor: theme.input, borderColor: theme.border }]}>
          <Ionicons name="search" size={20} color={theme.textLight} style={styles.searchIcon} />
          <TextInput
            style={[styles.input, { color: theme.text }]}
            placeholder="Enter YouTube URL or search for DJ sets..."
            placeholderTextColor={theme.textLight}
            value={videoUrl}
            onChangeText={setVideoUrl}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => handleSubmit(videoUrl)}
          />
        </View>
        <TouchableOpacity
          style={[
            styles.searchButton,
            {
              backgroundColor: theme.primary,
              opacity: loading ? 0.6 : 1,
            }
          ]}
          onPress={() => handleSubmit(videoUrl)}
          disabled={loading}
          activeOpacity={0.8}
        >
          <Ionicons 
            name={validateYoutubeUrl(videoUrl) ? "musical-notes" : "search"} 
            size={20} 
            color="#FFFFFF" 
            style={{ marginRight: 8 }}
          />
          <Text style={styles.searchButtonText}>
            {validateYoutubeUrl(videoUrl) ? 'Get DJ Set' : 'Search DJ Sets'}
          </Text>
        </TouchableOpacity>
      </View>

      {isValid !== null && (
        <Text
          style={
            isValid
              ? [styles.validMessage, { color: theme.success }]
              : [styles.errorMessage, { color: theme.error }]
          }
        >
          {validationMessage}
        </Text>
      )}

      {loading && <Text style={{ color: theme.text }}>Loading thumbnail...</Text>}

      {thumbnails.length > 0 && (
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
                    style={[styles.addButton, { backgroundColor: 'rgba(255, 255, 255, 0.7)' }]}
                    onPress={() => saveVideoToLibrary(item)}
                  >
                    <Ionicons name="add-circle" size={32} color={theme.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.infoButton, { backgroundColor: 'rgba(255, 255, 255, 0.7)' }]}
                    onPress={() => toggleVideoDetails(item.id)}
                  >
                    <Ionicons
                      name={item.isDetailsExpanded ? 'chevron-up-circle' : 'information-circle'}
                      size={32}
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
      )}
    </>
  );
};

export const DiscoverScreen = ({
  navigation,
  theme,
  savedVideosCount,
  user,
  authLoading,
  authMessage,
  authError,
  isPlayerActive,
  validateYoutubeUrl,
  handleSubmit,
  isValid,
  setIsValid,
  validationMessage,
  setValidationMessage,
  loading,
  thumbnails,
  saveVideoToLibrary,
  toggleVideoDetails
}: DiscoverScreenProps) => {
  const stackNavigation = navigation as unknown as NativeStackNavigationProp<RootStackParamList>;
  const [videoUrl, setVideoUrl] = React.useState('');

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenContainer
        theme={theme}
        navigation={stackNavigation}
        activeScreen="Discover"
        savedVideosCount={savedVideosCount}
        user={user}
        authLoading={authLoading}
        authMessage={authMessage}
        authError={authError}
        isPlayerActive={isPlayerActive}
        showNavigationTabs={false}
        title="Add New Sets"
      >
        <DiscoverPage
          theme={theme}
          videoUrl={videoUrl}
          setVideoUrl={setVideoUrl}
          validateYoutubeUrl={validateYoutubeUrl}
          handleSubmit={handleSubmit}
          isValid={isValid}
          validationMessage={validationMessage}
          loading={loading}
          thumbnails={thumbnails}
          saveVideoToLibrary={saveVideoToLibrary}
          toggleVideoDetails={(videoId) => toggleVideoDetails(videoId, false)}
          setIsValid={setIsValid}
          setValidationMessage={setValidationMessage}
        />
      </ScreenContainer>
      <TouchableOpacity
        style={[
          styles.backButton, 
          { 
            backgroundColor: theme.surface, 
            borderColor: theme.border,
            // When player is active, float just above it; otherwise sit close to bottom nav
            bottom: isPlayerActive ? 240 : 20
          }
        ]}
        onPress={() => navigation.goBack()}
        activeOpacity={0.8}
      >
        <Ionicons name="arrow-back" size={24} color={theme.text} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  backButton: {
    position: 'absolute',
    left: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 1000,
  },
  searchContainer: {
    width: '100%',
    marginBottom: 24,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  searchIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: 52,
    fontSize: 16,
    fontWeight: '500',
  },
  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: 16,
    paddingHorizontal: 24,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  errorMessage: {
    marginTop: 12,
    marginBottom: 12,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  validMessage: {
    marginTop: 12,
    marginBottom: 12,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  thumbnailsContainer: {
    width: '100%',
    padding: 4,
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
    justifyContent: 'flex-end',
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

