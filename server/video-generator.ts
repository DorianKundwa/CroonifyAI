import ffmpeg from 'fluent-ffmpeg';
import { promises as fs } from 'fs';
import path from 'path';

interface LyricTiming {
  text: string;
  startTime: number;
  endTime: number;
}

/**
 * Get audio duration using ffprobe
 */
async function getAudioDuration(audioPath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(audioPath, (err, metadata) => {
      if (err) {
        console.error('Error probing audio:', err);
        resolve(60); // Default to 60 seconds on error
        return;
      }
      const duration = metadata.format.duration || 60;
      resolve(duration);
    });
  });
}

/**
 * Create timing information for lyrics
 */
function createLyricTimings(lyrics: string, duration: number): LyricTiming[] {
  const lines = lyrics.split('\n').filter(line => line.trim().length > 0);
  
  if (lines.length === 0) {
    return [{ text: 'No lyrics provided', startTime: 0, endTime: duration }];
  }

  const timePerLine = duration / lines.length;
  
  return lines.map((line, index) => ({
    text: line.trim(),
    startTime: index * timePerLine,
    endTime: (index + 1) * timePerLine
  }));
}

/**
 * Escape text for ffmpeg drawtext filter
 */
function escapeText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/:/g, '\\:')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/,/g, '\\,');
}

/**
 * Create drawtext filter for animated lyrics
 */
function createDrawtextFilter(lyricTimings: LyricTiming[], duration: number): string {
  const filters: string[] = [];
  
  lyricTimings.forEach((timing, index) => {
    const escapedText = escapeText(timing.text);
    const enableExpr = `between(t,${timing.startTime},${timing.endTime})`;
    
    // Main text with shadow
    filters.push(
      `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:` +
      `text='${escapedText}':` +
      `fontcolor=white:fontsize=60:` +
      `x=(w-text_w)/2:y=(h-text_h)/2:` +
      `shadowcolor=black:shadowx=3:shadowy=3:` +
      `enable='${enableExpr}'`
    );
  });

  // Progress bar background
  filters.push(
    `drawbox=x=(w-w*0.8)/2:y=h-100:w=w*0.8:h=8:color=white@0.3:t=fill`
  );

  // Progress bar fill (animated)
  filters.push(
    `drawbox=x=(w-w*0.8)/2:y=h-100:w=w*0.8*t/${duration}:h=8:color=0x8B5CF6:t=fill`
  );

  return filters.join(',');
}

/**
 * Create karaoke video with synchronized lyrics using ffmpeg
 */
export async function createKaraokeVideo(
  audioPath: string,
  lyrics: string,
  outputPath: string
): Promise<boolean> {
  try {
    // Get audio duration
    const duration = await getAudioDuration(audioPath);
    console.log(`Audio duration: ${duration} seconds`);

    // Create lyric timings
    const lyricTimings = createLyricTimings(lyrics, duration);
    console.log(`Created ${lyricTimings.length} lyric segments`);

    // Create drawtext filter
    const textFilter = createDrawtextFilter(lyricTimings, duration);

    console.log('Generating video with ffmpeg...');

    // Generate video with ffmpeg
    await new Promise<void>((resolve, reject) => {
      ffmpeg()
        // Create a purple gradient background
        .input('color=c=0x6B21A8:s=1280x720:d=' + duration)
        .inputOptions(['-f', 'lavfi'])
        // Add audio
        .input(audioPath)
        // Apply filters
        .complexFilter([
          // Create gradient overlay
          `[0:v]geq=r='255*((Y/H)*0.3+0.4)':g='0':b='128+(Y/H)*80'[bg]`,
          // Add text overlays
          `[bg]${textFilter}[v]`
        ])
        .outputOptions([
          '-map', '[v]',
          '-map', '1:a',
          '-c:v', 'libx264',
          '-pix_fmt', 'yuv420p',
          '-c:a', 'aac',
          '-shortest',
          '-movflags', '+faststart'
        ])
        .output(outputPath)
        .on('start', (cmd) => {
          console.log('FFmpeg command:', cmd);
        })
        .on('progress', (progress) => {
          if (progress.percent) {
            console.log(`Processing: ${Math.floor(progress.percent)}%`);
          }
        })
        .on('end', () => {
          console.log('Video generation complete');
          resolve();
        })
        .on('error', (err) => {
          console.error('FFmpeg error:', err);
          reject(err);
        })
        .run();
    });

    console.log('Video created successfully!');
    return true;

  } catch (error) {
    console.error('Error creating karaoke video:', error);
    return false;
  }
}
