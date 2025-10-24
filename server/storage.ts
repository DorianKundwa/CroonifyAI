import { randomUUID } from "crypto";
import type { VideoJob, VideoStyle, VideoQuality, Video, InsertVideo } from "@shared/schema";
import { videos } from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  createJob(audioFilename: string, lyricsText: string, style?: VideoStyle, quality?: VideoQuality, backgroundMusicFilename?: string): Promise<VideoJob>;
  getJob(id: string): Promise<VideoJob | undefined>;
  updateJob(id: string, updates: Partial<VideoJob>): Promise<VideoJob | undefined>;
  getAllJobs(): Promise<VideoJob[]>;
  
  // New methods for persistent video storage
  saveVideo(title: string, audioFilename: string, lyricsText: string, style: VideoStyle, quality: VideoQuality, backgroundMusicFilename?: string): Promise<Video>;
  getVideo(id: number): Promise<Video | undefined>;
  getAllVideos(): Promise<Video[]>;
  updateVideo(id: number, updates: Partial<InsertVideo>): Promise<Video | undefined>;
  deleteVideo(id: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  private jobs: Map<string, VideoJob>;

  constructor() {
    this.jobs = new Map();
  }

  // Legacy job methods - keep in-memory for now since jobs are transient
  async createJob(audioFilename: string, lyricsText: string, style?: VideoStyle, quality?: VideoQuality, backgroundMusicFilename?: string): Promise<VideoJob> {
    const id = randomUUID();
    const job: VideoJob = {
      id,
      status: 'uploading',
      audioFilename,
      lyricsText,
      style,
      quality,
      progress: 0,
      createdAt: new Date().toISOString(),
      backgroundMusicFilename,
    };
    this.jobs.set(id, job);
    return job;
  }

  async getJob(id: string): Promise<VideoJob | undefined> {
    return this.jobs.get(id);
  }

  async updateJob(id: string, updates: Partial<VideoJob>): Promise<VideoJob | undefined> {
    const job = this.jobs.get(id);
    if (!job) return undefined;
    
    const updatedJob = { ...job, ...updates };
    this.jobs.set(id, updatedJob);
    return updatedJob;
  }

  async getAllJobs(): Promise<VideoJob[]> {
    return Array.from(this.jobs.values());
  }

  // New persistent video methods using database
  async saveVideo(title: string, audioFilename: string, lyricsText: string, style: VideoStyle, quality: VideoQuality, backgroundMusicFilename?: string): Promise<Video> {
    const [video] = await db
      .insert(videos)
      .values({
        title,
        audioFilename,
        lyricsText,
        backgroundColor: style.backgroundColor,
        textColor: style.textColor,
        fontSize: style.fontSize,
        fontFamily: style.fontFamily,
        animationStyle: style.animationStyle,
        resolution: quality.resolution,
        quality: quality.quality,
        status: 'processing',
        progress: 0,
        backgroundMusicFilename: backgroundMusicFilename || null,
      })
      .returning();
    return video;
  }

  async getVideo(id: number): Promise<Video | undefined> {
    const [video] = await db.select().from(videos).where(eq(videos.id, id));
    return video || undefined;
  }

  async getAllVideos(): Promise<Video[]> {
    return await db.select().from(videos).orderBy(desc(videos.createdAt));
  }

  async updateVideo(id: number, updates: Partial<InsertVideo>): Promise<Video | undefined> {
    const [video] = await db
      .update(videos)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(videos.id, id))
      .returning();
    return video || undefined;
  }

  async deleteVideo(id: number): Promise<boolean> {
    const result = await db.delete(videos).where(eq(videos.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }
}

export const storage = new DatabaseStorage();
