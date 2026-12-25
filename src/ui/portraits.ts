import type { Mood, Who } from '../game/conversations';

/** Drawn portraits with a clear background, named like `button-happy.webp`. A new file joins in by itself. */
const files = import.meta.glob<string>('../assets/portraits/*.webp', { eager: true, import: 'default' });
const pictures = new Map(
  Object.entries(files).map(([path, url]) => {
    const picture = new Image();
    picture.src = url;
    // Ready before anyone speaks, so a conversation opens without a stutter.
    void picture.decode().catch(() => {});
    return [path.slice(path.lastIndexOf('/') + 1, -5), picture];
  }),
);

/** Whoever has no picture for a mood shows their usual face. */
export const portrait = (who: Who, mood: Mood) => pictures.get(`${who}-${mood}`.toLowerCase()) ?? pictures.get(`${who}-neutral`.toLowerCase())!;
