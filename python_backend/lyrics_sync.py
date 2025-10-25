"""
Lyrics synchronization module using Whisper AI
Provides word-level timestamps for precise karaoke synchronization
"""
import re
import sys
from typing import List, Dict, Tuple
from faster_whisper import WhisperModel
from difflib import SequenceMatcher


class LyricTiming:
    """Represents a lyric line with precise timing"""
    def __init__(self, text: str, start_time: float, end_time: float):
        self.text = text
        self.start_time = start_time
        self.end_time = end_time
    
    def to_dict(self):
        return {
            'text': self.text,
            'startTime': self.start_time,
            'endTime': self.end_time
        }


class LyricsSynchronizer:
    """Synchronizes lyrics with audio using Whisper AI transcription"""
    
    def __init__(self, model_size: str = "base"):
        """
        Initialize Whisper model
        
        Args:
            model_size: Model size - tiny, base, small, medium, large
                       base is good balance of speed and accuracy
        """
        print(f"Loading Whisper model: {model_size}", file=sys.stderr)
        self.model = WhisperModel(model_size, device="cpu", compute_type="int8")
        print("Whisper model loaded successfully", file=sys.stderr)
    
    def transcribe_with_timestamps(self, audio_path: str) -> List[Dict]:
        """
        Transcribe audio and get word-level timestamps
        
        Args:
            audio_path: Path to audio file
            
        Returns:
            List of word dictionaries with text, start, and end times
        """
        print(f"Transcribing audio: {audio_path}", file=sys.stderr)
        
        segments, info = self.model.transcribe(
            audio_path,
            word_timestamps=True,
            language="en"  # Can be auto-detected or specified
        )
        
        print(f"Detected language: {info.language} with probability {info.language_probability}", file=sys.stderr)
        
        words = []
        for segment in segments:
            if hasattr(segment, 'words') and segment.words:
                for word in segment.words:
                    words.append({
                        'text': word.word.strip(),
                        'start': word.start,
                        'end': word.end
                    })
        
        print(f"Transcribed {len(words)} words", file=sys.stderr)
        return words
    
    def normalize_text(self, text: str) -> str:
        """Normalize text for comparison (lowercase, remove punctuation)"""
        # Convert to lowercase
        text = text.lower()
        # Remove punctuation but keep spaces
        text = re.sub(r'[^\w\s]', '', text)
        # Remove extra whitespace
        text = ' '.join(text.split())
        return text
    
    def align_lyrics_with_transcription(
        self, 
        provided_lyrics: str, 
        transcribed_words: List[Dict]
    ) -> List[LyricTiming]:
        """
        Align user-provided lyrics with transcribed words to get precise timing
        
        Args:
            provided_lyrics: User's lyrics text (line by line)
            transcribed_words: Word-level transcription with timestamps
            
        Returns:
            List of LyricTiming objects with precise start/end times
        """
        # Split lyrics into lines
        lyric_lines = [line.strip() for line in provided_lyrics.split('\n') if line.strip()]
        
        if not lyric_lines:
            return []
        
        if not transcribed_words:
            # Fallback: return lyrics with no timing
            print("Warning: No transcribed words, using fallback timing", file=sys.stderr)
            return self._fallback_timing(lyric_lines, transcribed_words)
        
        # Normalize lyrics for matching
        normalized_lyrics = [self.normalize_text(line) for line in lyric_lines]
        
        # Create normalized transcription text
        transcribed_text = ' '.join([word['text'] for word in transcribed_words])
        normalized_transcription = self.normalize_text(transcribed_text)
        
        print(f"Aligning {len(lyric_lines)} lyric lines with transcription", file=sys.stderr)
        
        # Align each lyric line
        timings = []
        for i, (original_line, normalized_line) in enumerate(zip(lyric_lines, normalized_lyrics)):
            # Find the best match in the transcription
            timing = self._find_line_timing(
                normalized_line,
                transcribed_words,
                normalized_transcription,
                i,
                len(lyric_lines)
            )
            
            if timing:
                timings.append(LyricTiming(original_line, timing[0], timing[1]))
            else:
                # Fallback for this line
                print(f"Warning: Could not align line {i+1}: '{original_line}'", file=sys.stderr)
                # Use proportional timing as fallback
                if transcribed_words:
                    total_duration = transcribed_words[-1]['end']
                    start = (i / len(lyric_lines)) * total_duration
                    end = ((i + 1) / len(lyric_lines)) * total_duration
                    timings.append(LyricTiming(original_line, start, end))
        
        return timings
    
    def _find_line_timing(
        self,
        normalized_line: str,
        transcribed_words: List[Dict],
        normalized_transcription: str,
        line_index: int,
        total_lines: int
    ) -> Tuple[float, float] | None:
        """
        Find the start and end time for a specific lyric line
        
        Returns:
            Tuple of (start_time, end_time) or None if not found
        """
        # Split line into words
        line_words = normalized_line.split()
        if not line_words:
            return None
        
        # Find the position of this line in the transcription
        # Use fuzzy matching to handle small differences
        matcher = SequenceMatcher(None, normalized_transcription, normalized_line)
        match = matcher.find_longest_match(0, len(normalized_transcription), 0, len(normalized_line))
        
        if match.size < len(normalized_line) * 0.5:  # Less than 50% match
            # Try a different approach: find the first word of the line
            first_word = line_words[0]
            
            # Look for the first word in the transcribed words
            # Start searching from expected position based on line index
            expected_start_index = int((line_index / total_lines) * len(transcribed_words))
            search_range = range(
                max(0, expected_start_index - 20),
                min(len(transcribed_words), expected_start_index + 40)
            )
            
            for idx in search_range:
                if self.normalize_text(transcribed_words[idx]['text']) == first_word:
                    # Found the first word, now find the end
                    start_time = transcribed_words[idx]['start']
                    
                    # Look for the last word
                    last_word = line_words[-1]
                    end_time = transcribed_words[idx]['end']  # Default to first word end
                    
                    for j in range(idx, min(idx + len(line_words) * 2, len(transcribed_words))):
                        if self.normalize_text(transcribed_words[j]['text']) == last_word:
                            end_time = transcribed_words[j]['end']
                            break
                    
                    return (start_time, end_time)
            
            return None
        
        # Found a good match in the transcription
        # Map transcription position to word indices
        transcribed_text_words = normalized_transcription.split()
        
        # Find which word indices correspond to the match
        words_before_match = ' '.join(transcribed_text_words[:]).split()[:match.a]
        start_word_idx = len(' '.join(words_before_match).split()) if words_before_match else 0
        
        # Map to transcribed_words array
        if start_word_idx < len(transcribed_words):
            start_time = transcribed_words[start_word_idx]['start']
            
            # Find end time
            end_word_idx = min(
                start_word_idx + len(line_words),
                len(transcribed_words) - 1
            )
            end_time = transcribed_words[end_word_idx]['end']
            
            return (start_time, end_time)
        
        return None
    
    def _fallback_timing(
        self,
        lyric_lines: List[str],
        transcribed_words: List[Dict]
    ) -> List[LyricTiming]:
        """
        Fallback timing when alignment fails
        Uses even distribution as a last resort
        """
        if not transcribed_words:
            # No audio info, use default duration
            duration = 60.0
        else:
            duration = transcribed_words[-1]['end']
        
        time_per_line = duration / len(lyric_lines)
        
        timings = []
        for i, line in enumerate(lyric_lines):
            start = i * time_per_line
            end = (i + 1) * time_per_line
            timings.append(LyricTiming(line, start, end))
        
        return timings
    
    def synchronize_lyrics(self, audio_path: str, lyrics_text: str) -> List[LyricTiming]:
        """
        Main method: Synchronize lyrics with audio
        
        Args:
            audio_path: Path to audio file
            lyrics_text: User-provided lyrics
            
        Returns:
            List of LyricTiming objects with precise synchronization
        """
        print("=== Starting lyrics synchronization ===", file=sys.stderr)
        
        # Step 1: Transcribe audio with word timestamps
        transcribed_words = self.transcribe_with_timestamps(audio_path)
        
        # Step 2: Align provided lyrics with transcription
        timings = self.align_lyrics_with_transcription(lyrics_text, transcribed_words)
        
        print(f"=== Synchronized {len(timings)} lyric lines ===", file=sys.stderr)
        
        # Debug output
        for i, timing in enumerate(timings[:3]):  # Show first 3
            print(f"  Line {i+1}: '{timing.text}' [{timing.start_time:.2f}s - {timing.end_time:.2f}s]", file=sys.stderr)
        
        return timings


def synchronize_lyrics(audio_path: str, lyrics_text: str, model_size: str = "base") -> List[Dict]:
    """
    Convenience function to synchronize lyrics with audio
    
    Args:
        audio_path: Path to audio file
        lyrics_text: User-provided lyrics
        model_size: Whisper model size (tiny, base, small, medium, large)
        
    Returns:
        List of dictionaries with text, startTime, endTime
    """
    synchronizer = LyricsSynchronizer(model_size=model_size)
    timings = synchronizer.synchronize_lyrics(audio_path, lyrics_text)
    return [timing.to_dict() for timing in timings]
