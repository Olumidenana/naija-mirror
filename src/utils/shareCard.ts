import { MirrorReport } from '../types/game';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[n] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

export function downloadMirrorCard(
  playerName: string,
  zoneLabel: string,
  report: MirrorReport
): void {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, '#090D0B');
  bg.addColorStop(0.55, '#0B130F');
  bg.addColorStop(1, '#12100A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // Danfo yellow + Naija emerald accent bars at top
  ctx.fillStyle = '#10B981';
  ctx.fillRect(0, 0, 720, 14);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(720, 0, 360, 14);

  // Border frame
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 54, 984, 1244);

  // Header
  ctx.fillStyle = '#FACC15';
  ctx.font = '700 24px monospace';
  ctx.fillText('NAIJA MIRROR // OFFICIAL DECODE', 96, 122);

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 24px sans-serif';
  ctx.fillText(`PLAYER: ${playerName.toUpperCase()}  •  ${zoneLabel.toUpperCase()}`, 96, 166);

  // Archetype Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 62px sans-serif';
  const afterTitleY = wrapText(ctx, report.archetype.title, 96, 260, 888, 72);

  // Tagline
  ctx.fillStyle = '#A7F3D0';
  ctx.font = '500 27px sans-serif';
  const afterTagY = wrapText(ctx, `"${report.archetype.tagline}"`, 96, afterTitleY + 14, 888, 38);

  // 3 Metric Boxes
  const boxY = afterTagY + 30;
  const boxes = [
    { label: 'MENTAL CAPACITY', value: `${report.mentalCapacityIndex}/100`, color: '#10B981' },
    { label: 'NOISE SHIELD', value: `${report.noiseImmunityScore}/100`, color: '#FACC15' },
    { label: 'WILL VOTE?', value: `${report.voterAlignment.voteLikelihood}%`, color: '#38BDF8' },
  ];

  boxes.forEach((b, i) => {
    const bx = 96 + i * 304;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(bx, boxY, 280, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.strokeRect(bx, boxY, 280, 128);

    ctx.fillStyle = '#9CA3AF';
    ctx.font = '700 18px monospace';
    ctx.fillText(b.label, bx + 22, boxY + 42);

    ctx.fillStyle = b.color;
    ctx.font = '800 44px sans-serif';
    ctx.fillText(b.value, bx + 22, boxY + 100);
  });

  // Ballot Profile Section
  const voteY = boxY + 178;
  ctx.fillStyle = '#FACC15';
  ctx.font = '700 22px monospace';
  ctx.fillText(`REAL BALLOT TRUTH • ${report.voterAlignment.voterStatus.toUpperCase()}`, 96, voteY);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 38px sans-serif';
  const afterVoteTitle = wrapText(
    ctx,
    report.voterAlignment.candidateProfileTitle,
    96,
    voteY + 52,
    888,
    46
  );

  // Top Receipt Callout
  const receiptY = afterVoteTitle + 36;
  const topReceipt = report.receipts[0];
  if (topReceipt) {
    ctx.fillStyle = '#FB7185';
    ctx.font = '700 22px monospace';
    ctx.fillText(`DESPITE WHAT YOU SAY • ${topReceipt.kicker}`, 96, receiptY);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 32px sans-serif';
    const afterReceiptTitle = wrapText(ctx, topReceipt.headline, 96, receiptY + 46, 888, 40);

    ctx.fillStyle = '#D1D5DB';
    ctx.font = '400 24px sans-serif';
    wrapText(ctx, topReceipt.detail, 96, afterReceiptTitle + 12, 888, 34);
  }

  // Footer
  ctx.fillStyle = '#6B7280';
  ctx.font = '600 22px monospace';
  ctx.fillText('NAIJA MIRROR • SURVIVE 7 DAYS, MEET WHO YOU REALLY ARE 🇳🇬', 96, 1255);

  const link = document.createElement('a');
  link.download = `naija-mirror-${playerName.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'report'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
