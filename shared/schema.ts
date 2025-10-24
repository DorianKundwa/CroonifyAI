import { z } from "zod";
import { pgTable, serial, varchar, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";

// Video styling options schema
export const videoStyleSchema = z.object({
  backgroundColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Must be a valid hex color (e.g., #6B21A8)').default('#6B21A8'),
  textColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Must be a valid hex color (e.g., #FFFFFF)').default('#FFFFFF'),
  fontSize: z.number().min(24).max(72).default(48),
  fontFamily: z.enum(['DejaVu Sans', 'Arial', 'Times New Roman', 'Courier New']).default('DejaVu Sans'),
  animationStyle: z.enum(['none', 'fade-in', 'slide-up', 'slide-down', 'zoom-in']).default('none'),
});

export type VideoStyle = z.infer<typeof videoStyleSchema>;

// Video quality and resolution options schema
export const videoQualitySchema = z.object({
  resolution: z.enum(['720p', '1080p']).default('720p'),
  quality: z.enum(['fast', 'medium', 'high']).default('medium'),
});

export type VideoQuality = z.infer<typeof videoQualitySchema>;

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
  style: videoStyleSchema.optional(),
  quality: videoQualitySchema.optional(),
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
  style: videoStyleSchema.optional(),
  quality: videoQualitySchema.optional(),
});

export type CreateVideoJobInput = z.infer<typeof createVideoJobSchema>;

// Insert schemas for storage
export const insertVideoJobSchema = z.object({
  audioFilename: z.string(),
  lyricsText: z.string(),
  style: videoStyleSchema.optional(),
  quality: videoQualitySchema.optional(),
  status: z.enum(['uploading', 'processing', 'analyzing', 'syncing', 'generating', 'completed', 'failed']).default('uploading'),
  progress: z.number().default(0),
});

export type InsertVideoJob = z.infer<typeof insertVideoJobSchema>;

// Database Tables
export const videos = pgTable("videos", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  audioFilename: varchar("audio_filename", { length: 255 }).notNull(),
  lyricsText: text("lyrics_text").notNull(),
  videoFilename: varchar("video_filename", { length: 255 }),
  
  // Style settings
  backgroundColor: varchar("background_color", { length: 7 }).notNull().default('#6B21A8'),
  textColor: varchar("text_color", { length: 7 }).notNull().default('#FFFFFF'),
  fontSize: integer("font_size").notNull().default(48),
  fontFamily: varchar("font_family", { length: 50 }).notNull().default('DejaVu Sans'),
  animationStyle: varchar("animation_style", { length: 20 }).notNull().default('none'),
  
  // Quality settings
  resolution: varchar("resolution", { length: 10 }).notNull().default('720p'),
  quality: varchar("quality", { length: 10 }).notNull().default('medium'),
  
  // Status tracking
  status: varchar("status", { length: 20 }).notNull().default('uploading'),
  progress: integer("progress").notNull().default(0),
  errorMessage: text("error_message"),
  
  // Future features
  backgroundImageFilename: varchar("background_image_filename", { length: 255 }),
  backgroundMusicFilename: varchar("background_music_filename", { length: 255 }),
  
  // Timestamps
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Video = typeof videos.$inferSelect;
export const insertVideoSchema = createInsertSchema(videos).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
});
export type InsertVideo = z.infer<typeof insertVideoSchema>;
