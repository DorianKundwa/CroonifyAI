import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import path from "path";
import { promises as fs } from "fs";
import { createKaraokeVideo } from "./video-generator";
import { videoStyleSchema, videoQualitySchema } from "@shared/schema";

// Configure multer for file uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: async (req, file, cb) => {
      const uploadsDir = path.join(process.cwd(), 'uploads');
      await fs.mkdir(uploadsDir, { recursive: true });
      cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
      const uniqueName = `${Date.now()}-${file.originalname}`;
      cb(null, uniqueName);
    }
  }),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const audioTypes = ['audio/mpeg', 'audio/wav', 'audio/mp3', 'audio/x-wav'];
    
    if ((file.fieldname === 'audio' || file.fieldname === 'backgroundMusic') && audioTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type for ${file.fieldname}`));
    }
  }
});

// Upload middleware for jobs and videos that may include background music
const uploadFields = upload.fields([
  { name: 'audio', maxCount: 1 },
  { name: 'backgroundMusic', maxCount: 1 }
]);

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy" });
  });

  // Create new video generation job
  app.post("/api/jobs", uploadFields, async (req, res) => {
    try {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      
      if (!files || !files.audio || files.audio.length === 0) {
        return res.status(400).json({ message: "Audio file is required" });
      }

      const audioFile = files.audio[0];
      const backgroundMusicFile = files.backgroundMusic?.[0];

      const lyrics = req.body.lyrics;
      if (!lyrics || typeof lyrics !== 'string' || lyrics.trim().length === 0) {
        return res.status(400).json({ message: "Lyrics are required" });
      }

      // Parse and validate style if provided
      let style;
      if (req.body.style) {
        try {
          const parsedStyle = JSON.parse(req.body.style);
          const validationResult = videoStyleSchema.safeParse(parsedStyle);
          
          if (validationResult.success) {
            style = validationResult.data;
          } else {
            console.error('Invalid style data:', validationResult.error);
            return res.status(400).json({
              message: "Invalid style data",
              errors: validationResult.error.errors
            });
          }
        } catch (e) {
          console.error('Failed to parse style JSON:', e);
          return res.status(400).json({ message: "Invalid style JSON format" });
        }
      }

      // Parse and validate quality if provided
      let quality;
      if (req.body.quality) {
        try {
          const parsedQuality = JSON.parse(req.body.quality);
          const validationResult = videoQualitySchema.safeParse(parsedQuality);
          
          if (validationResult.success) {
            quality = validationResult.data;
          } else {
            console.error('Invalid quality data:', validationResult.error);
            return res.status(400).json({
              message: "Invalid quality data",
              errors: validationResult.error.errors
            });
          }
        } catch (e) {
          console.error('Failed to parse quality JSON:', e);
          return res.status(400).json({ message: "Invalid quality JSON format" });
        }
      }

      // Create job in storage
      const job = await storage.createJob(audioFile.filename, lyrics, style, quality, backgroundMusicFile?.filename);

      // Start video generation in background
      generateVideoAsync(
        job.id, 
        audioFile.path, 
        lyrics, 
        style, 
        quality,
        backgroundMusicFile?.path
      );

      res.json(job);
    } catch (error) {
      console.error('Error creating job:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : 'Failed to create job'
      });
    }
  });

  // Get job status
  app.get("/api/jobs/:id", async (req, res) => {
    try {
      const job = await storage.getJob(req.params.id);
      
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      res.json(job);
    } catch (error) {
      console.error('Error fetching job:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : 'Failed to fetch job'
      });
    }
  });

  // Download video
  app.get("/api/download/:id", async (req, res) => {
    try {
      const job = await storage.getJob(req.params.id);
      
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      if (job.status !== 'completed') {
        return res.status(400).json({ message: "Video is not ready yet" });
      }

      if (!job.videoFilename) {
        return res.status(404).json({ message: "Video file not found" });
      }

      const videoPath = path.join(process.cwd(), 'videos', job.videoFilename);
      
      try {
        await fs.access(videoPath);
      } catch {
        return res.status(404).json({ message: "Video file not found on disk" });
      }

      res.download(videoPath, `karaoke_${job.id}.mp4`);
    } catch (error) {
      console.error('Error downloading video:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : 'Failed to download video'
      });
    }
  });

  // === Persistent Video Management Routes ===
  
  // Save a video to the gallery
  app.post("/api/videos", uploadFields, async (req, res) => {
    try {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      
      if (!files || !files.audio || files.audio.length === 0) {
        return res.status(400).json({ message: "Audio file is required" });
      }

      const audioFile = files.audio[0];
      const backgroundMusicFile = files.backgroundMusic?.[0];

      const { title, lyrics } = req.body;
      if (!title || typeof title !== 'string' || title.trim().length === 0) {
        return res.status(400).json({ message: "Title is required" });
      }
      if (!lyrics || typeof lyrics !== 'string' || lyrics.trim().length === 0) {
        return res.status(400).json({ message: "Lyrics are required" });
      }

      // Parse and validate style
      let style = videoStyleSchema.parse({});
      if (req.body.style) {
        try {
          const parsedStyle = JSON.parse(req.body.style);
          const validationResult = videoStyleSchema.safeParse(parsedStyle);
          if (validationResult.success) {
            style = validationResult.data;
          } else {
            return res.status(400).json({
              message: "Invalid style data",
              errors: validationResult.error.errors
            });
          }
        } catch (e) {
          return res.status(400).json({ message: "Invalid style JSON format" });
        }
      }

      // Parse and validate quality
      let quality = videoQualitySchema.parse({});
      if (req.body.quality) {
        try {
          const parsedQuality = JSON.parse(req.body.quality);
          const validationResult = videoQualitySchema.safeParse(parsedQuality);
          if (validationResult.success) {
            quality = validationResult.data;
          } else {
            return res.status(400).json({
              message: "Invalid quality data",
              errors: validationResult.error.errors
            });
          }
        } catch (e) {
          return res.status(400).json({ message: "Invalid quality JSON format" });
        }
      }

      // Save video to database
      const video = await storage.saveVideo(
        title, 
        audioFile.filename, 
        lyrics, 
        style, 
        quality,
        backgroundMusicFile?.filename
      );

      // Start video generation in background
      generateVideoForGallery(
        video.id, 
        audioFile.path, 
        lyrics, 
        style, 
        quality,
        backgroundMusicFile?.path
      );

      res.json(video);
    } catch (error) {
      console.error('Error saving video:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : 'Failed to save video'
      });
    }
  });

  // Get all saved videos
  app.get("/api/videos", async (req, res) => {
    try {
      const videos = await storage.getAllVideos();
      res.json(videos);
    } catch (error) {
      console.error('Error fetching videos:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : 'Failed to fetch videos'
      });
    }
  });

  // Get a specific video
  app.get("/api/videos/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid video ID" });
      }

      const video = await storage.getVideo(id);
      if (!video) {
        return res.status(404).json({ message: "Video not found" });
      }

      res.json(video);
    } catch (error) {
      console.error('Error fetching video:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : 'Failed to fetch video'
      });
    }
  });

  // Update a video
  app.patch("/api/videos/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid video ID" });
      }

      const video = await storage.updateVideo(id, req.body);
      if (!video) {
        return res.status(404).json({ message: "Video not found" });
      }

      res.json(video);
    } catch (error) {
      console.error('Error updating video:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : 'Failed to update video'
      });
    }
  });

  // Delete a video
  app.delete("/api/videos/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid video ID" });
      }

      const video = await storage.getVideo(id);
      if (!video) {
        return res.status(404).json({ message: "Video not found" });
      }

      // Delete video file if it exists
      if (video.videoFilename) {
        const videoPath = path.join(process.cwd(), 'videos', video.videoFilename);
        try {
          await fs.unlink(videoPath);
        } catch (error) {
          console.warn('Failed to delete video file:', error);
        }
      }

      // Delete audio file if it exists
      if (video.audioFilename) {
        const audioPath = path.join(process.cwd(), 'uploads', video.audioFilename);
        try {
          await fs.unlink(audioPath);
        } catch (error) {
          console.warn('Failed to delete audio file:', error);
        }
      }

      const deleted = await storage.deleteVideo(id);
      if (!deleted) {
        return res.status(404).json({ message: "Video not found" });
      }

      res.json({ message: "Video deleted successfully" });
    } catch (error) {
      console.error('Error deleting video:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : 'Failed to delete video'
      });
    }
  });

  // Download saved video
  app.get("/api/videos/:id/download", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid video ID" });
      }

      const video = await storage.getVideo(id);
      if (!video) {
        return res.status(404).json({ message: "Video not found" });
      }

      if (video.status !== 'completed') {
        return res.status(400).json({ message: "Video is not ready yet" });
      }

      if (!video.videoFilename) {
        return res.status(404).json({ message: "Video file not found" });
      }

      const videoPath = path.join(process.cwd(), 'videos', video.videoFilename);
      
      try {
        await fs.access(videoPath);
      } catch {
        return res.status(404).json({ message: "Video file not found on disk" });
      }

      res.download(videoPath, `${video.title}.mp4`);
    } catch (error) {
      console.error('Error downloading video:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : 'Failed to download video'
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Background video generation
async function generateVideoAsync(jobId: string, audioPath: string, lyrics: string, style?: any, quality?: any, backgroundMusicPath?: string) {
  try {
    // Update to analyzing
    await storage.updateJob(jobId, {
      status: 'analyzing',
      progress: 25,
      currentStage: 'Analyzing Audio'
    });

    await sleep(1000);

    // Update to syncing
    await storage.updateJob(jobId, {
      status: 'syncing',
      progress: 50,
      currentStage: 'Syncing Lyrics'
    });

    await sleep(1000);

    // Update to generating
    await storage.updateJob(jobId, {
      status: 'generating',
      progress: 75,
      currentStage: 'Generating Video'
    });

    // Create videos directory
    const videosDir = path.join(process.cwd(), 'videos');
    await fs.mkdir(videosDir, { recursive: true });

    // Generate video
    const videoFilename = `${jobId}_karaoke.mp4`;
    const videoPath = path.join(videosDir, videoFilename);

    const success = await createKaraokeVideo(audioPath, lyrics, videoPath, style, quality, backgroundMusicPath);

    if (success) {
      await storage.updateJob(jobId, {
        status: 'completed',
        progress: 100,
        currentStage: 'Complete',
        videoFilename
      });
    } else {
      throw new Error('Video generation failed');
    }

  } catch (error) {
    console.error('Error generating video:', error);
    await storage.updateJob(jobId, {
      status: 'failed',
      errorMessage: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Background video generation for gallery videos
async function generateVideoForGallery(videoId: number, audioPath: string, lyrics: string, style?: any, quality?: any, backgroundMusicPath?: string) {
  try {
    // Update to processing
    await storage.updateVideo(videoId, {
      status: 'processing',
      progress: 25,
    });

    await sleep(1000);

    // Update to syncing
    await storage.updateVideo(videoId, {
      status: 'processing',
      progress: 50,
    });

    await sleep(1000);

    // Update to generating
    await storage.updateVideo(videoId, {
      status: 'processing',
      progress: 75,
    });

    // Create videos directory
    const videosDir = path.join(process.cwd(), 'videos');
    await fs.mkdir(videosDir, { recursive: true });

    // Generate video
    const videoFilename = `video_${videoId}_${Date.now()}.mp4`;
    const videoPath = path.join(videosDir, videoFilename);

    const success = await createKaraokeVideo(audioPath, lyrics, videoPath, style, quality, backgroundMusicPath);

    if (success) {
      await storage.updateVideo(videoId, {
        status: 'completed',
        progress: 100,
        videoFilename
      });
    } else {
      throw new Error('Video generation failed');
    }

  } catch (error) {
    console.error('Error generating video for gallery:', error);
    await storage.updateVideo(videoId, {
      status: 'failed',
      errorMessage: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
}
