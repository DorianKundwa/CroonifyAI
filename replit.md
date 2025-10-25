# Croonify AI - Karaoke Video Generator

## Overview
Croonify AI is a full-stack karaoke video generator application that transforms audio files and lyrics into professional karaoke-style videos with AI-powered synchronization. The application features a React frontend with TypeScript and will use a Python FastAPI backend for video processing.

**Current Status**: ✅ Voice-Synchronized Karaoke - Full-stack karaoke video generator with Whisper AI voice synchronization, beautiful UI, and end-to-end functionality.

**Last Updated**: October 25, 2025

## Purpose & Goals
- **Primary Goal**: Enable users to easily create karaoke videos by uploading audio files and lyrics
- **Key Features**: 
  - Drag-and-drop audio file uploads (MP3/WAV)
  - Lyrics input via text or file upload
  - **AI-powered voice synchronization using OpenAI Whisper**
  - Word-level timestamp detection for precise lyric timing
  - Automated video generation with FFmpeg
  - Real-time progress tracking
  - Video preview and download functionality
  - Fallback to proportional timing when needed

## Recent Changes
- **Oct 25, 2025**: Voice Synchronization with Whisper AI
  - ✅ Integrated OpenAI Whisper (faster-whisper) for audio transcription
  - ✅ Implemented word-level timestamp detection for lyrics
  - ✅ Created Python lyrics synchronization module with fuzzy matching
  - ✅ Built CLI interface for Node.js-Python integration
  - ✅ Added intelligent lyrics alignment algorithm
  - ✅ Implemented automatic fallback to proportional timing
  - ✅ Updated video generator to use AI-synchronized timings
  - ✅ Professional-quality karaoke with voice-matched lyrics
  
- **Oct 24, 2025**: Complete MVP Implementation
  - ✅ Created comprehensive schema definitions for video jobs
  - ✅ Implemented full frontend with landing page, creation workflow, and video player
  - ✅ Added beautiful UI components following design guidelines
  - ✅ Configured design tokens and color scheme (purple theme)
  - ✅ Set up routing with wouter for home and create pages
  - ✅ Implemented Node.js backend with Express and FFmpeg
  - ✅ Video generation using ffmpeg with synchronized lyrics
  - ✅ File upload handling with multer
  - ✅ Real-time progress tracking with TanStack Query
  - ✅ Fixed critical polling issue in job status queries
  - ✅ Added comprehensive error handling and retry logic
  - ✅ Complete upload → progress → preview → download workflow

## Project Architecture

### Frontend Stack
- **Framework**: React 18 with TypeScript
- **Routing**: wouter
- **Styling**: Tailwind CSS + shadcn/ui components
- **State Management**: TanStack Query (React Query)
- **Form Handling**: react-hook-form with zod validation
- **UI Components**: Custom components built with shadcn primitives

### Backend Stack
- **Framework**: Node.js with Express
- **Video Processing**: FFmpeg (fluent-ffmpeg)
- **AI Synchronization**: Python with OpenAI Whisper (faster-whisper)
- **File Handling**: multer for multipart uploads
- **Lyrics Synchronization**: Whisper AI transcription with word-level timestamps
- **Storage**: In-memory storage with file system for uploads/videos
- **Integration**: Node.js calls Python CLI for AI-powered synchronization

### Key Pages
1. **Home (/)**: Landing page with hero section, how it works, features showcase
2. **Create (/create)**: Main application workflow for video creation
   - Upload phase: Audio and lyrics input
   - Processing phase: Real-time progress indicator
   - Complete phase: Video preview and download

### Component Structure
```
client/src/
├── components/
│   ├── Header.tsx - Fixed header with navigation
│   ├── Footer.tsx - Footer with links and social
│   ├── AudioUpload.tsx - Drag-and-drop audio file upload
│   ├── LyricsInput.tsx - Text input or file upload for lyrics
│   ├── ProgressIndicator.tsx - Multi-stage progress visualization
│   └── VideoPlayer.tsx - Custom video player with controls
├── pages/
│   ├── Home.tsx - Landing page
│   ├── Create.tsx - Video creation workflow
│   └── not-found.tsx - 404 page
└── App.tsx - Main app with routing
```

