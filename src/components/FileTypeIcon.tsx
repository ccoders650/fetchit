import { Container, FileArchive, FileText, Music2, PenLine, Play, SquareCode } from 'lucide-react';

type Tone = 'file' | 'code' | 'archive' | 'video' | 'audio' | 'design' | 'docker' | 'app';

function fileTone(name: string): Tone {
  if (/docker/i.test(name)) return 'docker';
  if (/vs_?code|visual studio code/i.test(name)) return 'code';
  if (/design|figma|sketch|photoshop/i.test(name)) return 'design';
  if (/music|podcast|audio/i.test(name)) return 'audio';
  if (/movie|footage|video/i.test(name)) return 'video';
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'archive';
  if (['mp4', 'mkv', 'mov', 'avi', 'webm'].includes(ext)) return 'video';
  if (['mp3', 'flac', 'wav', 'aac', 'm4a'].includes(ext)) return 'audio';
  if (['fig', 'psd', 'ai', 'sketch'].includes(ext)) return 'design';
  if (['exe', 'msi', 'dmg', 'apk'].includes(ext)) return 'app';
  return 'file';
}

export function FileTypeIcon({ name, size = 36 }: { name: string; size?: number }) {
  const tone = fileTone(name);
  const iconSize = Math.round(size * 0.46);
  return (
    <span className={`file-icon tone-${tone}`} style={{ width: size, height: size }}>
      {tone === 'archive' && <FileArchive size={iconSize} />}
      {tone === 'video' && <Play size={iconSize} fill="currentColor" />}
      {tone === 'audio' && <Music2 size={iconSize} />}
      {tone === 'design' && <PenLine size={iconSize} />}
      {tone === 'docker' && <Container size={iconSize} />}
      {tone === 'code' && <SquareCode size={iconSize} strokeWidth={2.4} />}
      {tone === 'app' && <SquareCode size={iconSize} />}
      {tone === 'file' && <FileText size={iconSize} />}
    </span>
  );
}
