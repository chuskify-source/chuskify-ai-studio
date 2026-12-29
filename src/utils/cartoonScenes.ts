import type { InfographicWidget } from '../types/studio';

const WIDGET_CYCLE: InfographicWidget[] = [
  'chai-prep',
  'security',
  'auth',
  'backend',
  'orders',
  'website',
  'uiux',
  'voting',
  'reveal',
];

export function resolveSceneWidget(
  explicitWidget: InfographicWidget | undefined,
  sceneTitle: string,
  sceneOrder: number
): InfographicWidget {
  if (explicitWidget) return explicitWidget;
  const t = (sceneTitle || '').toLowerCase();
  if (t.includes('waf') || t.includes('ddos') || t.includes('security') || t.includes('firewall')) return 'security';
  if (t.includes('auth') || t.includes('login') || t.includes('mtls') || t.includes('access')) return 'auth';
  if (t.includes('backend') || t.includes('server') || t.includes('cache') || t.includes('queue')) return 'backend';
  if (t.includes('ui') || t.includes('ux') || t.includes('command') || t.includes('palette')) return 'uiux';
  if (t.includes('chai') || t.includes('tea') || t.includes('masala') || t.includes('brew')) return 'chai-prep';
  if (t.includes('order') || t.includes('dispatch') || t.includes('database') || t.includes('ticket')) return 'orders';
  if (t.includes('website') || t.includes('app') || t.includes('menu') || t.includes('browser')) return 'website';
  if (t.includes('vote') || t.includes('poll') || t.includes('audience')) return 'voting';
  if (t.includes('ready') || t.includes('reveal') || t.includes('soon') || t.includes('final')) return 'reveal';
  return WIDGET_CYCLE[(Math.max(1, sceneOrder) - 1) % WIDGET_CYCLE.length];
}

