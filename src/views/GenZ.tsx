import QRCode from 'qrcode';
import '@/styles/genz.css';
import { GenZPage } from '@/components/genz/GenZPage';
import { site } from '@/lib/site';
import type { Lang } from '@/i18n/ui';

/**
 * KILF × Gen Z (/genz). The design (KILF-GenZ-Page-v3.html) is rendered by
 * GenZPage; this server wrapper only prepares the Instagram QR code.
 */
interface Props {
  lang: Lang;
}

export async function GenZ(_props: Props) {
  const qrSvg = await QRCode.toString(site.genzUrl, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0a0a0b', light: '#ffffff' } });
  return <GenZPage qrSvg={qrSvg} instagramUrl={site.genzUrl} />;
}
