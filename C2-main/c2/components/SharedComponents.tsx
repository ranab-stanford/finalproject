import React, { ReactNode } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { User } from '@supabase/supabase-js';
import { RootStackNavigationProp, ThemeType } from '../types';

type NavigationTabsProps = {
  theme: ThemeType;
  activeScreen: keyof { Discover: undefined; MyDJCollection: undefined };
  navigation: RootStackNavigationProp;
  savedVideosCount: number;
};

export const NavigationTabs = ({
  theme,
  activeScreen,
  navigation,
  savedVideosCount
}: NavigationTabsProps) => (
  <View style={[styles.tabContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
    <TouchableOpacity
      style={[
        styles.tab,
        { backgroundColor: theme.tabInactive },
        activeScreen === 'Discover' && [styles.activeTab, { backgroundColor: theme.primary }]
      ]}
      onPress={() => {
        if (activeScreen !== 'Discover') {
          navigation.navigate('Discover');
        }
      }}
      activeOpacity={0.7}
    >
      <Ionicons 
        name="compass-outline" 
        size={18} 
        color={activeScreen === 'Discover' ? '#FFFFFF' : theme.tabInactiveText}
        style={{ marginRight: 6 }}
      />
      <Text
        style={[
          styles.tabText,
          { color: theme.tabInactiveText },
          activeScreen === 'Discover' && [styles.activeTabText, { color: '#FFFFFF' }]
        ]}
      >
        Discover Sets
      </Text>
    </TouchableOpacity>
    <TouchableOpacity
      style={[
        styles.tab,
        { backgroundColor: theme.tabInactive },
        activeScreen === 'MyDJCollection' && [styles.activeTab, { backgroundColor: theme.primary }]
      ]}
      onPress={() => {
        if (activeScreen !== 'MyDJCollection') {
          navigation.navigate('MyDJCollection');
        }
      }}
      activeOpacity={0.7}
    >
      <Ionicons 
        name="library-outline" 
        size={18} 
        color={activeScreen === 'MyDJCollection' ? '#FFFFFF' : theme.tabInactiveText}
        style={{ marginRight: 6 }}
      />
      <Text
        style={[
          styles.tabText,
          { color: theme.tabInactiveText },
          activeScreen === 'MyDJCollection' && [styles.activeTabText, { color: '#FFFFFF' }]
        ]}
      >
        My DJ Collection ({savedVideosCount})
      </Text>
    </TouchableOpacity>
  </View>
);

type AuthStatusSectionProps = {
  theme: ThemeType;
  user: User | null;
  authLoading: boolean;
  authMessage: string;
  authError: string;
};

export const AuthStatusSection = ({
  theme,
  user,
  authLoading,
  authMessage,
  authError
}: AuthStatusSectionProps) => {
  // Only show auth section if loading, not authenticated, or there's an error
  if (user && !authError) {
    return null;
  }

  return (
    <View style={[styles.authSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
      {authLoading ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name="hourglass-outline" size={20} color={theme.textSecondary} />
          <Text style={[styles.authStatusText, { color: theme.textSecondary }]}>
            Initializing...
          </Text>
        </View>
      ) : user ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name="checkmark-circle" size={22} color={theme.success} />
          <Text style={[styles.authStatusText, { color: theme.text }]}>
            {authMessage || 'Your collection is saved on this device'}
          </Text>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name="sync-outline" size={20} color={theme.textSecondary} />
          <Text style={[styles.authStatusText, { color: theme.textSecondary }]}>
            Setting up your collection...
          </Text>
        </View>
      )}
      {authError && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <Ionicons name="alert-circle" size={20} color={theme.error} />
          <Text
            style={[
              styles.authStatusText,
              { color: theme.error }
            ]}
          >
            {authError}
          </Text>
        </View>
      )}
    </View>
  );
};

type ScreenContainerProps = {
  theme: ThemeType;
  navigation: RootStackNavigationProp;
  activeScreen: keyof { Discover: undefined; MyDJCollection: undefined };
  savedVideosCount: number;
  user: User | null;
  authLoading: boolean;
  authMessage: string;
  authError: string;
  isPlayerActive: boolean;
  children: ReactNode;
  showNavigationTabs?: boolean;
  title?: string;
};

export const ScreenContainer = ({
  theme,
  navigation,
  activeScreen,
  savedVideosCount,
  user,
  authLoading,
  authMessage,
  authError,
  isPlayerActive,
  children,
  showNavigationTabs = true,
  title = 'DJ Set Library'
}: ScreenContainerProps) => (
  <View style={{ flex: 1, backgroundColor: theme.background }}>
    <ScrollView
      contentContainerStyle={[
        styles.scrollContainer,
        { backgroundColor: theme.background },
        isPlayerActive ? { paddingBottom: 230 } : { paddingBottom: 70 } // 160px player + 70px tab bar, or just 70px tab bar
      ]}
    >
      <View style={[styles.container, { backgroundColor: theme.background, paddingTop: 50 }]}>
        <AuthStatusSection
          theme={theme}
          user={user}
          authLoading={authLoading}
          authMessage={authMessage}
          authError={authError}
        />
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        {showNavigationTabs && (
          <NavigationTabs
            theme={theme}
            activeScreen={activeScreen}
            navigation={navigation}
            savedVideosCount={savedVideosCount}
          />
        )}
        {children}
      </View>
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  authSection: {
    width: '100%',
    padding: 18,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  authStatusText: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    marginBottom: 24,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  tabContainer: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: 24,
    borderRadius: 16,
    borderWidth: 1.5,
    overflow: 'hidden',
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderRadius: 12,
  },
  activeTab: {
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  activeTabText: {
    fontWeight: '800',
  },
});

