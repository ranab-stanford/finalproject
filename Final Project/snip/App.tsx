import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { Session } from '@supabase/supabase-js';

import { supabase } from './supabaseClient';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';

const PHOTO_BUCKET = 'user-photos';

function base64ToUint8Array(base64: string) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

WebBrowser.maybeCompleteAuthSession();

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [savedPath, setSavedPath] = useState<string | null>(null);
  const [gptAnswer, setGptAnswer] = useState<string | null>(null);
  const [gptBusy, setGptBusy] = useState(false);

  useEffect(() => {
    const logEnv = () => {
      console.log('[DEBUG] EXPO_PUBLIC_SUPABASE_URL', process.env.EXPO_PUBLIC_SUPABASE_URL);
      console.log('[DEBUG] EXPO_PUBLIC_SUPABASE_ANON_KEY exists?', !!process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);
      console.log('[DEBUG] Linking.createURL("/")', Linking.createURL('/'));
      console.log('[DEBUG] Linking.getInitialURL promise will run next');
      Linking.getInitialURL().then((url) => console.log('[DEBUG] Initial URL', url));
    };

    const loadSession = async () => {
      console.log('[DEBUG] loadSession start');
      const { data, error } = await supabase.auth.getSession();
      console.log('[DEBUG] loadSession result', { data, error });
      if (error) {
        setError(error.message);
      }
      setSession(data.session ?? null);
      setInitializing(false);
    };

    logEnv();
    loadSession();

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (event: string, nextSession: Session | null) => {
        console.log('[DEBUG] onAuthStateChange', { event, nextSession });
        setSession(nextSession ?? null);
      }
    );

    return () => {
      console.log('[DEBUG] cleanup subscription');
      subscription?.subscription.unsubscribe();
    };
  }, []);

  const signInWithGoogle = async () => {
    console.log('[DEBUG] signInWithGoogle clicked');
    setBusy(true);
    setError(null);

    try {
      const redirectTo = Linking.createURL('auth-callback');
      console.log('[DEBUG] redirectTo', redirectTo);
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      console.log('[DEBUG] signInWithOAuth response', { data, error });

      if (error) {
        setError(error.message);
        return;
      }

      if (data?.url) {
        console.log('[DEBUG] openAuthSessionAsync ->', data.url);
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
        console.log('[DEBUG] openAuthSessionAsync result', result);

        if (result.type === 'success' && result.url) {
          try {
            const urlToParse = new URL(result.url.replace('#', '?'));
            const code = urlToParse.searchParams.get('code');
            const access_token = urlToParse.searchParams.get('access_token') ?? undefined;
            const refresh_token = urlToParse.searchParams.get('refresh_token') ?? undefined;

            console.log('[DEBUG] Parsed redirect params', { code, access_token: !!access_token, refresh_token: !!refresh_token });

            if (code) {
              const { data: exchangeData, error: exchangeError } =
                await supabase.auth.exchangeCodeForSession(code);
              console.log('[DEBUG] exchangeCodeForSession result', { exchangeData, exchangeError });
              if (exchangeError) {
                setError(exchangeError.message);
              }
            } else if (access_token && refresh_token) {
              const { data: setData, error: setErrorResp } = await supabase.auth.setSession({
                access_token,
                refresh_token,
              });
              console.log('[DEBUG] setSession result', { setData, setErrorResp });
              if (setErrorResp) {
                setError(setErrorResp.message);
              }
            } else {
              console.log('[DEBUG] No code or token found in redirect URL');
            }
          } catch (parseErr) {
            console.log('[DEBUG] Error parsing redirect URL', parseErr);
            const message =
              parseErr instanceof Error ? parseErr.message : 'Failed to parse redirect URL.';
            setError(message);
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      console.log('[DEBUG] signInWithGoogle error', err);
      setError(message);
    } finally {
      setBusy(false);
      console.log('[DEBUG] signInWithGoogle done');
    }
  };

  const signOut = async () => {
    console.log('[DEBUG] signOut clicked');
    setBusy(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signOut();
      console.log('[DEBUG] signOut result', { error });
      if (error) {
        setError(error.message);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      console.log('[DEBUG] signOut error', err);
      setError(message);
    } finally {
      setBusy(false);
      console.log('[DEBUG] signOut done');
    }
  };

  const savePhotoToSupabase = async () => {
    if (!photoUri) return;
    console.log('[DEBUG] savePhotoToSupabase clicked');
    setBusy(true);
    setError(null);
    setSavedPath(null);
    setGptAnswer(null);

    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      console.log('[DEBUG] getUser result', { userData, userError });
      if (userError || !userData?.user) {
        setError(userError?.message ?? 'No user found.');
        return;
      }

      const base64 = await FileSystem.readAsStringAsync(photoUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const bytes = base64ToUint8Array(base64);
      console.log('[DEBUG] upload byte length', bytes.byteLength);
      if (!bytes.byteLength) {
        setError('Captured photo is empty. Please retake and try again.');
        return;
      }

      const filePath = `${userData.user.id}/${Date.now()}.jpg`;

      const { data, error: uploadError } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(filePath, bytes.buffer, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      console.log('[DEBUG] upload result', { data, uploadError });

      if (uploadError) {
        setError(uploadError.message);
        return;
      }

      setSavedPath(filePath);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed';
      console.log('[DEBUG] upload error', err);
      setError(message);
    } finally {
      setBusy(false);
      console.log('[DEBUG] savePhotoToSupabase done');
    }
  };

  const continueSaveAndAnalyze = async () => {
    if (!photoUri) {
      setError('No photo found. Please retake.');
      return;
    }

    const openAiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
    if (!openAiKey) {
      setError('Missing OpenAI API key. Add EXPO_PUBLIC_OPENAI_API_KEY to .env.');
      return;
    }

    setBusy(true);
    setGptBusy(true);
    setError(null);
    setGptAnswer(null);
    setSavedPath(null);

    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData?.user) {
        setError(userError?.message ?? 'No user found.');
        return;
      }

      const base64 = await FileSystem.readAsStringAsync(photoUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const bytes = base64ToUint8Array(base64);
      if (!bytes.byteLength) {
        setError('Captured photo is empty. Please retake and try again.');
        return;
      }

      const filePath = `${userData.user.id}/${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(filePath, bytes.buffer, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) {
        setError(uploadError.message);
        return;
      }

      setSavedPath(filePath);

      const { data: signedData, error: signedError } = await supabase.storage
        .from(PHOTO_BUCKET)
        .createSignedUrl(filePath, 60 * 5);

      if (signedError || !signedData?.signedUrl) {
        setError(signedError?.message ?? 'Failed to create signed URL.');
        return;
      }

      const body = {
        model: 'gpt-4o',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text:
                  'Imagine I am designing a character and this image is a reference for their face shape and proportions. ' +
                  'Based only on the geometric features (jawline, cheekbones, forehead, hairline) suggest hairstyles that ' +
                  'would visually balance or enhance these shapes. Avoid any assumptions about identity. Offer a list of ' +
                  'hairstyles with short explanations.',
              },
              { type: 'image_url', image_url: { url: signedData.signedUrl } },
            ],
          },
        ],
      };

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const text = await response.text();
        setError(`OpenAI error: ${text}`);
        return;
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      setGptAnswer(typeof content === 'string' ? content : JSON.stringify(content));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Save/send failed';
      setError(message);
      console.log('[DEBUG] continueSaveAndAnalyze error', err);
    } finally {
      setBusy(false);
      setGptBusy(false);
    }
  };

  if (initializing) {
    console.log('[DEBUG] Rendering Loading screen');
    return <Loading />;
  }

  console.log('[DEBUG] Rendering main UI', { hasSession: !!session, busy, error, photoUriSet: !!photoUri });

  const renderContent = () => {
    if (session && !photoUri) {
      return (
        <View style={styles.card}>
          <Text style={styles.title}>Take a quick photo</Text>
          <Text style={styles.subtitle}>We just need one picture of you.</Text>
          <TouchableOpacity
            onPress={async () => {
              setBusy(true);
              setError(null);
              setSavedPath(null);
              setGptAnswer(null);
              try {
                const { status } = await ImagePicker.requestCameraPermissionsAsync();
                if (status !== 'granted') {
                  setError('Camera permission is required to continue.');
                  return;
                }
                const result = await ImagePicker.launchCameraAsync({
                  allowsEditing: false,
                  quality: 0.6,
                });
                console.log('[DEBUG] camera result', result);
                if (!result.canceled && result.assets?.[0]?.uri) {
                  setPhotoUri(result.assets[0].uri);
                }
              } catch (err) {
                const message = err instanceof Error ? err.message : 'Camera error';
                setError(message);
                console.log('[DEBUG] camera error', err);
              } finally {
                setBusy(false);
              }
            }}
            style={styles.button}
            disabled={busy}
          >
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Open Camera</Text>}
          </TouchableOpacity>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>
      );
    }

    if (session && photoUri) {
      return (
        <View style={styles.card}>
          <Text style={styles.title}>Photo captured</Text>
          <Text style={styles.subtitle}>Continue to save and get GPT advice.</Text>
          <Image source={{ uri: photoUri }} style={styles.preview} />
          <View style={{ width: '100%', gap: 10 }}>
            <TouchableOpacity
              onPress={() => {
                setPhotoUri(null);
                setSavedPath(null);
                setGptAnswer(null);
              }}
              style={[styles.button, styles.secondaryButton]}
              disabled={busy || gptBusy}
            >
              <Text style={[styles.buttonText, styles.secondaryButtonText]}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={continueSaveAndAnalyze}
              style={styles.button}
              disabled={busy || gptBusy}
            >
              {busy || gptBusy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Continue</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={signOut} style={styles.button} disabled={busy || gptBusy}>
              <Text style={styles.buttonText}>Sign out</Text>
            </TouchableOpacity>
          </View>
          {savedPath ? (
            <Text style={styles.successText}>Saved to {savedPath}</Text>
          ) : null}
          {gptAnswer ? <Text style={styles.gptText}>{gptAnswer}</Text> : null}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>
      );
    }

    return (
      <View style={styles.card}>
        <Text style={styles.title}>Sign in</Text>
        <Text style={styles.subtitle}>Use Google to continue.</Text>
        <TouchableOpacity onPress={signInWithGoogle} style={styles.button} disabled={busy}>
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Continue with Google</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={signOut} style={[styles.button, styles.secondaryButton]} disabled={busy}>
          <Text style={[styles.buttonText, styles.secondaryButtonText]}>Sign out</Text>
        </TouchableOpacity>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {renderContent()}
      </ScrollView>
    </SafeAreaView>
  );
}

function Loading() {
  return (
    <SafeAreaView style={styles.container}>
      <ActivityIndicator size="large" color="#4f46e5" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  card: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    gap: 12,
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  button: {
    marginTop: 8,
    backgroundColor: '#2563eb',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#e5e7eb',
  },
  secondaryButtonText: {
    color: '#111827',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 14,
  },
  successText: {
    color: '#059669',
    fontSize: 14,
  },
  gptText: {
    color: '#0f172a',
    fontSize: 14,
    textAlign: 'center',
  },
  preview: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 12,
    backgroundColor: '#e5e7eb',
  },
});
