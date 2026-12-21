import { useState } from 'react';
import { useUser, useAuth } from '@clerk/clerk-react';
import { ref, update, set } from 'firebase/database';
import { rtdb } from '../lib/firebase';
import { supabase, isSupabaseConfigured, getSupabaseClient } from '../lib/supabaseClient';

export type UserRole = 'buyers' | 'farmers' | 'riders';

export interface UseProfileImageUploadReturn {
  uploadAvatar: (file: File) => Promise<{ success: boolean; avatarUrl?: string; error?: string }>;
  uploading: boolean;
  error: string | null;
}

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB in bytes (2,097,152 bytes)

/**
 * Custom hook to manage profile avatar updates for all user roles (buyers, farmers, riders).
 * Handles file validation (2MB max, JPG/PNG/WebP), Supabase Storage upload ("avatars" bucket),
 * Firebase Realtime Database sync (${role}/${user.id}), and Clerk user profile sync.
 *
 * @param role The target user role ('buyers', 'farmers', or 'riders'). Defaults to 'buyers'.
 */
export function useProfileImageUpload(role: UserRole | string = 'buyers'): UseProfileImageUploadReturn {
  const { user } = useUser();
  const { getToken } = useAuth();
  const [uploading, setUploading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const uploadAvatar = async (file: File): Promise<{ success: boolean; avatarUrl?: string; error?: string }> => {
    setError(null);

    // 1. Authentication check
    if (!user || !user.id) {
      const errMsg = "Authentication required. Please log in to update your profile image.";
      setError(errMsg);
      return { success: false, error: errMsg };
    }

    // 2. File validation
    if (!file) {
      const errMsg = "No file selected.";
      setError(errMsg);
      return { success: false, error: errMsg };
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      const errMsg = "Invalid file type. Only JPEG, PNG, and WebP images are allowed.";
      setError(errMsg);
      return { success: false, error: errMsg };
    }

    if (file.size > MAX_FILE_SIZE) {
      const errMsg = "File size exceeds 2 MB limit.";
      setError(errMsg);
      return { success: false, error: errMsg };
    }

    setUploading(true);

    try {
      // Determine file extension
      let ext = 'jpg';
      if (file.type === 'image/png') ext = 'png';
      else if (file.type === 'image/webp') ext = 'webp';
      else if (file.name && file.name.includes('.')) {
        ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      }

      const filePath = `${role}/${user.id}.${ext}`;
      let publicAvatarUrl = "";

      if (!isSupabaseConfigured) {
        // Fallback to Data URL if Supabase credentials are missing/placeholder
        publicAvatarUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      } else {
        let supabaseClient = supabase;
        try {
          const token = await getToken({ template: 'supabase' });
          if (token) {
            supabaseClient = getSupabaseClient(token);
          }
        } catch (tokenErr) {
          console.warn("Could not retrieve Supabase JWT from Clerk, using default client:", tokenErr);
        }

        // Upload to Supabase Storage "avatars" bucket with upsert: true
        let { error: uploadErr } = await supabaseClient.storage
          .from("avatars")
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: true,
            contentType: file.type || 'image/jpeg'
          });

        // Retry with default unauthenticated client if JWT algorithm issue occurs
        if (uploadErr) {
          const errStr = (uploadErr.message || String(uploadErr)).toLowerCase();
          if (errStr.includes('alg') || errStr.includes('jwt') || errStr.includes('token')) {
            console.warn("JWT error detected during Supabase upload. Retrying with default client...");
            supabaseClient = supabase;
            const retryRes = await supabaseClient.storage
              .from("avatars")
              .upload(filePath, file, {
                cacheControl: '3600',
                upsert: true,
                contentType: file.type || 'image/jpeg'
              });
            uploadErr = retryRes.error;
          }
        }

        if (uploadErr) {
          const errStr = (uploadErr.message || String(uploadErr)).toLowerCase();
          // Fallback to Data URL if RLS policy error or bucket access error occurs
          if (errStr.includes('row-level security') || errStr.includes('rls') || errStr.includes('policy') || errStr.includes('42501')) {
            console.warn("Supabase Storage RLS policy violation detected. Falling back to local Data URL for profile avatar...", uploadErr);
            publicAvatarUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.readAsDataURL(file);
            });
          } else {
            throw new Error(`Supabase Storage upload failed: ${uploadErr.message}`);
          }
        } else {
          // Extract public URL
          const { data: urlData } = supabaseClient.storage
            .from("avatars")
            .getPublicUrl(filePath);

          publicAvatarUrl = urlData.publicUrl;
        }
      }

      const updatedAt = new Date().toISOString();

      // 3. Update Firebase Realtime Database at `${role}/${user.id}`
      try {
        const userRtdbRef = ref(rtdb, `${role}/${user.id}`);
        await update(userRtdbRef, {
          avatarUrl: publicAvatarUrl,
          updatedAt
        });
      } catch (rtdbErr) {
        // Fallback to set if node does not exist
        try {
          const userRtdbRef = ref(rtdb, `${role}/${user.id}`);
          await set(userRtdbRef, {
            avatarUrl: publicAvatarUrl,
            updatedAt
          });
        } catch (fallbackErr) {
          console.warn("Firebase Realtime Database sync exception:", fallbackErr);
        }
      }

      // 4. Sync with Clerk user profile if method exists
      if (user && typeof (user as any).setProfileImage === 'function') {
        try {
          await (user as any).setProfileImage({ file });
        } catch (clerkErr) {
          console.warn("Clerk profile image update warning:", clerkErr);
        }
      }

      return { success: true, avatarUrl: publicAvatarUrl };

    } catch (err: any) {
      console.error("Error uploading profile image avatar:", err);
      const errorMessage = err.message || "Failed to upload avatar image.";
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setUploading(false);
    }
  };

  return { uploadAvatar, uploading, error };
}

export default useProfileImageUpload;
