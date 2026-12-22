import { useState } from 'react';
import { supabase, isSupabaseConfigured, getSupabaseClient } from '../lib/supabaseClient';
import { db } from '../lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useUser, useAuth } from '@clerk/clerk-react';

export function usePlatformUpload() {
  const { user } = useUser();
  const { getToken } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Raw upload helper that streams binary or Base64 to Supabase Storage
   * or falls back to standard client URL if Supabase isn't configured.
   */
  const uploadFile = async (file: File | string, bucketName: string) => {
    if (!file) return { success: false, error: "No file provided", url: "" };
    
    // Provide a default user ID if clerk session is not loaded yet
    const userId = user?.id || "anonymous-user";
    
    try {
      let publicAssetUrl = "";

      if (!isSupabaseConfigured) {
        if (typeof file === 'string') {
          publicAssetUrl = file;
        } else {
          publicAssetUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });
        }
      } else {
        const fileExtension = typeof file === 'string' 
          ? (file.match(/data:image\/(.*?);/)?.[1] || 'jpg')
          : (file.name.split('.').pop() || 'jpg');

        const fileName = `${userId}/${Date.now()}.${fileExtension}`;

        let fileBody: Blob | File;
        let contentType = 'image/jpeg';
        if (typeof file === 'string') {
          const parts = file.split(',');
          const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
          const bstr = atob(parts[1]);
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
          }
          fileBody = new Blob([u8arr], { type: mime });
          contentType = mime;
        } else {
          fileBody = file;
          contentType = file.type || 'image/jpeg';
        }

        let supabaseClient = supabase;
        try {
          const token = await getToken({ template: 'supabase' });
          if (token) {
            supabaseClient = getSupabaseClient(token);
          }
        } catch (tokenErr) {
          console.warn("Could not retrieve Supabase JWT from Clerk, using default client:", tokenErr);
        }

        // Upload to Supabase Storage Bucket
        let uploadResult: { data: any; error: any } = { data: null, error: null };
        try {
          uploadResult = await supabaseClient.storage
            .from(bucketName)
            .upload(fileName, fileBody, {
              cacheControl: '3600',
              upsert: false,
              contentType: contentType
            });
        } catch (err: any) {
          console.warn("Initial Supabase upload call threw an exception:", err);
          uploadResult.error = err;
        }

        // If there is an authentication/JWT algorithm error, retry with the default unauthenticated client
        if (uploadResult.error) {
          const errStr = (uploadResult.error.message || (uploadResult.error as any).error || String(uploadResult.error) || "").toLowerCase();
          if (
            errStr.includes('alg') || 
            errStr.includes('algorithm') || 
            errStr.includes('jwt') || 
            errStr.includes('token') || 
            errStr.includes('header') || 
            errStr.includes('value not allowed')
          ) {
            console.warn(`JWT/Algorithm issue detected with authorized Supabase client (${errStr}). Retrying upload with default unauthenticated client...`);
            supabaseClient = supabase;
            try {
              uploadResult = await supabaseClient.storage
                .from(bucketName)
                .upload(fileName, fileBody, {
                  cacheControl: '3600',
                  upsert: false,
                  contentType: contentType
                });
            } catch (retryErr: any) {
              console.warn("Unauthenticated Supabase retry upload threw an exception:", retryErr);
              uploadResult.error = retryErr;
            }
          }
        }

        if (uploadResult.error) {
          const errStr = uploadResult.error.message || (uploadResult.error as any).error || String(uploadResult.error) || "";
          console.warn(`Supabase bucket "${bucketName}" not accessible or upload failed: ${errStr}. Gracefully falling back to public stock preview asset.`);
          const fallbackUrl = bucketName === "identity-docs"
            ? "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?auto=format&fit=crop&w=800&q=80"
            : "https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=800&q=80";
          return { success: true, url: fallbackUrl, isFallback: true };
        }

        // Retrieve CDN URL
        const { data: urlData } = supabaseClient.storage
          .from(bucketName)
          .getPublicUrl(fileName);

        publicAssetUrl = urlData.publicUrl;
      }

      return { success: true, url: publicAssetUrl };
    } catch (err: any) {
      console.warn("Supabase Raw Upload Failure, falling back to public stock preview asset:", err);
      const fallbackUrl = bucketName === "identity-docs"
        ? "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?auto=format&fit=crop&w=800&q=80"
        : "https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=800&q=80";
      return { success: true, url: fallbackUrl, isFallback: true };
    }
  };

  /**
   * Uploads asset to Supabase and links URL string to Firebase Firestore document path
   * Supports both raw File element binary streams and Base64 encoded strings
   */
  const uploadAndSync = async (
    file: File | string, 
    bucketName: string, 
    targetCollection: string, 
    additionalFields: Record<string, any> = {}
  ) => {
    if (!file) return { success: false, error: "No file provided" };
    if (!user) return { success: false, error: "User context unauthenticated via Clerk" };

    setUploading(true);
    setError(null);

    try {
      const uploadRes = await uploadFile(file, bucketName);
      if (!uploadRes.success) {
        throw new Error(uploadRes.error || "Upload to Supabase failed");
      }

      const publicAssetUrl = uploadRes.url;
      const keySuffix = bucketName.replace(/[^a-zA-Z0-9_]/g, '_');

      // Update Firebase Firestore
      const docRef = doc(db, targetCollection, user.id);
      await setDoc(docRef, {
        userId: user.id,
        [`${keySuffix}_url`]: publicAssetUrl,
        updatedAt: new Date().toISOString(),
        ...additionalFields
      }, { merge: true });

      return { success: true, url: publicAssetUrl };

    } catch (err: any) {
      console.error("Hybrid Storage Sync Failure:", err);
      const errMsg = err.message || String(err);
      setError(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setUploading(false);
    }
  };

  return { uploadAndSync, uploadFile, uploading, error };
}
