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
 * Create timing information for lyrics using Whisper AI
 */
async function createLyricTimingsWithWhisper(audioPath: string, lyrics: string): Promise<LyricTiming[]> {
  try {
    console.log('Using Whisper AI for voice synchronization...');
    
    // Get actual audio duration for fallback
    const duration = await getAudioDuration(audioPath);
    
    // Call Python script for Whisper synchronization
    const { spawn } = await import('child_process');
    const pythonScript = path.join(process.cwd(), 'python_backend', 'sync_lyrics_cli.py');
    
    return new Promise((resolve, reject) => {
      const python = spawn('python3', [pythonScript, audioPath, lyrics, 'base']);
      
      let stdout = '';
      let stderr = '';
      
      python.stdout.on('data', (data) => {
        stdout += data.toString();
      });
      
      python.stderr.on('data', (data) => {
        stderr += data.toString();
      });
      
      python.on('close', (code) => {
        if (code !== 0) {
          console.error('Whisper synchronization failed, using fallback');
          console.error('Error:', stderr);
          // Fallback to even distribution with actual duration
          resolve(createLyricTimingsFallback(lyrics, duration));
          return;
        }
        
        try {
          const result = JSON.parse(stdout);
          if (result.success && result.timings) {
            console.log(`Whisper synchronized ${result.timings.length} lyric lines`);
            resolve(result.timings);
          } else {
            console.error('Whisper returned error:', result.error);
            // Fallback with actual duration
            resolve(createLyricTimingsFallback(lyrics, duration));
          }
        } catch (e) {
          console.error('Failed to parse Whisper output:', e);
          // Fallback with actual duration
          resolve(createLyricTimingsFallback(lyrics, duration));
        }
      });
    });
  } catch (error) {
    console.error('Error calling Whisper:', error);
    // Fallback to even distribution - get duration first
    const duration = await getAudioDuration(audioPath);
    return createLyricTimingsFallback(lyrics, duration);
  }
}

/**
 * Create timing information for lyrics (fallback - even distribution)
 */