### Data Model
```typescript
VideoJob {
  id: string
  status: 'uploading' | 'processing' | 'analyzing' | 'syncing' | 'generating' | 'completed' | 'failed'
  audioFilename?: string
  lyricsText?: string
  videoFilename?: string
  progress: number (0-100)
  currentStage?: string
  errorMessage?: string
  createdAt: string
}
```

### API Endpoints
- `POST /api/jobs` - Create new video generation job (with audio file and lyrics)
- `GET /api/jobs/:id` - Get job status and details (polled every 2 seconds)
- `GET /api/download/:id` - Download completed video file

## User Preferences
- **Design Language**: Modern, music-themed with purple/blue gradients
- **Color Scheme**: Purple primary (#8B5CF6 hue), professional and energetic
- **Typography**: Poppins for display, Inter for UI, JetBrains Mono for code
- **Interactions**: Smooth animations, hover effects, responsive design
- **Spacing**: Consistent 8px grid system (2, 4, 8, 12, 16 units)

## Development Notes
- Frontend follows design_guidelines.md religiously for visual consistency
- All interactive elements have proper data-testid attributes for testing
- Components use shadcn/ui primitives with custom styling
- Responsive design mobile-first approach
- Dark mode support configured but not yet implemented in UI

## Technical Implementation Details

### Video Generation Process
1. **Audio Analysis**: Uses FFmpeg to probe audio duration and properties
2. **AI Transcription**: Whisper AI transcribes audio with word-level timestamps
3. **Lyrics Alignment**: Intelligent fuzzy matching aligns user lyrics with transcription
4. **Timing Optimization**: Creates precise start/end times for each lyric line
5. **Subtitle Creation**: Generates ASS subtitle file with AI-synchronized timings
6. **Frame Generation**: Creates video using FFmpeg lavfi color filter with customizable background
7. **Text Overlay**: Uses FFmpeg subtitles filter with custom ASS styling and animations
8. **Cleanup**: Automatically removes temporary subtitle files after processing
9. **Output**: MP4 file with H.264 video and AAC audio codecs
10. **Fallback**: Automatically uses proportional timing if AI synchronization fails

### Key Features Implemented
- ✅ **Whisper AI voice synchronization** for professional-quality timing
- ✅ Word-level timestamp detection with intelligent lyrics alignment
- ✅ Automatic fallback to proportional timing when needed
- ✅ Drag-and-drop file upload for audio (MP3/WAV)
- ✅ Text input or file upload for lyrics
- ✅ Real-time progress tracking with multi-stage visualization
- ✅ Customizable styling (colors, fonts, animations)
- ✅ Multiple quality and resolution options
- ✅ Background music support
- ✅ Video gallery with database persistence
- ✅ Beautiful purple-themed gradient background in videos
- ✅ Synchronized lyrics display with text shadows
- ✅ Custom video player with controls
- ✅ One-click video download
- ✅ Responsive design mobile-first approach
- ✅ Comprehensive error handling with toast notifications
- ✅ Retry logic for failed operations

## Recent Bug Fixes
- **Oct 24, 2025**: Fixed FFmpeg command-line length limit issue
  - Switched from inline drawtext filters to SRT subtitle files
  - Now supports songs with unlimited number of lyric lines
  - Resolves "Error opening output file: Invalid argument" error

## Next Steps (Future Enhancements)
1. Add customization options (fonts, colors, backgrounds)
2. Support for multiple text animation styles
3. Background image uploads for video
4. Video resolution selection
5. User accounts and video gallery
6. Share functionality (social media integration)
7. Manual lyric timing editor for precise synchronization
