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
import * as ImageManipulator from 'expo-image-manipulator';

const PHOTO_BUCKET = 'user-photos';
const FACE_API_URL = 'https://detect-face-shape.p.rapidapi.com/api/predict';
const FACE_API_HOST = 'detect-face-shape.p.rapidapi.com';

function base64ToUint8Array(base64: string) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function detectFaceShape(base64: string, faceApiKey: string) {
  const res = await fetch(FACE_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-rapidapi-host': FACE_API_HOST,
      'x-rapidapi-key': faceApiKey,
    },
    body: JSON.stringify({ image: base64 }),
  });

  if (!res.ok) {
    const text = await res.text();
    return { error: `Face API error (${res.status}): ${text}` };
  }

  const json = await res.json();
  if (json?.message) {
    return { message: json.message };
  }

  const shapeResults: Array<{ shape: string; score: number }> = json?.results ?? [];
  const shapeSummary = shapeResults
    .slice(0, 3)
    .map((r) => `${r.shape} (${r.score})`)
    .join(', ');

  return { shapeResults, shapeSummary };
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
  const [faceSummary, setFaceSummary] = useState<string | null>(null);
  const [faceResults, setFaceResults] = useState<Array<{ shape: string; score: number }>>([]);
  const [hairstyles, setHairstyles] = useState<Array<{ name: string; description: string; details: string }>>([]);
  const [generatingImage, setGeneratingImage] = useState<number | null>(null);
  const [generatedImages, setGeneratedImages] = useState<Record<number, string>>({});
  const [detectBusy, setDetectBusy] = useState(false);
  const [gptBusyButton, setGptBusyButton] = useState(false);
  const [imagesBusy, setImagesBusy] = useState(false);
  const [signedPhotoUrl, setSignedPhotoUrl] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [step1Done, setStep1Done] = useState(false);
  const [step2Done, setStep2Done] = useState(false);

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
    setDetectBusy(true);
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

  const handleDetectAndSave = async () => {
    if (!photoUri) {
      setError('No photo found. Please retake.');
      return;
    }

    const openAiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
    const faceApiKey = process.env.EXPO_PUBLIC_FACE_API_KEY;
    if (!openAiKey) {
      setError('Missing OpenAI API key. Add EXPO_PUBLIC_OPENAI_API_KEY to .env.');
      return;
    }
    if (!faceApiKey) {
      setError('Missing Face API key. Add EXPO_PUBLIC_FACE_API_KEY to .env.');
      return;
    }

    setBusy(true);
    setError(null);
    setGptAnswer(null);
    setFaceSummary(null);
    setFaceResults([]);
    setHairstyles([]);
    setGeneratedImages({});
    setStep1Done(false);
    setStep2Done(false);
    setSignedPhotoUrl(null);

    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData?.user) {
        setError(userError?.message ?? 'No user found.');
        return;
      }
      setCurrentUserId(userData.user.id);

      const base64 = await FileSystem.readAsStringAsync(photoUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const bytes = base64ToUint8Array(base64);
      if (!bytes.byteLength) {
        setError('Captured photo is empty. Please retake and try again.');
        return;
      }

      // Step 1: Detect face shape (with retry via center crop if multiple faces)
      console.log('[DEBUG] Face API detect start');
      let detection = await detectFaceShape(base64, faceApiKey);

      if (detection.message === 'More than one face detected') {
        console.log('[DEBUG] Multiple faces detected; attempting center crop retry');
      if (typeof ImageManipulator.manipulateAsync === 'function') {
        const noop = await ImageManipulator.manipulateAsync(
          photoUri,
          [],
          { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG }
        );
        const w = noop.width ?? 0;
        const h = noop.height ?? 0;
        const side = Math.floor(Math.min(w, h) * 0.7);
        const crop = {
          originX: Math.max(0, Math.floor((w - side) / 2)),
          originY: Math.max(0, Math.floor((h - side) / 2)),
          width: side,
          height: side,
        };

        const cropped = await ImageManipulator.manipulateAsync(
          photoUri,
          [{ crop }],
          { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG, base64: true }
        );

        const croppedBase64 = cropped.base64;
        if (croppedBase64) {
          detection = await detectFaceShape(croppedBase64, faceApiKey);
        }
      } else {
        setError('Multiple faces detected. Please retake with a single face centered (auto-crop not available on this build).');
        return;
      }
      }

      if (detection.error) {
        setError(detection.error);
        return;
      }
      if (detection.message) {
        setError(`Face API message: ${detection.message}`);
        return;
      }

      const shapeResults: Array<{ shape: string; score: number }> = detection?.shapeResults ?? [];
      const shapeSummary = detection?.shapeSummary ?? '';
      setFaceSummary(shapeSummary);
      setFaceResults(shapeResults);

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

      setSignedPhotoUrl(signedData.signedUrl);
      setStep1Done(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Detect/save failed';
      setError(message);
      console.log('[DEBUG] handleDetectAndSave error', err);
    } finally {
      setBusy(false);
      setDetectBusy(false);
    }
  };

  const handleGptHairstyles = async () => {
    if (!photoUri) {
      setError('No photo found. Please retake.');
      return;
    }
    if (!signedPhotoUrl) {
      setError('Run face detection/upload first.');
      return;
    }
    const openAiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
    if (!openAiKey) {
      setError('Missing OpenAI API key. Add EXPO_PUBLIC_OPENAI_API_KEY to .env.');
      return;
    }
    setGptBusy(true);
    setGptBusyButton(true);
    setError(null);
    setHairstyles([]);
    setGeneratedImages({});
    setStep2Done(false);

    try {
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
                  `Detected face shapes and scores: ${faceSummary || 'unknown'}. ` +
                  'Based only on the geometric features (jawline, cheekbones, forehead, hairline) suggest the top 3 hairstyles that ' +
                  'would visually balance or enhance these shapes. Avoid any assumptions about identity. ' +
                  'Return your response as JSON with this exact structure: ' +
                  '{ "hairstyles": [{ "name": "hairstyle name", "description": "detailed instructions for a barber on how to cut and style this haircut", "details": "additional styling tips, maintenance notes, and comments about this haircut" }] }',
              },
              { type: 'image_url', image_url: { url: signedPhotoUrl } },
            ],
          },
        ],
        response_format: { type: 'json_object' },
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
      
      try {
        const parsed = JSON.parse(content);
        const hairstylesData = parsed?.hairstyles || [];
        setHairstyles(hairstylesData);
        const formatted = hairstylesData.map((h: any, i: number) => 
          `${i + 1}. ${h.name}\n\n` +
          `   Cut Instructions:\n   ${h.description}\n\n` +
          `   Additional Details:\n   ${h.details}`
        ).join('\n\n---\n\n');
        setGptAnswer(formatted || content);
        setStep2Done(true);
      } catch {
        setGptAnswer(typeof content === 'string' ? content : JSON.stringify(content));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'GPT failed';
      setError(message);
      console.log('[DEBUG] handleGptHairstyles error', err);
    } finally {
      setGptBusy(false);
      setGptBusyButton(false);
    }
  };

  const handleGenerateImages = async () => {
    if (!step2Done || !hairstyles.length) {
      setError('Run GPT to get hairstyles first.');
      return;
    }
    if (!currentUserId) {
      setError('No user found. Please re-login.');
      return;
    }
    setError(null);
    setGeneratedImages({});
    setGptBusy(true);
    setImagesBusy(true);
    try {
      for (let i = 0; i < hairstyles.length; i++) {
        await generateHairstyleImage(i, currentUserId);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Image generation failed';
      setError(message);
    } finally {
      setGptBusy(false);
      setImagesBusy(false);
    }
  };

  const generateHairstyleImage = async (index: number, userId?: string) => {
    const googleApiKey = process.env.EXPO_PUBLIC_GOOGLE_API_KEY;
    if (!googleApiKey) {
      setError('Missing Google API key. Add EXPO_PUBLIC_GOOGLE_API_KEY to .env.');
      return;
    }
    if (!photoUri) {
      setError('No photo available. Please retake and run analysis first.');
      return;
    }

    const hairstyle = hairstyles[index];
    if (!hairstyle) return;

    const uid = userId ?? currentUserId;
    if (!uid) {
      setError('No user found. Please re-login.');
      return;
    }

    setGeneratingImage(index);

    try {
      // Read the original captured photo as base64 so we keep user features intact
      const base64 = await FileSystem.readAsStringAsync(photoUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const prompt = `Edit this photo to show the person with the "${hairstyle.name}" hairstyle. Keep their face, skin tone, and features exactly the same. Only change the hair to match the ${hairstyle.name} style: ${hairstyle.description}`;

      // Google Nano Banana (Gemini 2.5 Flash Image) - supports image editing
      const body = {
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: 'image/jpeg',
                  data: base64,
                },
              },
            ],
          },
        ],
      };

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${googleApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      );

      if (!response.ok) {
        const text = await response.text();
        console.log(`[DEBUG] Image generation error for hairstyle ${index}:`, text);
        return;
      }

      const data = await response.json();
      const parts = data?.candidates?.[0]?.content?.parts ?? [];
      const inline = parts.find((p: any) => p.inlineData?.data);

      if (inline?.inlineData?.data) {
        // Convert base64 to bytes for Supabase upload
        const imageBase64 = inline.inlineData.data;
        const imageBytes = base64ToUint8Array(imageBase64);
        
        // Upload to Supabase
        const filePath = `${uid}/hairstyles/${Date.now()}_${index}.png`;
        const { error: uploadError } = await supabase.storage
          .from(PHOTO_BUCKET)
          .upload(filePath, imageBytes.buffer, {
            contentType: 'image/png',
            upsert: true,
          });

        if (uploadError) {
          console.log(`[DEBUG] Upload error for hairstyle ${index}:`, uploadError);
          return;
        }

        // Create signed URL for display
        const { data: signedData } = await supabase.storage
          .from(PHOTO_BUCKET)
          .createSignedUrl(filePath, 60 * 60 * 24); // 24 hour URL

        if (signedData?.signedUrl) {
          setGeneratedImages((prev) => ({ ...prev, [index]: signedData.signedUrl }));
        }
      }
    } catch (err) {
      console.log('[DEBUG] generateHairstyleImage error', err);
    } finally {
      setGeneratingImage(null);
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
                setFaceSummary(null);
                setFaceResults([]);
                setHairstyles([]);
                setGeneratedImages({});
                setSignedPhotoUrl(null);
                setCurrentUserId(null);
                setStep1Done(false);
                setStep2Done(false);
              }}
              style={[styles.button, styles.secondaryButton]}
              disabled={busy || gptBusy}
            >
              <Text style={[styles.buttonText, styles.secondaryButtonText]}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDetectAndSave}
              style={styles.button}
              disabled={busy || gptBusy || detectBusy}
            >
              {detectBusy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>1) Detect & Upload</Text>}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleGptHairstyles}
              style={styles.button}
              disabled={busy || gptBusyButton || !step1Done}
            >
              {gptBusyButton ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>2) Get GPT Hairstyles</Text>}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleGenerateImages}
              style={styles.button}
              disabled={busy || imagesBusy || !step2Done || generatingImage !== null}
            >
              {generatingImage !== null || imagesBusy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>3) Generate Images</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={signOut} style={styles.button} disabled={busy || gptBusy}>
              <Text style={styles.buttonText}>Sign out</Text>
            </TouchableOpacity>
          </View>
          {faceSummary ? (
            <Text style={styles.successText}>Face shapes: {faceSummary}</Text>
          ) : null}
          {faceResults?.length ? (
            <View style={{ width: '100%' }}>
              {faceResults.slice(0, 6).map((r, idx) => (
                <Text key={`${r.shape}-${idx}`} style={styles.gptText}>
                  {r.shape}: {r.score}
                </Text>
              ))}
            </View>
          ) : null}
          {savedPath ? (
            <Text style={styles.successText}>Saved to {savedPath}</Text>
          ) : null}
          {hairstyles.length > 0 ? (
            <View style={{ width: '100%', gap: 16, marginTop: 16 }}>
              <Text style={styles.title}>Recommended Hairstyles</Text>
              {hairstyles.map((h, idx) => (
                <View key={idx} style={styles.hairstyleCard}>
                  <Text style={styles.hairstyleName}>{idx + 1}. {h.name}</Text>
                  {generatedImages[idx] ? (
                    <Image
                      source={{ uri: generatedImages[idx] }}
                      style={styles.generatedPreview}
                      resizeMode="cover"
                    />
                  ) : generatingImage === idx ? (
                    <View style={{ padding: 20, alignItems: 'center' }}>
                      <ActivityIndicator color="#4f46e5" size="large" />
                      <Text style={styles.gptText}>Generating image...</Text>
                    </View>
                  ) : null}
                  <Text style={styles.hairstyleLabel}>Cut Instructions:</Text>
                  <Text style={styles.hairstyleText}>{h.description}</Text>
                  <Text style={styles.hairstyleLabel}>Additional Details:</Text>
                  <Text style={styles.hairstyleText}>{h.details}</Text>
                </View>
              ))}
            </View>
          ) : gptAnswer ? (
            <Text style={styles.gptText}>{gptAnswer}</Text>
          ) : null}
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
  hairstyleCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  hairstyleName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  hairstyleLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginTop: 8,
    marginBottom: 4,
  },
  hairstyleText: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  generatedPreview: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    marginTop: 12,
    backgroundColor: '#e5e7eb',
  },
});
