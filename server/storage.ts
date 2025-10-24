import { randomUUID } from "crypto";
import type { VideoJob, VideoStyle, VideoQuality } from "@shared/schema";

export interface IStorage {
  createJob(audioFilename: string, lyricsText: string, style?: VideoStyle, quality?: VideoQuality): Promise<VideoJob>;
  getJob(id: string): Promise<VideoJob | undefined>;
  updateJob(id: string, updates: Partial<VideoJob>): Promise<VideoJob | undefined>;
  getAllJobs(): Promise<VideoJob[]>;
}

export class MemStorage implements IStorage {
  private jobs: Map<string, VideoJob>;

  constructor() {
    this.jobs = new Map();
  }

  async createJob(audioFilename: string, lyricsText: string, style?: VideoStyle, quality?: VideoQuality): Promise<VideoJob> {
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
}

export const storage = new MemStorage();