function drawMascot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number,
  pose: 'wave' | 'shield' | 'point' | 'cheer' | 'serve',
  bodyColor: string
) {
  ctx.save();
  const bounce = Math.sin(t * Math.PI * 6) * 4;
  ctx.translate(x, y + bounce * 0.5);
  ctx.scale(scale, scale);

  // Floor shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 74, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  const swing = Math.sin(t * Math.PI * 8) * (pose === 'cheer' ? 9 : 5);
  ctx.strokeStyle = '#9A3412';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, 34);
  ctx.lineTo(-14 - swing, 68);
  ctx.moveTo(12, 34);
  ctx.lineTo(14 + swing, 68);
  ctx.stroke();

  // Arms by pose
  const wave = Math.sin(t * Math.PI * 6) * 14;
  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = 8;
  ctx.beginPath();
  if (pose === 'cheer') {
    ctx.moveTo(-22, 6);
    ctx.lineTo(-46, -28 - wave * 0.35);
    ctx.moveTo(22, 6);
    ctx.lineTo(46, -28 + wave * 0.35);
  } else if (pose === 'shield') {
    ctx.moveTo(-22, 8);
    ctx.lineTo(-40, 22);
    ctx.moveTo(22, 8);
    ctx.lineTo(44, -2);
  } else if (pose === 'serve') {
    ctx.moveTo(-22, 8);
    ctx.lineTo(-42, 20);
    ctx.moveTo(22, 8);
    ctx.lineTo(50, 2 + wave * 0.15);
  } else {
    ctx.moveTo(-22, 8);
    ctx.lineTo(-42, 24 + wave * 0.25);
    ctx.moveTo(22, 8);
    ctx.lineTo(48, -16 - wave * 0.45);
  }
  ctx.stroke();

  // Body
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-24, -4, 48, 44, 16);
  ctx.fill();
  ctx.stroke();

  // Chest badge
  ctx.fillStyle = '#F2D98A';
  ctx.beginPath();
  ctx.arc(0, 16, 6, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#FB923C';
  ctx.beginPath();
  ctx.arc(0, -28, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes (with occasional blink)
  const blink = Math.sin(t * Math.PI * 5) > 0.94;
  if (blink) {
    ctx.fillStyle = '#111111';
    ctx.fillRect(-13, -32, 8, 2.5);
    ctx.fillRect(5, -32, 8, 2.5);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-9, -32, 6, 0, Math.PI * 2);
    ctx.arc(9, -32, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.arc(-7, -32, 3, 0, Math.PI * 2);
    ctx.arc(11, -32, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Smile
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -20, 9, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Prop for shield or chai serve
  if (pose === 'shield') {
    ctx.fillStyle = '#10B981';
    ctx.strokeStyle = '#ECFDF5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(46, -24);
    ctx.lineTo(66, -16);
    ctx.lineTo(62, 12);
    ctx.lineTo(46, 22);
    ctx.lineTo(30, 12);
    ctx.lineTo(26, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (pose === 'serve') {
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(42, -12, 22, 20, 5);
    ctx.fill();
    ctx.stroke();
    // Tiny steam curl
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(50, -16);
    ctx.quadraticCurveTo(46 - wave * 0.2, -26, 52, -32);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawAnimatedCartoonStage(params: {
  ctx: CanvasRenderingContext2D;
  pad: number;
  artTop: number;
  artWidth: number;
  artHeight: number;
  width: number;
  accent: string;
  widget: InfographicWidget;
  items: string[];
  clamped: number;
  sceneOrder: number;
  mascotEnabled: boolean;
}) {
  const { ctx, pad, artTop, artWidth, artHeight, width, accent, widget, items, clamped, sceneOrder, mascotEnabled } =
    params;

  ctx.fillStyle = 'rgba(5, 8, 12, 0.44)';
  ctx.fillRect(pad, artTop, artWidth, artHeight);

  const isWide = artWidth > artHeight;
  const mascotOnRight = sceneOrder % 2 === 0;
  const mascotX = isWide
    ? mascotOnRight
      ? pad + artWidth * 0.82
      : pad + artWidth * 0.17
    : mascotOnRight
    ? pad + artWidth * 0.78
    : pad + artWidth * 0.22;
  const mascotY = artTop + artHeight * (isWide ? 0.56 : 0.76);
  const scale = Math.min(artWidth, artHeight) * 0.0046;

  const zoneX = isWide ? (mascotOnRight ? pad + 18 : pad + artWidth * 0.31) : pad + 16;
  const zoneW = isWide ? artWidth * 0.65 : artWidth - 32;
  const zoneY = artTop + 16;
  const zoneH = isWide ? artHeight - 32 : artHeight * 0.64;

  // Draw distinct animated 2D scene illustration based on widget!
  if (widget === 'security') {
    const cx = zoneX + zoneW * 0.34;
    const cy = zoneY + zoneH * 0.48;
    const r = Math.min(zoneW, zoneH) * 0.34;

    // Pulsing WAF shield dome
    ctx.strokeStyle = `rgba(52, 211, 153, ${0.4 + 0.45 * Math.sin(clamped * Math.PI * 6)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r + Math.sin(clamped * Math.PI * 4) * 5, 0, Math.PI * 2);
    ctx.stroke();

    // Shield polygon
    ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.75);
    ctx.lineTo(cx + r * 0.65, cy - r * 0.4);
    ctx.lineTo(cx + r * 0.5, cy + r * 0.42);
    ctx.lineTo(cx, cy + r * 0.78);
    ctx.lineTo(cx - r * 0.5, cy + r * 0.42);
    ctx.lineTo(cx - r * 0.65, cy - r * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Incoming blocked attack packets bouncing off
    for (let i = 0; i < 3; i++) {
      const p = (clamped * 2.5 + i * 0.33) % 1;
      const ax = zoneX + p * (cx - r - zoneX);
      const ay = cy - r * 0.5 + i * r * 0.5;
      ctx.fillStyle = '#F87171';
      ctx.beginPath();
      ctx.arc(ax, ay, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Padlock icon inside shield
    ctx.fillStyle = '#F2D98A';
    ctx.beginPath();
    ctx.roundRect(cx - 12, cy - 4, 24, 20, 4);
    ctx.fill();
    ctx.strokeStyle = '#F2D98A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 8, Math.PI, 0);
    ctx.stroke();
  } else if (widget === 'auth') {
    // Login & Access control terminal with animated scan beam
    const cardX = zoneX;
    const cardY = zoneY + 8;
    const cardW = zoneW * 0.62;
    const cardH = zoneH * 0.78;
    ctx.fillStyle = 'rgba(18, 12, 34, 0.92)';
    ctx.strokeStyle = '#A78BFA';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#A78BFA';
    ctx.font = `700 ${Math.max(10, Math.round(width * 0.022))}px "JetBrains Mono", monospace`;
    ctx.fillText('AUTH GATEWAY', cardX + 14, cardY + 24);

    // Input bars
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(cardX + 14, cardY + 38, cardW - 28, 18, 5);
    ctx.roundRect(cardX + 14, cardY + 64, cardW - 28, 18, 5);
    ctx.fill();

    // Scanning beam sweeping vertically
    const beamY = cardY + 34 + ((clamped * 2) % 1) * (cardH - 52);
    ctx.fillStyle = 'rgba(167, 139, 250, 0.35)';
    ctx.fillRect(cardX + 10, beamY, cardW - 20, 4);

    // Verified button
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.roundRect(cardX + 14, cardY + cardH - 36, cardW - 28, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#052E16';
    ctx.font = `700 ${Math.max(9, Math.round(width * 0.02))}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('mTLS VERIFIED ✓', cardX + 24, cardY + cardH - 21);
  } else if (widget === 'backend') {
    // 3 Server towers + moving data packets
    const towerCount = 3;
    const gap = 14;
    const tw = Math.min(54, (zoneW * 0.58 - gap * 2) / towerCount);
    const th = zoneH * 0.7;
    const startY = zoneY + (zoneH - th) / 2;
    for (let i = 0; i < towerCount; i++) {
      const tx = zoneX + i * (tw + gap);
      ctx.fillStyle = '#0F252A';
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(tx, startY, tw, th, 8);
      ctx.fill();
      ctx.stroke();

      // Blinking server LEDs
      for (let r = 0; r < 5; r++) {
        const lit = Math.sin(clamped * Math.PI * 10 + i * 2 + r) > 0;
        ctx.fillStyle = lit ? '#F2D98A' : 'rgba(255,255,255,0.18)';
        ctx.fillRect(tx + 8, startY + 12 + r * (th / 6), tw - 16, 6);
      }
      // Animated packet jumping to next rack
      if (i < towerCount - 1) {
        const px = tx + tw + ((clamped * 3 + i * 0.4) % 1) * gap;
        ctx.fillStyle = '#F2D98A';
        ctx.beginPath();
        ctx.arc(px, startY + th * 0.5, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (widget === 'chai-prep') {
    // Steaming illustrated Masala Chai cup + floating spice bubbles
    const cx = zoneX + zoneW * 0.34;
    const cy = zoneY + zoneH * 0.58;
    const cupW = Math.min(84, zoneW * 0.36);
    const cupH = cupW * 0.78;

    // Animated steam waves
    for (let i = 0; i < 3; i++) {
      const sx = cx - cupW * 0.28 + i * (cupW * 0.28);
      const lift = ((clamped * 2 + i * 0.3) % 1) * 34;
      ctx.strokeStyle = `rgba(254, 243, 199, ${1 - lift / 38})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, cy - cupH * 0.5 - lift * 0.3);
      ctx.quadraticCurveTo(sx + Math.sin(clamped * 12 + i) * 8, cy - cupH * 0.85 - lift, sx, cy - cupH * 1.15 - lift);
      ctx.stroke();
    }

    // Kulhad / Cup body
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - cupW / 2, cy - cupH / 2);
    ctx.lineTo(cx + cupW / 2, cy - cupH / 2);
    ctx.lineTo(cx + cupW * 0.36, cy + cupH / 2);
    ctx.lineTo(cx - cupW * 0.36, cy + cupH / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hot chai liquid ellipse
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.ellipse(cx, cy - cupH / 2, cupW / 2, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Handle
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx + cupW * 0.45, cy - 4, 14, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Label
    ctx.fillStyle = '#FEF3C7';
    ctx.font = `700 ${Math.max(10, Math.round(width * 0.022))}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('FRESH BREW', cx - 32, cy + 6);
  } else if (widget === 'orders') {
    // Conveyor belt with sliding order tickets
    const beltY = zoneY + zoneH * 0.56;
    const beltW = zoneW * 0.62;
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#F2D98A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(zoneX, beltY, beltW, 24, 12);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const p = (clamped * 0.9 + i * 0.33) % 1;
      const ox = zoneX + p * (beltW - 44);
      const oy = beltY - 46;
      ctx.fillStyle = p > 0.62 ? '#065F46' : '#1E1B4B';
      ctx.strokeStyle = p > 0.62 ? '#34D399' : '#F2D98A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(ox, oy, 44, 42, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 10px "JetBrains Mono", monospace`;
      ctx.fillText(`#${101 + i}`, ox + 10, oy + 18);
      ctx.fillStyle = p > 0.62 ? '#6EE7B7' : '#F2D98A';
      ctx.fillText(p > 0.62 ? 'DONE' : 'LIVE', ox + 9, oy + 33);
    }
  } else if (widget === 'website') {
    // Mini browser UI with moving pointer clicking ORDER NOW
    const bx = zoneX;
    const by = zoneY + 8;
    const bw = zoneW * 0.64;
    const bh = zoneH * 0.78;
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#A78BFA';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 12);
    ctx.fill();
    ctx.stroke();
    // Address bar
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(bx + 12, by + 10, bw - 24, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#F2D98A';
    ctx.font = `600 9px "JetBrains Mono", monospace`;
    ctx.fillText('chuskify.app', bx + 20, by + 21);
    // CTA button pulse
    const btnX = bx + bw * 0.22;
    const btnY = by + bh * 0.6;
    const btnW = bw * 0.56;
    ctx.fillStyle = '#D4AF37';
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#050505';
    ctx.font = `700 10px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('ORDER NOW', btnX + btnW * 0.2, btnY + 15);
    // Animated cursor moving to button
    const curX = bx + bw * (0.15 + 0.45 * Math.sin(clamped * Math.PI));
    const curY = by + bh * (0.35 + 0.3 * Math.sin(clamped * Math.PI));
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(curX, curY);
    ctx.lineTo(curX + 10, curY + 12);
    ctx.lineTo(curX + 3, curY + 13);
    ctx.closePath();
    ctx.fill();
  } else if (widget === 'voting') {
    // Rising poll bars with percentages
    const bars = items.slice(0, 3);
    const vals = [0.78, 0.54, 0.66];
    const barAreaW = zoneW * 0.6;
    bars.forEach((label, i) => {
      const y = zoneY + 18 + i * Math.min(48, zoneH * 0.28);
      const fillW = Math.max(12, barAreaW * vals[i % 3] * Math.min(1, clamped * 2.2));
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath();
      ctx.roundRect(zoneX, y + 14, barAreaW, 18, 6);
      ctx.fill();
      ctx.fillStyle = i === 0 ? '#D4AF37' : i === 1 ? '#34D399' : '#A78BFA';
      ctx.beginPath();
      ctx.roundRect(zoneX, y + 14, fillW, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 11px "DM Sans", sans-serif`;
      ctx.fillText(label.slice(0, 18), zoneX, y + 9);
    });
  } else if (widget === 'reveal') {
    // Starburst gold rays + slamming angled stamp
    const cx = zoneX + zoneW * 0.4;
    const cy = zoneY + zoneH * 0.46;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);
    const slam = Math.min(1, clamped * 3.5);
    const sc = 1.45 - 0.45 * slam;
    ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(212, 175, 55, 0.22)';
    ctx.strokeStyle = '#F2D98A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-110, -34, 220, 68, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F2D98A';
    ctx.font = `800 ${Math.max(14, Math.round(width * 0.036))}px "Plus Jakarta Sans", sans-serif`;
    const txt = (items[0] || 'PRODUCTION READY').toUpperCase().slice(0, 18);
    const tw = ctx.measureText(txt).width;
    ctx.fillText(txt, -tw / 2, 7);
    ctx.restore();
    // Sparkle dots
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + clamped * 2;
      const dist = 62 + Math.sin(clamped * 8 + i) * 14;
      ctx.fillStyle = i % 2 === 0 ? '#F2D98A' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist * 0.65, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // UI/UX Command Palette window with typing cursor
    const cx = zoneX;
    const cy = zoneY + 12;
    const cw = zoneW * 0.64;
    const ch = zoneH * 0.72;
    ctx.fillStyle = '#111115';
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(cx + 12, cy + 12, cw - 24, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#F2D98A';
    ctx.font = `600 11px "JetBrains Mono", monospace`;
    const typing = '⌘K Search & Run...'.slice(0, Math.max(4, Math.floor(clamped * 24)));
    ctx.fillText(typing, cx + 22, cy + 29);
    items.slice(0, 3).forEach((lbl, idx) => {
      const ry = cy + 48 + idx * 24;
      if (ry + 18 > cy + ch) return;
      ctx.fillStyle = idx === Math.floor(clamped * 3) % 3 ? 'rgba(212,175,55,0.22)' : 'transparent';
      ctx.beginPath();
      ctx.roundRect(cx + 12, ry, cw - 24, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#E5E5E5';
      ctx.font = `500 10px "DM Sans", sans-serif`;
      ctx.fillText(lbl.slice(0, 22), cx + 20, ry + 13);
    });
  }

  // Right-side or bottom floating topic badges (distinct per scene)
  const chipList = items.slice(0, 4);
  const chipX = isWide ? zoneX + zoneW * 0.65 : zoneX;
  const chipW = isWide ? zoneW * 0.34 : (zoneW - 8) / 2;
  const chipStartY = isWide ? zoneY + 10 : zoneY + zoneH * 0.72;
  chipList.forEach((lbl, idx) => {
    const col = isWide ? 0 : idx % 2;
    const row = isWide ? idx : Math.floor(idx / 2);
    const x = chipX + col * (chipW + 8);
    const y = chipStartY + row * 30;
    if (y + 24 > artTop + artHeight - 8) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0.25, Math.min(1, (clamped - idx * 0.1) * 5));
    ctx.fillStyle = 'rgba(10,12,16,0.9)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, chipW, 24, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 10px "DM Sans", sans-serif`;
    ctx.fillText(lbl.length > 16 ? `${lbl.slice(0, 15)}…` : lbl, x + 9, y + 15);
    ctx.restore();
  });

  // Animated mascot with pose matching scene widget
  if (mascotEnabled) {
    const poseMap: Record<InfographicWidget, 'wave' | 'shield' | 'point' | 'cheer' | 'serve'> = {
      security: 'shield',
      auth: 'point',
      backend: 'point',
      uiux: 'wave',
      'chai-prep': 'serve',
      orders: 'serve',
      website: 'point',
      voting: 'wave',
      reveal: 'cheer',
    };
    const colorMap: Record<InfographicWidget, string> = {
      security: '#F97316',
      auth: '#FB923C',
      backend: '#F59E0B',
      uiux: '#F97316',
      'chai-prep': '#EA580C',
      orders: '#F59E0B',
      website: '#FB923C',
      voting: '#F97316',
      reveal: '#D4AF37',
    };
    drawMascot(ctx, mascotX, mascotY, scale, clamped, poseMap[widget], colorMap[widget]);
  }
}