function createLyricTimingsFallback(lyrics: string, duration: number): LyricTiming[] {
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
 * Format time for ASS format (H:MM:SS.cc)
 */
function formatASSTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const centisecs = Math.floor((seconds % 1) * 100);
  
  return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${centisecs.toString().padStart(2, '0')}`;
}

/**
 * Get ASS animation tags based on animation style
 */
function getAnimationTags(animationStyle: string, videoDimensions: string): string {
  const [width, height] = videoDimensions.split('x').map(Number);
  const centerX = width / 2;
  const bottomY = height - 100; // Position near bottom
  
  switch (animationStyle) {
    case 'fade-in':
      // Fade in over 0.5 seconds
      return `{\\fad(500,0)\\pos(${centerX},${bottomY})\\an2}`;
    
    case 'slide-up':
      // Slide up from below
      return `{\\move(${centerX},${height + 50},${centerX},${bottomY})\\an2}`;
    
    case 'slide-down':
      // Slide down from above
      return `{\\move(${centerX},-50,${centerX},${bottomY})\\an2}`;
    
    case 'zoom-in':
      // Zoom in from small to normal size
      return `{\\t(0,500,\\fscx100\\fscy100)\\fscx50\\fscy50\\pos(${centerX},${bottomY})\\an2}`;
    
    default:
      // No animation - just position
      return `{\\pos(${centerX},${bottomY})\\an2}`;
  }
}

/**
 * Create ASS subtitle file with animations
 */
async function createASSSubtitleFile(
  timings: LyricTiming[], 
  outputPath: string, 
  fontName: string,
  fontSize: number,
  primaryColor: string,
  animationStyle: string,
  videoDimensions: string
): Promise<void> {
  // ASS header
  let assContent = `[Script Info]\nTitle: Karaoke\nScriptType: v4.00+\n\n`;
  assContent += `[V4+ Styles]\n`;
  assContent += `Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n`;
  assContent += `Style: Default,${fontName},${fontSize},&H${primaryColor},&H000000FF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,2,1,2,10,10,50,1\n\n`;
  assContent += `[Events]\n`;
  assContent += `Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
  
  // Add dialogue events with animation tags
  timings.forEach((timing) => {
    const startTime = formatASSTime(timing.startTime);
    const endTime = formatASSTime(timing.endTime);
    const animTags = getAnimationTags(animationStyle, videoDimensions);
    assContent += `Dialogue: 0,${startTime},${endTime},Default,,0,0,0,,${animTags}${timing.text}\n`;
  });
  
  await fs.writeFile(outputPath, assContent, 'utf-8');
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
 * Progress callback function type
 */
type ProgressCallback = (stage: string, progress: number) => void | Promise<void>;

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
    animationStyle?: string;
  },
  quality?: {
    resolution?: string;
    quality?: string;
  },
  backgroundMusicPath?: string,
  onProgress?: ProgressCallback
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
  const animationStyle = (style?.animationStyle && 
    ['none', 'fade-in', 'slide-up', 'slide-down', 'zoom-in'].includes(style.animationStyle))
    ? style.animationStyle 
    : 'none';
  
  // Default quality values with validation fallbacks
  const resolution = (quality?.resolution === '720p' || quality?.resolution === '1080p') 
    ? quality.resolution 
    : '720p';
  const qualityPreset = (quality?.quality === 'ultrafast' || quality?.quality === 'fast' || quality?.quality === 'medium' || quality?.quality === 'high') 
    ? quality.quality 
    : 'medium';
  
  // Map resolution to video dimensions
  const videoDimensions = resolution === '1080p' ? '1920x1080' : '1280x720';
  
  // Map quality preset to FFmpeg preset
  // ultrafast: fastest encoding, lower quality | fast: balanced | medium: good balance | high: best quality, slowest
  const ffmpegPreset = qualityPreset === 'high' ? 'slow' : 
                       qualityPreset === 'ultrafast' ? 'ultrafast' :
                       qualityPreset === 'fast' ? 'veryfast' : 
                       'fast';
  
  console.log(`Using style: bg=${backgroundColor}, text=${textColor}, size=${fontSize}, font=${fontFamily}, animation=${animationStyle}`);
  console.log(`Using quality: resolution=${resolution} (${videoDimensions}), preset=${qualityPreset} (${ffmpegPreset})`);
  
  try {
    // Stage 1: Analyzing audio
    if (onProgress) await onProgress('Analyzing audio file...', 10);
    const duration = await getAudioDuration(audioPath);
    console.log(`Audio duration: ${duration} seconds`);

    // Stage 2: Creating lyric timings with Whisper AI
    if (onProgress) await onProgress('Synchronizing lyrics with voice using AI...', 20);
    const lyricTimings = await createLyricTimingsWithWhisper(audioPath, lyrics);
    console.log(`Created ${lyricTimings.length} lyric segments`);

    // Stage 3: Creating subtitle file
    if (onProgress) await onProgress('Creating subtitle file with lyrics...', 30);
    
    // Convert colors to ASS format (ABGR with alpha channel)
    const bgColor = formatColor(backgroundColor);
    // ASS format: &HAABBGGRR where AA=alpha (00=opaque), BB=blue, GG=green, RR=red
    const primaryColor = '00' + (textColor.replace('#', '').match(/.{2}/g)?.reverse().join('') || 'FFFFFF');
    
    // Get font name for FFmpeg
    const ffmpegFontName = getFFmpegFontName(fontFamily);

    // Always use ASS format for better compatibility and styling control
    const subtitlePath = outputPath.replace('.mp4', '.ass');
    
    await createASSSubtitleFile(
      lyricTimings, 
      subtitlePath, 
      ffmpegFontName, 
      fontSize, 
      primaryColor, 
      animationStyle,
      videoDimensions
    );
    console.log(`Created ASS subtitle file: ${subtitlePath}`);

    // Stage 4: Generating video
    if (onProgress) await onProgress('Generating karaoke video with lyrics overlay...', 40);
    console.log('Generating video with ffmpeg...');

    // Generate the karaoke video first
    const tempVideoPath = backgroundMusicPath ? outputPath.replace('.mp4', '_temp.mp4') : outputPath;

    // Generate video with ffmpeg using subtitles
    await new Promise<void>((resolve, reject) => {
      console.log(`Using background color: ${backgroundColor}`);
      const command = ffmpeg()
        .input(`color=c=${backgroundColor}:s=${videoDimensions}:d=${duration}`)
        .inputOptions(['-f', 'lavfi'])
        .input(audioPath);
      
      // Escape subtitle path for FFmpeg by replacing backslashes with forward slashes and escaping special chars
      const escapedSubtitlePath = subtitlePath.replace(/\\/g, '/').replace(/:/g, '\\:');
      
      // Use ASS subtitle filter (styling is embedded in the ASS file)
      const videoFilter = `subtitles=${escapedSubtitlePath}`;
      
      console.log('Video filter:', videoFilter);
      
      command
        .outputOptions([
          '-vf', videoFilter,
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
        .output(tempVideoPath)
        .on('start', (cmd) => {
          console.log('FFmpeg command:', cmd);
        })
        .on('progress', async (progress) => {
          if (progress.percent) {
            const percent = Math.floor(progress.percent);
            console.log(`Processing: ${percent}%`);
            // Map FFmpeg progress (0-100) to our stage progress (40-85)
            const mappedProgress = 40 + Math.floor(percent * 0.45);
            if (onProgress) await onProgress(`Encoding video... ${percent}%`, mappedProgress);
          }
        })
        .on('end', () => {
          console.log('Karaoke video generation complete');
          resolve();
        })
        .on('error', (err, stdout, stderr) => {
          console.error('FFmpeg error:', err.message);
          console.error('FFmpeg stderr:', stderr);
          reject(err);
        })
        .run();
    });

    // If background music is provided, append it to the end of the video
    if (backgroundMusicPath) {
      if (onProgress) await onProgress('Appending background music to video...', 86);
      console.log(`Appending background music to end of video: ${backgroundMusicPath}`);
      
      // Get duration of background music
      const bgMusicDuration = await getAudioDuration(backgroundMusicPath);
      console.log(`Background music duration: ${bgMusicDuration} seconds`);
      
      // Create a video segment with just the background music (same background color, no text)
      const musicVideoPath = outputPath.replace('.mp4', '_music.mp4');
      
      await new Promise<void>((resolve, reject) => {
        ffmpeg()
          .input(`color=c=${backgroundColor}:s=${videoDimensions}:d=${bgMusicDuration}`)
          .inputOptions(['-f', 'lavfi'])
          .input(backgroundMusicPath)
          .outputOptions([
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
          .output(musicVideoPath)
          .on('end', () => {
            console.log('Background music video segment created');
            resolve();
          })
          .on('error', (err) => {
            console.error('Error creating music video segment:', err.message);
            reject(err);
          })
          .run();
      });
      
      // Concatenate the two videos
      const concatListPath = outputPath.replace('.mp4', '_concat.txt');
      const concatContent = `file '${path.basename(tempVideoPath)}'\nfile '${path.basename(musicVideoPath)}'`;
      await fs.writeFile(concatListPath, concatContent, 'utf-8');
      
      await new Promise<void>((resolve, reject) => {
        ffmpeg()
          .input(concatListPath)
          .inputOptions(['-f', 'concat', '-safe', '0'])
          .outputOptions([
            '-c', 'copy',
            '-movflags', '+faststart'
          ])
          .output(outputPath)
          .on('progress', async (progress) => {
            if (progress.percent) {
              const percent = Math.floor(progress.percent);
              // Map concat progress (0-100) to our stage progress (86-98)
              const mappedProgress = 86 + Math.floor(percent * 0.12);
              if (onProgress) await onProgress(`Finalizing video... ${percent}%`, mappedProgress);
            }
          })
          .on('end', async () => {
            console.log('Videos concatenated successfully');
            // Clean up temporary files
            try {
              await fs.unlink(tempVideoPath);
              await fs.unlink(musicVideoPath);
              await fs.unlink(concatListPath);
            } catch (err) {
              console.log('Error cleaning up temp files:', err);
            }
            resolve();
          })
          .on('error', (err) => {
            console.error('Error concatenating videos:', err.message);
            reject(err);
          })
          .run();
      });
    }

    // Clean up subtitle file
    if (onProgress) await onProgress('Cleaning up temporary files...', 99);
    try {
      await fs.unlink(subtitlePath);
    } catch (err) {
      console.log('Could not delete subtitle file:', err);
    }

    if (onProgress) await onProgress('Video created successfully!', 100);
    console.log('Video created successfully!');
    return true;

  } catch (error) {
    console.error('Error creating karaoke video:', error);
    return false;
  }
}
