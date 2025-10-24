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
    .replace(/\\/g, '\\\\\\\\')
    .replace(/'/g, "'\\\\\\\\\\\\''")
    .replace(/:/g, '\\\\:')
    .replace(/%/g, '\\\\%');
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

    console.log('Generating video with ffmpeg...');

    // Build drawtext filters for each lyric line
    const textFilters: string[] = [];
    
    lyricTimings.forEach((timing) => {
      const escapedText = escapeText(timing.text);
      const startTime = timing.startTime.toFixed(2);
      const endTime = timing.endTime.toFixed(2);
      
      textFilters.push(
        `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:` +
        `text='${escapedText}':` +
        `fontcolor=white:fontsize=48:` +
        `x=(w-text_w)/2:y=(h-text_h)/2:` +
        `shadowcolor=black@0.7:shadowx=2:shadowy=2:` +
        `enable='between(t,${startTime},${endTime})'`
      );
    });

    const allFilters = textFilters.join(',');

    // Generate video with ffmpeg using simple color source
    await new Promise<void>((resolve, reject) => {
      ffmpeg()
        // Create purple background
        .input(`color=c=#6B21A8:s=1280x720:d=${duration}`)
        .inputOptions(['-f', 'lavfi'])
        // Add audio
        .input(audioPath)
        // Apply text overlays
        .outputOptions([
          '-vf', allFilters,
          '-map', '0:v',
          '-map', '1:a',
          '-c:v', 'libx264',
          '-preset', 'fast',
          '-pix_fmt', 'yuv420p',
          '-c:a', 'aac',
          '-b:a', '192k',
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
        .on('error', (err, stdout, stderr) => {
          console.error('FFmpeg error:', err.message);
          console.error('FFmpeg stderr:', stderr);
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
