"""
Video generation module for creating karaoke videos
Uses Whisper AI for voice-synchronized lyrics timing
"""
import asyncio
from pathlib import Path
from typing import List, Dict
import subprocess
import json
import os
import aiofiles


async def get_audio_duration(audio_path: str) -> float:
    """Get audio duration in seconds using ffprobe"""
    try:
        result = subprocess.run(
            [
                'ffprobe',
                '-v', 'quiet',
                '-print_format', 'json',
                '-show_format',
                audio_path
            ],
            capture_output=True,
            text=True,
            check=True
        )
        
        data = json.loads(result.stdout)
        duration = float(data['format']['duration'])
        return duration
    except Exception as e:
        print(f"Error getting audio duration: {e}")
        return 60.0  # Default fallback


def format_ass_time(seconds: float) -> str:
    """Format time for ASS subtitle format (H:MM:SS.cc)"""
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    centisecs = int((seconds % 1) * 100)
    
    return f"{hours}:{minutes:02d}:{secs:02d}.{centisecs:02d}"


async def create_ass_subtitle_file(
    timings: List[Dict],
    output_path: str,
    font_name: str = "DejaVu Sans",
    font_size: int = 48,
    primary_color: str = "00FFFFFF",  # AABBGGRR format (white)
    video_dimensions: str = "1280x720"
) -> str:
    """
    Create ASS subtitle file with synchronized lyrics
    
    Args:
        timings: List of dicts with 'text', 'startTime', 'endTime'
        output_path: Path for the ASS file
        font_name: Font name for subtitles
        font_size: Font size
        primary_color: Color in ASS format (AABBGGRR)
        video_dimensions: Video dimensions (WIDTHxHEIGHT)
    
    Returns:
        Path to created ASS file
    """
    width, height = map(int, video_dimensions.split('x'))
    center_x = width // 2
    bottom_y = height - 100
    
    # ASS file header
    ass_content = "[Script Info]\n"
    ass_content += "Title: Karaoke - Voice Synchronized\n"
    ass_content += "ScriptType: v4.00+\n\n"
    
    # Styles
    ass_content += "[V4+ Styles]\n"
    ass_content += "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
    ass_content += f"Style: Default,{font_name},{font_size},&H{primary_color},&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,2,2,10,10,50,1\n\n"
    
    # Events
    ass_content += "[Events]\n"
    ass_content += "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    
    for timing in timings:
        start_time = format_ass_time(timing['startTime'])
        end_time = format_ass_time(timing['endTime'])
        text = timing['text']
        
        # Position text at bottom center with fade-in animation
        animation_tags = f"{{\\fad(200,200)\\pos({center_x},{bottom_y})\\an2}}"
        ass_content += f"Dialogue: 0,{start_time},{end_time},Default,,0,0,0,,{animation_tags}{text}\n"
    
    # Write to file
    async with aiofiles.open(output_path, 'w', encoding='utf-8') as f:
        await f.write(ass_content)
    
    return output_path


async def create_karaoke_video(
    audio_path: str,
    lyrics: str,
    output_path: str,
    background_color: str = "#6B21A8",
    use_whisper: bool = True
) -> bool:
    """
    Create karaoke video with voice-synchronized lyrics
    
    Args:
        audio_path: Path to audio file
        lyrics: User-provided lyrics text
        output_path: Path for output video
        background_color: Background color for video (hex format)
        use_whisper: Whether to use Whisper for synchronization
    
    Returns:
        True if successful, False otherwise
    """
    try:
        print("=== Creating karaoke video ===")
        print(f"Audio: {audio_path}")
        print(f"Output: {output_path}")
        
        # Get audio duration
        duration = await get_audio_duration(audio_path)
        print(f"Duration: {duration:.2f} seconds")
        
        # Synchronize lyrics
        if use_whisper:
            print("Using Whisper AI for voice synchronization...")
            from .lyrics_sync import synchronize_lyrics
            
            # Use base model for balance of speed and accuracy
            timings = synchronize_lyrics(audio_path, lyrics, model_size="base")
            print(f"Whisper synchronized {len(timings)} lyric lines")
        else:
            # Fallback: even distribution
            print("Using fallback timing (even distribution)...")
            lines = [line.strip() for line in lyrics.split('\n') if line.strip()]
            time_per_line = duration / len(lines) if lines else duration
            
            timings = []
            for i, line in enumerate(lines):
                timings.append({
                    'text': line,
                    'startTime': i * time_per_line,
                    'endTime': (i + 1) * time_per_line
                })
        
        if not timings:
            print("Error: No lyric timings generated")
            return False
        
        # Create ASS subtitle file
        subtitle_path = str(Path(output_path).with_suffix('.ass'))
        print(f"Creating subtitle file: {subtitle_path}")
        
        # Use aiofiles for async file writing
        import aiofiles
        async with aiofiles.open(subtitle_path, 'w', encoding='utf-8') as f:
            # ASS file header
            await f.write("[Script Info]\n")
            await f.write("Title: Karaoke - Voice Synchronized\n")
            await f.write("ScriptType: v4.00+\n\n")
            
            # Styles
            await f.write("[V4+ Styles]\n")
            await f.write("Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n")
            await f.write("Style: Default,DejaVu Sans,48,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,2,2,10,10,50,1\n\n")
            
            # Events
            await f.write("[Events]\n")
            await f.write("Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n")
            
            for timing in timings:
                start_time = format_ass_time(timing['startTime'])
                end_time = format_ass_time(timing['endTime'])
                text = timing['text']
                
                # Position text at bottom center
                animation_tags = "{\\fad(200,200)\\pos(640,620)\\an2}"
                await f.write(f"Dialogue: 0,{start_time},{end_time},Default,,0,0,0,,{animation_tags}{text}\n")
        
        print("Subtitle file created")
        
        # Generate video using FFmpeg
        print("Generating video with FFmpeg...")
        
        # Escape subtitle path for FFmpeg
        escaped_subtitle_path = subtitle_path.replace('\\', '/').replace(':', '\\:')
        
        # FFmpeg command
        ffmpeg_cmd = [
            'ffmpeg',
            '-y',  # Overwrite output
            '-f', 'lavfi',
            '-i', f'color=c={background_color}:s=1280x720:d={duration}',
            '-i', audio_path,
            '-vf', f'subtitles={escaped_subtitle_path}',
            '-map', '0:v',
            '-map', '1:a',
            '-c:v', 'libx264',
            '-preset', 'fast',
            '-pix_fmt', 'yuv420p',
            '-c:a', 'aac',
            '-b:a', '192k',
            '-shortest',
            '-movflags', '+faststart',
            output_path
        ]
        
        print(f"Running FFmpeg command...")
        
        # Run FFmpeg
        process = await asyncio.create_subprocess_exec(
            *ffmpeg_cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        
        stdout, stderr = await process.communicate()
        
        if process.returncode != 0:
            print(f"FFmpeg error: {stderr.decode()}")
            return False
        
        print("Video generation complete!")
        
        # Clean up subtitle file
        try:
            os.remove(subtitle_path)
            print("Cleaned up subtitle file")
        except:
            pass
        
        # Verify output exists
        if not Path(output_path).exists():
            print("Error: Output video file not created")
            return False
        
        file_size = Path(output_path).stat().st_size
        print(f"Video created successfully: {file_size} bytes")
        
        return True
        
    except Exception as e:
        print(f"Error creating karaoke video: {e}")
        import traceback
        traceback.print_exc()
        return False
