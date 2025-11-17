import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { User } from '@supabase/supabase-js';

export interface VideoDetails {
  viewCount: string;
  likeCount: string;
  description: string;
}

export interface ThumbnailItem {
  id: string;
  url: string;
  title: string;
  details?: VideoDetails;
  isDetailsExpanded?: boolean;
  isPlaying?: boolean;
  // Optional community voting fields (used in Feed)
  score?: number;
  userVote?: -1 | 0 | 1;
}

// Nested stack for "For You" tab
export type ForYouStackParamList = {
  Discover: undefined;
  MyDJCollection: undefined;
};

// Bottom tab navigation
export type BottomTabParamList = {
  ForYou: undefined;
  Feed: undefined;
};

export type RootStackParamList = ForYouStackParamList; // Keep for backward compatibility
export type RootStackNavigationProp = NativeStackNavigationProp<ForYouStackParamList>;
export type BottomTabNavProp = BottomTabNavigationProp<BottomTabParamList>;

export type ThemeType = {
  primary: string;
  accent: string;
  background: string;
  card: string;
  surface: string;
  text: string;
  textSecondary: string;
  textLight: string;
  border: string;
  input: string;
  error: string;
  success: string;
  overlay: string;
  tabInactive: string;
  tabInactiveText: string;
  detailsBackground: string;
  detailsBorder: string;
  shadow: string;
};

export const Colors = {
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
    primary: '#6366F1', // Indigo - more vibrant
    accent: '#F59E0B', // Amber - warmer accent
    background: '#0A0A0F', // Deeper black with slight blue tint
    card: '#1A1A24', // Darker card with subtle color
    surface: '#252530', // Elevated surfaces
    text: '#FFFFFF',
    textSecondary: '#D1D5DB', // Lighter secondary text
    textLight: '#9CA3AF', // Softer light text
    border: '#3F3F4F', // Subtle borders
    input: '#1F1F2E', // Input backgrounds
    error: '#EF4444',
    success: '#10B981', // Emerald green
    overlay: 'rgba(0, 0, 0, 0.7)',
    tabInactive: '#1F1F2E',
    tabInactiveText: '#6B7280',
    detailsBackground: '#1F1F2E',
    detailsBorder: '#3F3F4F',
    shadow: '#000000',
    gradientStart: '#6366F1', // For gradients
    gradientEnd: '#8B5CF6', // Purple gradient end
  }
};

