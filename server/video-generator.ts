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
 * Format time for SRT format (HH:MM:SS,mmm)
 */
function formatSRTTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const millis = Math.floor((seconds % 1) * 1000);
  
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${millis.toString().padStart(3, '0')}`;
}

/**
 * Create SRT subtitle file from lyric timings
 */
async function createSubtitleFile(timings: LyricTiming[], outputPath: string): Promise<void> {
  let srtContent = '';
  
  timings.forEach((timing, index) => {
    srtContent += `${index + 1}\n`;
    srtContent += `${formatSRTTime(timing.startTime)} --> ${formatSRTTime(timing.endTime)}\n`;
    srtContent += `${timing.text}\n\n`;
  });
  
  await fs.writeFile(outputPath, srtContent, 'utf-8');
}

/**
 * Get hex color in FFmpeg format
 */
function formatColor(hexColor: string): string {
  // Remove # if present
  const hex = hexColor.replace('#', '');
  // FFmpeg uses 0xRRGGBB format
  return `0x${hex}`;
}

/**
 * Get font name for FFmpeg subtitle filter
 * Uses DejaVu fonts which are guaranteed to be available
 */
function getFFmpegFontName(fontFamily: string): string {
  const fontMap: Record<string, string> = {
    'DejaVu Sans': 'DejaVu Sans',
    'Arial': 'DejaVu Sans', // Use DejaVu Sans as Arial alternative
    'Times New Roman': 'DejaVu Serif',
    'Courier New': 'DejaVu Sans Mono',
  };
  return fontMap[fontFamily] || 'DejaVu Sans';
}

/**
 * Create karaoke video with synchronized lyrics using ffmpeg
 */
export async function createKaraokeVideo(
  audioPath: string,
  lyrics: string,
  outputPath: string,
  style?: {
    backgroundColor?: string;
    textColor?: string;
    fontSize?: number;
    fontFamily?: string;
  },
  quality?: {
    resolution?: string;
    quality?: string;
  }
): Promise<boolean> {
  // Default style values with validation fallbacks
  const backgroundColor = (style?.backgroundColor && /^#[0-9A-Fa-f]{6}$/.test(style.backgroundColor)) 
    ? style.backgroundColor 
    : '#6B21A8';
  const textColor = (style?.textColor && /^#[0-9A-Fa-f]{6}$/.test(style.textColor)) 
    ? style.textColor 
    : '#FFFFFF';
  const fontSize = (style?.fontSize && style.fontSize >= 24 && style.fontSize <= 72) 
    ? style.fontSize 
    : 48;
  const fontFamily = style?.fontFamily || 'DejaVu Sans';
  
  // Default quality values with validation fallbacks
  const resolution = (quality?.resolution === '720p' || quality?.resolution === '1080p') 
    ? quality.resolution 
    : '720p';
  const qualityPreset = (quality?.quality === 'fast' || quality?.quality === 'medium' || quality?.quality === 'high') 
    ? quality.quality 
    : 'medium';
  
  // Map resolution to video dimensions
  const videoDimensions = resolution === '1080p' ? '1920x1080' : '1280x720';
  
  // Map quality preset to FFmpeg preset
  const ffmpegPreset = qualityPreset === 'high' ? 'slow' : qualityPreset === 'fast' ? 'veryfast' : 'fast';
  
  console.log(`Using style: bg=${backgroundColor}, text=${textColor}, size=${fontSize}, font=${fontFamily}`);
  console.log(`Using quality: resolution=${resolution} (${videoDimensions}), preset=${qualityPreset} (${ffmpegPreset})`);
  
  try {
    // Get audio duration
    const duration = await getAudioDuration(audioPath);
    console.log(`Audio duration: ${duration} seconds`);

    // Create lyric timings
    const lyricTimings = createLyricTimings(lyrics, duration);
    console.log(`Created ${lyricTimings.length} lyric segments`);

    // Create subtitle file
    const subtitlePath = outputPath.replace('.mp4', '.srt');
    await createSubtitleFile(lyricTimings, subtitlePath);
    console.log(`Created subtitle file: ${subtitlePath}`);

    console.log('Generating video with ffmpeg...');

    // Convert colors to ASS format (ABGR)
    const bgColor = formatColor(backgroundColor);
    const primaryColor = textColor.replace('#', '').match(/.{2}/g)?.reverse().join('') || 'FFFFFF';
    
    // Get font name for FFmpeg
    const ffmpegFontName = getFFmpegFontName(fontFamily);

    // Generate video with ffmpeg using subtitles
    await new Promise<void>((resolve, reject) => {
      ffmpeg()
        // Create background with custom color and resolution
        .input(`color=c=${backgroundColor}:s=${videoDimensions}:d=${duration}`)
        .inputOptions(['-f', 'lavfi'])
        // Add audio
        .input(audioPath)
        // Apply subtitles with custom styling
        .outputOptions([
          '-vf', `subtitles=${subtitlePath}:force_style=FontName=${ffmpegFontName}\\,FontSize=${fontSize}\\,PrimaryColour=\\&H${primaryColor}\\,OutlineColour=\\&H000000\\,Outline=2\\,Shadow=1\\,Alignment=2\\,MarginV=50`,
          '-map', '0:v',
          '-map', '1:a',
          '-c:v', 'libx264',
          '-preset', ffmpegPreset,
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
        .on('end', async () => {
          console.log('Video generation complete');
          // Clean up subtitle file
          try {
            await fs.unlink(subtitlePath);
          } catch (err) {
            console.log('Could not delete subtitle file:', err);
          }
          resolve();
        })
        .on('error', async (err, stdout, stderr) => {
          console.error('FFmpeg error:', err.message);
          console.error('FFmpeg stderr:', stderr);
          // Clean up subtitle file on error
          try {
            await fs.unlink(subtitlePath);
          } catch (unlinkErr) {
            // Ignore unlink errors
          }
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
