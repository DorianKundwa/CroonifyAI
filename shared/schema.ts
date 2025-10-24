import { z } from "zod";

// Video generation job schema
export const videoJobSchema = z.object({
  id: z.string(),
  status: z.enum(['uploading', 'processing', 'analyzing', 'syncing', 'generating', 'completed', 'failed']),
  audioFilename: z.string().optional(),
  lyricsText: z.string().optional(),
  videoFilename: z.string().optional(),
  progress: z.number().min(0).max(100),
  currentStage: z.string().optional(),
  errorMessage: z.string().optional(),
  createdAt: z.string(),
});

export type VideoJob = z.infer<typeof videoJobSchema>;

// Upload request schemas
export const uploadAudioSchema = z.object({
  audioFile: z.instanceof(File).refine(
    (file) => ['audio/mpeg', 'audio/wav', 'audio/mp3'].includes(file.type),
    'Audio file must be MP3 or WAV format'
  ),
});

export const uploadLyricsSchema = z.object({
  lyricsText: z.string().min(1, 'Lyrics text is required'),
});

export const createVideoJobSchema = z.object({
  audioFilename: z.string(),
  lyricsText: z.string(),
});

export type CreateVideoJobInput = z.infer<typeof createVideoJobSchema>;

// Insert schemas for storage
export const insertVideoJobSchema = z.object({
  audioFilename: z.string(),
  lyricsText: z.string(),
  status: z.enum(['uploading', 'processing', 'analyzing', 'syncing', 'generating', 'completed', 'failed']).default('uploading'),
  progress: z.number().default(0),
});

export type InsertVideoJob = z.infer<typeof insertVideoJobSchema>;
