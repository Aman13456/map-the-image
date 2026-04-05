# Map the Image

A React-based question creator for "Name the Parts" style diagram labeling questions. Admins create questions by uploading an image and clicking to label parts. Students attempt them by dragging answers to the correct positions.

## Features

### Admin — Question Creator
- Upload any image (PNG, JPG, SVG, WEBP)
- Click anywhere on the image to place a marker
- Type or **speak** the part name (Web Speech API)
- Zoom in/out with buttons or Ctrl+scroll
- Delete or reorder marked parts
- Preview the question before exporting

### Student — Question Renderer
- Image drawn on a canvas whiteboard
- Curved SVG arrows connect input boxes to labeled points
- Parts auto-distributed to left/right sides to avoid overlap
- Shuffled answer chips below the image
- **Drag & drop** or **click-to-assign** answers to inputs
- "Check Answers" button with color-coded feedback (green/red)
- Zoom in/out — arrows and inputs scale dynamically

### Data & Export
- All question data stored as a single JSON object
- Export JSON with one click
- Optional **ImgBB image hosting** — configure an API key in settings and exported JSON will contain a hosted URL instead of base64
- `QuestionRenderer` is a **reusable component** — import it directly in a student-facing app with just the JSON data

## Tech Stack

- **React 18** + **TypeScript**
- **Vite** for dev/build
- **Tailwind CSS 3** for styling
- Zero runtime dependencies beyond React

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

## Image Hosting Setup (Optional)

1. Go to [api.imgbb.com](https://api.imgbb.com/) and sign up for a free account
2. Copy your API key
3. Click the gear icon in the app header and paste it
4. The key is saved in localStorage — you only need to do this once

When you click **Export JSON**, the image will be uploaded to ImgBB and the JSON will contain a lightweight URL instead of an inline base64 string.

## JSON Schema

```jsonc
{
  "id": "string",
  "image": "string",             // hosted URL or base64 data URL
  "imageNaturalWidth": 800,
  "imageNaturalHeight": 600,
  "parts": [
    {
      "id": "string",
      "name": "Nucleus",
      "relativeX": 0.45,         // 0–1, relative to image width
      "relativeY": 0.32,         // 0–1, relative to image height
      "side": "left",            // input box placement side
      "orderIndex": 0            // vertical order on that side
    }
  ]
}
```

## Using QuestionRenderer Standalone

```tsx
import QuestionRenderer from './components/QuestionRenderer';

// Student attempt mode
<QuestionRenderer questionData={json} mode="attempt" />

// Answer key preview
<QuestionRenderer questionData={json} mode="preview" />
```

## Project Structure

```
src/
├── types/question.ts          # TypeScript interfaces
├── utils/
│   ├── layout.ts              # Layout computation, arrow placement, shuffle
│   └── imageUpload.ts         # ImgBB upload utility
├── components/
│   ├── QuestionCreator.tsx    # Admin side
│   └── QuestionRenderer.tsx   # Student side (reusable)
├── App.tsx                    # Main app shell
├── main.tsx                   # Entry point
└── index.css                  # Tailwind + global styles
```
