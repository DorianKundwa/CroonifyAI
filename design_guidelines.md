# Croonify AI - Design Guidelines

## Design Approach

**Selected Approach**: Design System with Creative Music-Themed Elements  
**Justification**: As a utility-focused video generation tool, the app prioritizes workflow efficiency and clarity while incorporating music-themed visual identity to create an engaging, professional experience. Drawing inspiration from productivity tools like Linear and Notion for workflow clarity, combined with media platform aesthetics from Spotify for music context.

**Core Principles**:
- Clear step-by-step workflow guidance
- Instant feedback for user actions
- Professional tool aesthetics with creative flair
- Music/audio-themed visual language without distraction

---

## Typography

**Font Stack**:
- **Primary (UI)**: Inter (via Google Fonts CDN) - clean, modern, highly readable
- **Display/Headers**: Poppins (via Google Fonts CDN) - friendly, music-themed personality
- **Monospace**: JetBrains Mono - for file names, technical details

**Hierarchy**:
- **Hero Heading**: Poppins Bold, text-5xl md:text-6xl lg:text-7xl
- **Page Title**: Poppins Semibold, text-3xl md:text-4xl
- **Section Headers**: Poppins Semibold, text-2xl md:text-3xl
- **Card Titles**: Inter Semibold, text-xl
- **Body Text**: Inter Regular, text-base (16px)
- **Small Text/Labels**: Inter Medium, text-sm
- **Captions**: Inter Regular, text-xs

---

## Layout System

**Spacing Primitives**: Use Tailwind units of **2, 4, 8, 12, 16** for consistency
- Micro spacing: p-2, gap-2, m-2
- Standard spacing: p-4, gap-4, m-4  
- Section spacing: p-8, py-12, my-16
- Large gaps: gap-8, py-16, my-12

**Container Strategy**:
- Full-width sections: w-full with inner max-w-7xl mx-auto
- Main content area: max-w-6xl mx-auto px-4 md:px-8
- Upload/generation zone: max-w-4xl mx-auto
- Cards/components: Standard padding p-6 md:p-8

**Grid Structure**:
- Desktop workflow: Two-column split (lg:grid-cols-2) for upload/preview
- Feature showcasing: Three-column grid (md:grid-cols-3)
- Mobile: Always single column stacking

---

## Component Library

### Navigation
**Header**: Fixed top navigation with glass morphism effect (backdrop-blur)
- Logo + wordmark (left)
- Primary CTA button (right): "Get Started" / "Create Video"
- Minimal navigation links (How it Works, Pricing)
- Height: h-16 md:h-20

### Hero Section
**Layout**: Full-viewport hero (min-h-screen) with centered content
- Large heading with music-themed tagline
- Subtitle explaining core value proposition
- Two-button CTA group: Primary "Start Creating" + Secondary "Watch Demo"
- Hero image: Abstract waveform visualization, music notes pattern, or karaoke microphone imagery (full-bleed background with gradient overlay)

### File Upload Components

**Audio Upload Zone**:
- Large drag-and-drop area with dashed border (border-dashed border-2)
- Centered icon (microphone/music note) from Heroicons
- Clear labels: "Drop your audio file here" with supported formats below
- File size limit indicator
- Active state feedback with border highlight
- Dimensions: min-h-[300px] md:min-h-[400px]

**Lyrics Input**:
- Multi-line textarea with monospace font for lyrics
- Character/line counter in top-right
- Alternative: File upload button for .txt files
- Placeholder text with example lyrics format
- Height: min-h-[200px] flexible to content

### Progress Indicators

**Generation Progress**:
- Full-width progress bar with percentage display
- Multi-stage indicator showing: "Analyzing Audio" → "Syncing Lyrics" → "Generating Video" → "Complete"
- Each stage with icon + label
- Animated pulse effect on active stage
- Estimated time remaining counter

**Status Cards**:
- Compact status badges with icons
- Upload success: checkmark icon + filename
- Processing: spinner + current operation
- Error states: alert icon + clear error message

### Video Preview Player

**Player Container**:
- 16:9 aspect ratio container (aspect-video)
- Custom controls overlay:
  - Large play/pause button (center)
  - Progress scrubber (bottom)
  - Volume control (bottom-right)
  - Fullscreen toggle (bottom-right)
- Rounded corners: rounded-xl
- Dimensions: max-w-4xl mx-auto

**Control Bar**:
- Sticky bottom controls with backdrop-blur
- Icon buttons with tooltips
- Timestamp display (current/total)
- Download button prominently placed

### Action Buttons

**Primary Buttons**: 
- Large touch targets: px-8 py-4
- Rounded: rounded-lg
- Font: Inter Semibold, text-base
- Shadow: shadow-lg on hover

**Secondary Buttons**:
- Outline style with border-2
- Same dimensions as primary
- Hover state with subtle fill

**Icon Buttons**:
- Square: w-12 h-12
- Rounded: rounded-lg
- Centered icon from Heroicons

### Feature Cards

**Three-Column Grid** (Landing Page):
- Icon at top (w-12 h-12)
- Feature title: Inter Semibold, text-xl
- Description: Inter Regular, text-base
- Padding: p-6
- Rounded: rounded-xl
- Subtle border: border

### Footer

**Comprehensive Footer**:
- Three-column grid on desktop (md:grid-cols-3)
- Column 1: Logo + tagline
- Column 2: Quick links (Features, How It Works, Pricing, Support)
- Column 3: Social links + newsletter signup
- Bottom row: Copyright + legal links
- Padding: py-12 md:py-16

---

## Page-Specific Layouts

### Landing Page Structure
1. **Hero**: Full-viewport with background image, centered content, dual CTAs
2. **How It Works**: Three-step process cards with icons and connecting lines
3. **Features**: Three-column grid showcasing AI sync, video customization, easy export
4. **Example Output**: Video preview embedded with sample karaoke video
5. **Pricing/Plans**: Simple pricing card(s) if applicable
6. **CTA Section**: Final conversion prompt with primary action
7. **Footer**: Comprehensive with newsletter signup

### App Interface (Authenticated)
**Three-Stage Workflow**:

**Stage 1 - Upload** (Initial view):
- Two-column layout: Audio upload (left) + Lyrics input (right)
- Clear "Next" button at bottom-right

**Stage 2 - Processing**:
- Centered progress indicator
- Stage visualization
- Cancel option
- Estimated time display

**Stage 3 - Preview & Download**:
- Video player (center, dominant)
- Download section below with file format options
- "Create Another" secondary action
- Social sharing buttons

---

## Animations (Minimal Use)

**Allowed Animations**:
- Progress bar fill animations (smooth transitions)
- File upload success checkmark (scale + fade in)
- Button hover lift (subtle translate-y)
- Stage transitions (fade between workflow steps)

**Forbidden**:
- Auto-playing background animations
- Decorative scroll effects
- Excessive page transitions
- Floating elements

---

## Images

**Hero Image**: Abstract music visualization - waveform patterns, musical notes constellation, or stylized microphone/headphones. Full-bleed background with gradient overlay for text legibility.

**Example Video Thumbnail**: Screenshot of sample karaoke video output showing synchronized lyrics over background.

**Feature Icons**: Use Heroicons for all feature/UI icons - specifically: musical-note, microphone, video-camera, cloud-arrow-up, play-circle.

---

## Accessibility

- All form inputs with visible labels and ARIA attributes
- Sufficient touch targets (minimum 44x44px)
- Keyboard navigation support throughout workflow
- Focus visible states on all interactive elements
- Progress announcements for screen readers
- Contrast ratios meeting WCAG AA standards