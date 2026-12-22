'use client';

/** The phone's own share menu, or the clipboard. Returns what happened, for the button to say. */
export async function shareLink(url: string, text: string): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (navigator.share && matchMedia('(pointer: coarse)').matches)
    try {
      await navigator.share({ url, text });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
    }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}

/** Shares a picture as a file, or saves it where files cannot be shared. */
export async function sharePicture(svg: string, title: string, line: string): Promise<'shared' | 'saved' | 'cancelled'> {
  const size = 1080;
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const g = canvas.getContext('2d')!;
  const paper = g.createLinearGradient(0, 0, 0, size);
  paper.addColorStop(0, '#fbfbfd');
  paper.addColorStop(1, '#e9ebf2');
  g.fillStyle = paper;
  g.fillRect(0, 0, size, size);

  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  g.drawImage(img, 210, 80, 660, 660);

  const css = getComputedStyle(document.documentElement);
  const display = css.getPropertyValue('--f-display') || 'sans-serif';
  const text = css.getPropertyValue('--f-text') || 'sans-serif';
  g.textAlign = 'center';
  g.fillStyle = '#17131c';
  g.font = `800 92px ${display}`;
  g.fillText(title, size / 2, 860);
  g.fillStyle = '#676471';
  g.font = `400 36px ${text}`;
  const lines: string[] = [''];
  for (const w of line.split(' ')) {
    const longer = `${lines[lines.length - 1]} ${w}`.trim();
    if (g.measureText(longer).width > 820) lines.push(w);
    else lines[lines.length - 1] = longer;
  }
  lines.forEach((l, i) => g.fillText(l, size / 2, 922 + i * 46));
  g.fillStyle = '#17131c';
  g.font = `800 34px ${display}`;
  g.fillText('QuizMaster', size / 2, 1040);

  const blob = await new Promise<Blob>((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error('sem imagem'))), 'image/png'));
  const file = new File([blob], `quizmaster-${title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches)
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
    }
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'saved';
}
