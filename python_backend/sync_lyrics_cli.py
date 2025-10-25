#!/usr/bin/env python3
"""
CLI script to synchronize lyrics with audio using Whisper AI
Called by Node.js backend to get precise lyrics timing
"""
import sys
import json
from pathlib import Path


def main():
    """Main CLI function"""
    if len(sys.argv) < 3:
        print(json.dumps({
            "error": "Usage: sync_lyrics_cli.py <audio_path> <lyrics_text> [model_size]"
        }))
        sys.exit(1)
    
    audio_path = sys.argv[1]
    lyrics_text = sys.argv[2]
    model_size = sys.argv[3] if len(sys.argv) > 3 else "base"
    
    # Validate inputs
    if not Path(audio_path).exists():
        print(json.dumps({
            "error": f"Audio file not found: {audio_path}"
        }))
        sys.exit(1)
    
    if not lyrics_text or lyrics_text.strip() == "":
        print(json.dumps({
            "error": "Lyrics text cannot be empty"
        }))
        sys.exit(1)
    
    try:
        # Import the synchronization module
        from lyrics_sync import synchronize_lyrics
        
        # Synchronize lyrics
        timings = synchronize_lyrics(audio_path, lyrics_text, model_size)
        
        # Output as JSON
        result = {
            "success": True,
            "timings": timings
        }
        print(json.dumps(result))
        sys.exit(0)
        
    except Exception as e:
        print(json.dumps({
            "error": str(e),
            "success": False
        }), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
