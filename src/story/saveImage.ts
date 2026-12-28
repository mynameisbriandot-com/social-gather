// Saves one story card as a PNG, made on the device. Nothing is uploaded.
// On phones that support it, opens the share sheet (so it can go straight to an Instagram story);
// otherwise downloads the file.
import { toBlob } from 'html-to-image';
import { track } from '../analytics/ga';

const SAFARI = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent) || /iphone|ipad/i.test(navigator.userAgent);

export async function saveCard(node: HTMLElement, name: string, caption = 'A whole year on Instagram and all I got was this slide. Make yours on Social Gather.') {
  node.classList.add('is-shot');
  try {
    const options = {
      pixelRatio: Math.max(2, Math.min(3, 1080 / node.offsetWidth)),
      // leave out the progress bars, buttons and the "you guessed" note
      filter: (el: HTMLElement) => el.dataset?.noshot === undefined,
    };
    // Safari draws a slide before its pictures are decoded: the first tries come out without them
    if (SAFARI) for (let k = 0; k < 2; k++) await toBlob(node, options);
    const blob = await toBlob(node, options);
    if (!blob) throw new Error('no image');
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'My Social Gather', text: caption });
        track('card_shared', {});
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    track('card_saved', {});
  } finally {
    node.classList.remove('is-shot');
  }
}
