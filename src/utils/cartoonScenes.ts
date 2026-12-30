import { WIDGET_CYCLE } from '../data/editorPresets';
import type { InfographicWidget, VoiceEmotion } from '../types/studio';

export function resolveSceneWidget(
  explicitWidget: InfographicWidget | undefined,
  sceneTitle: string,
  sceneOrder: number
): InfographicWidget {
  if (explicitWidget) return explicitWidget;
  const t = (sceneTitle || '').toLowerCase();
  if (t.includes('indore') || t.includes('evening') || t.includes('intro')) return 'indore-intro';
  if (t.includes('brand reveal') || t.includes('chuskify') || t.includes('delivery')) return 'brand-reveal';
  if (t.includes('confused') || t.includes('problem') || t.includes('interaction')) return 'confusion-problem';
  if (t.includes('calendar') || t.includes('date') || t.includes('voting') || t.includes('dec')) return 'calendar-voting';
  if (t.includes('kitchen') || t.includes('emotional') || t.includes('support') || t.includes('pour')) return 'emotional-kitchen';
  if (t.includes('final') || t.includes('ending') || t.includes('coming soon') || t.includes('tagline')) return 'final-ending';
  if (t.includes('waf') || t.includes('ddos') || t.includes('security') || t.includes('firewall')) return 'security';
  if (t.includes('auth') || t.includes('login') || t.includes('mtls') || t.includes('access')) return 'auth';
  if (t.includes('backend') || t.includes('server') || t.includes('cache') || t.includes('queue')) return 'backend';
  if (t.includes('ui') || t.includes('ux') || t.includes('command') || t.includes('palette')) return 'uiux';
  if (t.includes('chai') || t.includes('tea') || t.includes('masala') || t.includes('brew')) return 'chai-prep';
  if (t.includes('order') || t.includes('dispatch') || t.includes('database') || t.includes('ticket')) return 'orders';
  if (t.includes('website') || t.includes('app') || t.includes('menu') || t.includes('browser')) return 'website';
  if (t.includes('vote') || t.includes('poll') || t.includes('audience')) return 'voting';
  if (t.includes('ready') || t.includes('reveal') || t.includes('soon')) return 'reveal';
  return WIDGET_CYCLE[(Math.max(1, sceneOrder) - 1) % WIDGET_CYCLE.length];
}

type MascotPoseLocal = 'wave' | 'shield' | 'point' | 'cheer' | 'serve' | 'confused';

function drawMascot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number,
  pose: MascotPoseLocal,
  bodyColor: string,
  emotion: VoiceEmotion = 'happy',
  isSpeaking = false
) {
  ctx.save();
  const bounce = Math.sin(t * Math.PI * 6) * (pose === 'cheer' ? 5.2 : 3);
  const breath = 1 + Math.sin(t * Math.PI * 4) * 0.018;
  ctx.translate(x, y + bounce * 0.45);
  ctx.scale(scale, scale);

  // Ground shadow anchored softly on floor
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.ellipse(0, 74, 38, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const swing = Math.sin(t * Math.PI * 6) * (pose === 'cheer' ? 6.5 : 3);
  const wave = Math.sin(t * Math.PI * 6) * 12;

  // Joggers / Legs with layered thickness & dark cartoon outlines
  const drawLeg = (hipX: number, footX: number) => {
    ctx.strokeStyle = '#0F0B08';
    ctx.lineWidth = 14.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, 34);
    ctx.quadraticCurveTo(hipX + (footX - hipX) * 0.5, 52, footX, 66);
    ctx.stroke();
    ctx.strokeStyle = '#1E222B';
    ctx.lineWidth = 10.5;
    ctx.stroke();
    // Jogger cuff
    ctx.fillStyle = '#E0B44B';
    ctx.beginPath();
    ctx.roundRect(footX - 6.5, 62, 13, 4.5, 2);
    ctx.fill();
    // Cream sneaker with golden accent stripe
    ctx.fillStyle = '#F6EFE2';
    ctx.strokeStyle = '#0F0B08';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(footX - 10, 65.5, 22, 9.5, [5, 8, 3, 3]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E0B44B';
    ctx.fillRect(footX - 8, 72, 18, 2.5);
  };
  drawLeg(-11, -13 - swing * 0.5);
  drawLeg(11, 13 + swing * 0.5);

  // Helper for expressive two-segment sleeve arms with cuff + rounded hand
  const drawArm = (
    sx: number,
    sy: number,
    ex: number,
    ey: number,
    hx: number,
    hy: number,
    openPalm = false
  ) => {
    // Outer cartoon ink outline
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0F0B08';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    // Sleeve fill
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = 10.5;
    ctx.stroke();
    // Subtle gold sleeve highlight stripe
    ctx.strokeStyle = 'rgba(247, 227, 168, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 2);
    ctx.lineTo(ex, ey - 2);
    ctx.stroke();
    // Ribbed cuff
    ctx.fillStyle = '#E0B44B';
    ctx.beginPath();
    ctx.arc(hx, hy, 5.2, 0, Math.PI * 2);
    ctx.fill();
    // Rounded cartoon hand
    ctx.fillStyle = '#F2C094';
    ctx.strokeStyle = '#2B1B12';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(hx, hy, openPalm ? 6.8 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (openPalm) {
      ctx.beginPath();
      ctx.arc(hx + 5, hy - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };

  // Back arm drawn before torso for natural 2D depth
  if (pose === 'cheer') {
    drawArm(-22, 6, -38, -14, -44, -30 - wave * 0.25, true);
  } else if (pose === 'confused') {
    drawArm(-22, 7, -36, 12, -46, 2 + wave * 0.08, true);
  } else {
    drawArm(-22, 7, -34, 18, -32, 30 + wave * 0.14);
  }

  // Torso (scaled gently with breath)
  ctx.save();
  ctx.scale(breath, breath);
  // Hoodie hood collar behind neck
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#0F0B08';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -4, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Main hoodie torso with rounded shoulders
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#E0B44B';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-25, -4, 50, 44, [18, 18, 13, 13]);
  ctx.fill();
  ctx.stroke();

  // Kangaroo front pocket
  ctx.strokeStyle = 'rgba(247, 227, 168, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-14, 22, 28, 13, 6);
  ctx.stroke();

  // Hoodie drawstrings with golden tips
  ctx.strokeStyle = '#F7E3A8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-7, -1);
  ctx.lineTo(-7, 13);
  ctx.moveTo(7, -1);
  ctx.lineTo(7, 13);
  ctx.stroke();
  ctx.fillStyle = '#E0B44B';
  ctx.beginPath();
  ctx.arc(-7, 14, 2, 0, Math.PI * 2);
  ctx.arc(7, 14, 2, 0, Math.PI * 2);
  ctx.fill();

  // Chest cup emblem
  ctx.fillStyle = '#E0B44B';
  ctx.beginPath();
  ctx.roundRect(-5, 11, 10, 7, [1, 1, 4, 4]);
  ctx.fill();
  ctx.restore();

  // Front arm pose
  if (pose === 'cheer') {
    drawArm(22, 6, 38, -14, 44, -30 + wave * 0.25, true);
  } else if (pose === 'shield') {
    drawArm(22, 7, 36, 10, 44, -2);
  } else if (pose === 'serve') {
    drawArm(22, 7, 36, 12, 48, 2 + wave * 0.12);
  } else if (pose === 'confused') {
    drawArm(22, 6, 38, -12, 31, -34 - wave * 0.16, true);
  } else if (pose === 'point') {
    drawArm(22, 7, 38, 2, 54, -10 - wave * 0.12, true);
  } else {
    drawArm(22, 7, 38, 0, 48, -20 - wave * 0.35, true);
  }

  // Neck
  ctx.fillStyle = '#E0AA7C';
  ctx.strokeStyle = '#2B1B12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-7, -11, 14, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Head subtle talking nod
  const headTilt = isSpeaking ? Math.sin(t * Math.PI * 10) * 0.045 : Math.sin(t * Math.PI * 3) * 0.02;
  ctx.save();
  ctx.translate(0, -14);
  ctx.rotate(headTilt);
  ctx.translate(0, 14);

  // Ears with inner shadow
  [-27, 27].forEach((ex) => {
    ctx.fillStyle = '#F2C094';
    ctx.strokeStyle = '#2B1B12';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(ex, -27, 6.2, 8.2, ex < 0 ? -0.15 : 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D99B6B';
    ctx.beginPath();
    ctx.ellipse(ex + (ex < 0 ? 1 : -1), -27, 2.8, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Head (warm rounded cartoon silhouette)
  const skinGrad = ctx.createRadialGradient(-8, -36, 4, 0, -28, 32);
  skinGrad.addColorStop(0, '#FAD0AA');
  skinGrad.addColorStop(1, '#E8AD7C');
  ctx.fillStyle = skinGrad;
  ctx.strokeStyle = '#1E140E';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -29, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Stylized layered wavy 2D hair with warm highlight swoosh
  ctx.fillStyle = '#18120F';
  ctx.strokeStyle = '#0F0B08';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -35, 29, Math.PI * 0.94, Math.PI * 2.06);
  ctx.quadraticCurveTo(22, -57, 8, -51);
  ctx.quadraticCurveTo(-2, -64, -15, -52);
  ctx.quadraticCurveTo(-28, -54, -27, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Front hair bangs + soft golden rim-light highlight
  ctx.fillStyle = '#18120F';
  ctx.beginPath();
  ctx.moveTo(-22, -41);
  ctx.quadraticCurveTo(-8, -50, 2, -39);
  ctx.quadraticCurveTo(14, -49, 24, -39);
  ctx.lineTo(18, -50);
  ctx.lineTo(-16, -50);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 227, 168, 0.38)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -36, 22, Math.PI * 1.2, Math.PI * 1.68);
  ctx.stroke();

  // Soft cheek blush
  ctx.fillStyle = emotion === 'love' || emotion === 'happy' ? 'rgba(225, 95, 78, 0.35)' : 'rgba(205, 118, 90, 0.18)';
  ctx.beginPath();
  ctx.ellipse(-15, -22, 5.5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(15, -22, 5.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny stylized cartoon nose
  ctx.strokeStyle = '#C98A5D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -25, 2.2, Math.PI * 0.1, Math.PI * 0.9);
  ctx.stroke();

  // Expressive eyebrows
  ctx.strokeStyle = '#18120F';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (emotion === 'surprise' || pose === 'confused') {
    ctx.moveTo(-16, -42);
    ctx.quadraticCurveTo(-9, -49, -3, -41);
    ctx.moveTo(3, -40);
    ctx.quadraticCurveTo(10, -48, 17, -43);
  } else if (emotion === 'confidence' || emotion === 'motivation') {
    ctx.moveTo(-15, -42);
    ctx.lineTo(-4, -39);
    ctx.moveTo(4, -39);
    ctx.lineTo(15, -42);
  } else if (emotion === 'love') {
    ctx.moveTo(-15, -41);
    ctx.quadraticCurveTo(-9, -45, -4, -41);
    ctx.moveTo(4, -41);
    ctx.quadraticCurveTo(9, -45, 15, -41);
  } else {
    ctx.moveTo(-15, -41);
    ctx.quadraticCurveTo(-9, -44, -4, -41);
    ctx.moveTo(4, -41);
    ctx.quadraticCurveTo(9, -44, 15, -41);
  }
  ctx.stroke();

  // Eyes (natural blink + emotion expression)
  const blink = Math.sin(t * Math.PI * 5) > 0.94;
  if (blink) {
    ctx.strokeStyle = '#18120F';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-14, -32);
    ctx.lineTo(-4, -32);
    ctx.moveTo(4, -32);
    ctx.lineTo(14, -32);
    ctx.stroke();
  } else if (emotion === 'love') {
    ctx.strokeStyle = '#18120F';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(-9, -30, 5.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(9, -30, 5.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    const eyeR = emotion === 'surprise' || pose === 'confused' ? 6.8 : 5.8;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#18120F';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-9, -32, eyeR, 0, Math.PI * 2);
    ctx.arc(9, -32, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1B1411';
    ctx.beginPath();
    ctx.arc(-8.2, -32, 3.1, 0, Math.PI * 2);
    ctx.arc(9.8, -32, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-9.4, -33.4, 1.25, 0, Math.PI * 2);
    ctx.arc(8.6, -33.4, 1.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Talking Lip-Sync Mouth with teeth & tongue hint
  if (isSpeaking) {
    const open = 2.8 + Math.abs(Math.sin(t * Math.PI * 20)) * 5.8;
    ctx.fillStyle = '#5C1C1C';
    ctx.strokeStyle = '#18120F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -17, 7.2, open, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F6EFE2';
    ctx.fillRect(-4.5, -17 - open + 1.2, 9, Math.min(2.8, open * 0.55));
    if (open > 4.2) {
      ctx.fillStyle = '#E06D75';
      ctx.beginPath();
      ctx.ellipse(0, -17 + open * 0.55, 4, open * 0.35, 0, 0, Math.PI);
      ctx.fill();
    }
  } else if (emotion === 'surprise' || pose === 'confused') {
    ctx.strokeStyle = '#18120F';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -17, 4.8, 4.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#18120F';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -20, 8.8, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.stroke();
  }

  // Sweat drop when surprised or confused
  if (pose === 'confused' || emotion === 'surprise') {
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(23, -47);
    ctx.quadraticCurveTo(29, -35, 23, -34);
    ctx.quadraticCurveTo(17, -35, 23, -47);
    ctx.fill();
  }
  ctx.restore();

  // Animated hand props
  if (pose === 'shield') {
    ctx.fillStyle = '#10B981';
    ctx.strokeStyle = '#ECFDF5';
    ctx.lineWidth = 2.4;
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
    ctx.fillStyle = '#9C5120';
    ctx.strokeStyle = '#F7E3A8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(40, -14);
    ctx.lineTo(62, -14);
    ctx.lineTo(58, 9);
    ctx.lineTo(44, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(246,239,226,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, -18);
    ctx.quadraticCurveTo(44 - wave * 0.25, -28, 50, -34);
    ctx.moveTo(54, -17);
    ctx.quadraticCurveTo(58 + wave * 0.2, -26, 54, -33);
    ctx.stroke();
  }

  // Subtle floating spark/heart emotion cues around host
  if (pose === 'cheer') {
    const spY = -68 - Math.sin(t * Math.PI * 8) * 6;
    ctx.fillStyle = '#F7E3A8';
    ctx.font = '700 14px sans-serif';
    ctx.fillText('✦', -38, spY);
    ctx.fillText('✦', 30, spY + 6);
  } else if (emotion === 'love') {
    const hy = -66 - ((t * 1.4) % 1) * 14;
    ctx.fillStyle = '#FB7185';
    ctx.font = '700 15px sans-serif';
    ctx.fillText('♥', 24, hy);
  }

  ctx.restore();
}

function drawSteamingGoldCup(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cupW: number,
  t: number
) {
  const cupH = cupW * 0.72;
  // Soft warm amber aura
  const aura = ctx.createRadialGradient(cx, cy, cupW * 0.1, cx, cy, cupW * 1.15);
  aura.addColorStop(0, 'rgba(224,180,75,0.34)');
  aura.addColorStop(1, 'rgba(224,180,75,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, cupW * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Animated stylized 2D steam curls
  for (let i = 0; i < 3; i++) {
    const sx = cx - cupW * 0.25 + i * cupW * 0.25;
    const lift = ((t * 1.8 + i * 0.33) % 1) * cupH * 0.95;
    ctx.strokeStyle = `rgba(247, 227, 168, ${0.85 * (1 - lift / (cupH * 1.05))})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, cy - cupH * 0.5 - lift * 0.2);
    ctx.quadraticCurveTo(
      sx + Math.sin(t * 10 + i * 1.8) * 9,
      cy - cupH * 0.85 - lift * 0.7,
      sx,
      cy - cupH * 1.15 - lift
    );
    ctx.stroke();
  }

  // Saucer
  ctx.fillStyle = '#14100D';
  ctx.strokeStyle = '#E0B44B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy + cupH * 0.54, cupW * 0.65, cupH * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cup body (deep black & gold rim)
  ctx.fillStyle = '#18120E';
  ctx.strokeStyle = '#E0B44B';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - cupW / 2, cy - cupH / 2);
  ctx.lineTo(cx + cupW / 2, cy - cupH / 2);
  ctx.lineTo(cx + cupW * 0.36, cy + cupH / 2);
  ctx.lineTo(cx - cupW * 0.36, cy + cupH / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hot tea surface
  ctx.fillStyle = '#8B4513';
  ctx.beginPath();
  ctx.ellipse(cx, cy - cupH / 2, cupW * 0.48, cupH * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#C87D3B';
  ctx.beginPath();
  ctx.ellipse(cx - cupW * 0.08, cy - cupH / 2, cupW * 0.26, cupH * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gold handle
  ctx.strokeStyle = '#E0B44B';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(cx + cupW * 0.45, cy - cupH * 0.04, cupW * 0.17, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();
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
  emotion?: VoiceEmotion;
  mascotSide?: 'left' | 'center' | 'right';
  isSpeaking?: boolean;
}) {
  const {
    ctx,
    pad,
    artTop,
    artWidth,
    artHeight,
    width,
    accent,
    widget,
    items,
    clamped,
    sceneOrder,
    mascotEnabled,
    emotion = 'happy',
    mascotSide,
    isSpeaking = false,
  } = params;

  ctx.fillStyle = 'rgba(7, 6, 5, 0.56)';
  ctx.fillRect(pad, artTop, artWidth, artHeight);

  // Clean non-overlapping character placement anchored firmly to stage floor
  const isWide = artWidth > artHeight;
  const mascotOnRight = mascotSide ? mascotSide === 'right' : sceneOrder % 2 === 0;
  const mascotX =
    mascotSide === 'center'
      ? pad + artWidth * 0.5
      : isWide
      ? mascotOnRight
        ? pad + artWidth * 0.84
        : pad + artWidth * 0.16
      : mascotOnRight
      ? pad + artWidth * 0.78
      : pad + artWidth * 0.22;
  const mascotY = artTop + artHeight * (isWide ? 0.6 : 0.78);
  const scale = Math.min(artWidth, artHeight) * (isWide ? 0.0046 : 0.0043);

  const zoneX = isWide ? (mascotOnRight ? pad + 18 : pad + artWidth * 0.31) : pad + 14;
  const zoneW = isWide ? artWidth * 0.65 : artWidth - 28;
  const zoneY = artTop + 14;
  const zoneH = isWide ? artHeight - 28 : artHeight * 0.66;

  // ====== 6 CUSTOM HAND-DRAWN 2D CHUSKIFY COMMERCIAL SCENES ======
  if (widget === 'indore-intro') {
    // Evening warm sky gradient
    const sky = ctx.createLinearGradient(0, artTop, 0, artTop + artHeight);
    sky.addColorStop(0, '#09070C');
    sky.addColorStop(0.52, '#2C180E');
    sky.addColorStop(1, '#120C08');
    ctx.fillStyle = sky;
    ctx.fillRect(pad, artTop, artWidth, artHeight);

    // Subtle twinkling evening stars
    for (let i = 0; i < 12; i++) {
      const sx = pad + ((i * 53 + 17) % 94) * 0.01 * artWidth;
      const sy = artTop + ((i * 29 + 11) % 30) * 0.01 * artHeight;
      ctx.fillStyle = `rgba(247,227,168,${0.3 + 0.5 * Math.abs(Math.sin(clamped * 6 + i))})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 3 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Festive evening fairy lights across top
    ctx.strokeStyle = 'rgba(224,180,75,0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad, artTop + 16);
    ctx.quadraticCurveTo(pad + artWidth * 0.5, artTop + 42, pad + artWidth, artTop + 18);
    ctx.stroke();
    for (let b = 1; b <= 7; b++) {
      const f = b / 8;
      const bx = pad + artWidth * f;
      const by = (1 - f) * (1 - f) * (artTop + 16) + 2 * (1 - f) * f * (artTop + 42) + f * f * (artTop + 18);
      ctx.fillStyle = '#F7E3A8';
      ctx.beginPath();
      ctx.arc(bx, by + 3, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Twilight moon
    ctx.fillStyle = 'rgba(247, 227, 168, 0.9)';
    ctx.beginPath();
    ctx.arc(pad + artWidth * 0.82, artTop + artHeight * 0.19, 15, 0, Math.PI * 2);
    ctx.fill();

    // Parallax Indore skyline & Rajwada heritage arch
    const roadY = artTop + artHeight * 0.67;
    const parallax = (clamped - 0.5) * -14;
    ctx.fillStyle = '#1B130E';
    ctx.strokeStyle = 'rgba(224,180,75,0.34)';
    ctx.lineWidth = 1.4;
    const archX = pad + artWidth * (mascotOnRight ? 0.42 : 0.58) + parallax;
    ctx.beginPath();
    ctx.rect(archX - 58, roadY - 78, 116, 78);
    ctx.fill();
    ctx.stroke();
    for (let d = -1; d <= 1; d++) {
      ctx.beginPath();
      ctx.arc(archX + d * 36, roadY - 78, d === 0 ? 20 : 12, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#F7E3A8';
    for (let w = -2; w <= 2; w++) {
      ctx.fillRect(archX + w * 20 - 4, roadY - 52, 8, 12);
    }

    // Glowing Streetlights
    [0.14, 0.62, 0.86].forEach((fx) => {
      const lx = pad + artWidth * fx;
      ctx.strokeStyle = '#6E5A3A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lx, roadY);
      ctx.lineTo(lx, roadY - 68);
      ctx.stroke();
      const lg = ctx.createRadialGradient(lx, roadY - 68, 2, lx, roadY - 68, 34);
      lg.addColorStop(0, 'rgba(247,227,168,0.85)');
      lg.addColorStop(1, 'rgba(224,180,75,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, roadY - 68, 34, 0, Math.PI * 2);
      ctx.fill();
    });

    // Evening road + moving headlights
    ctx.fillStyle = '#090807';
    ctx.fillRect(pad, roadY, artWidth, artHeight - (roadY - artTop));
    ctx.strokeStyle = 'rgba(224,180,75,0.45)';
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.moveTo(pad, roadY + 18);
    ctx.lineTo(pad + artWidth, roadY + 18);
    ctx.stroke();
    ctx.setLineDash([]);

    const carX = pad + ((clamped * 1.15) % 1.2) * artWidth - 40;
    ctx.fillStyle = '#2B2219';
    ctx.beginPath();
    ctx.roundRect(carX, roadY + 2, 42, 16, 5);
    ctx.fill();
    const beam = ctx.createLinearGradient(carX + 42, roadY + 10, carX + 98, roadY + 10);
    beam.addColorStop(0, 'rgba(247,227,168,0.55)');
    beam.addColorStop(1, 'rgba(247,227,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(carX + 42, roadY + 6);
    ctx.lineTo(carX + 98, roadY - 4);
    ctx.lineTo(carX + 98, roadY + 22);
    ctx.lineTo(carX + 42, roadY + 14);
    ctx.closePath();
    ctx.fill();

    // Wooden chai tapri counter placed cleanly opposite the mascot (zero overlap!)
    const cupTableX = pad + artWidth * (mascotOnRight ? 0.25 : 0.75);
    ctx.fillStyle = '#3B2314';
    ctx.strokeStyle = '#C87D3B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cupTableX - 38, roadY - 4, 76, 12, 4);
    ctx.fill();
    ctx.stroke();
    drawSteamingGoldCup(ctx, cupTableX, roadY - 22, Math.min(44, artWidth * 0.13), clamped);

    // Location badge
    ctx.fillStyle = 'rgba(12,10,8,0.88)';
    ctx.strokeStyle = '#E0B44B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(pad + 14, artTop + 34, 152, 26, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7E3A8';
    ctx.font = `700 10px "JetBrains Mono", monospace`;
    ctx.fillText('● INDORE, MP · EVENING', pad + 24, artTop + 51);
  } else if (widget === 'brand-reveal') {
    // Luxurious deep black & golden particle reveal
    const bg = ctx.createRadialGradient(
      pad + artWidth * 0.5,
      artTop + artHeight * 0.42,
      20,
      pad + artWidth * 0.5,
      artTop + artHeight * 0.42,
      artWidth * 0.75
    );
    bg.addColorStop(0, '#2B1F0A');
    bg.addColorStop(0.55, '#0F0B07');
    bg.addColorStop(1, '#050403');
    ctx.fillStyle = bg;
    ctx.fillRect(pad, artTop, artWidth, artHeight);

    // Drifting golden dust particles
    for (let i = 0; i < 18; i++) {
      const px = pad + (((i * 73 + clamped * 40) % 100) / 100) * artWidth;
      const py = artTop + artHeight - (((i * 41 + clamped * 120) % 100) / 100) * artHeight;
      const r = 1.5 + (i % 3);
      ctx.fillStyle = `rgba(247, 227, 168, ${0.25 + 0.5 * Math.sin(clamped * 8 + i)})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center black & gold steaming tea cup
    const cupX = pad + artWidth * 0.5;
    const cupY = artTop + artHeight * 0.42;
    drawSteamingGoldCup(ctx, cupX, cupY, Math.min(82, artWidth * 0.24), clamped);

    // Bold CHUSKIFY text emerging above steam
    ctx.save();
    ctx.globalAlpha = Math.min(1, clamped * 2.6 + 0.2);
    ctx.fillStyle = '#F7E3A8';
    ctx.font = `800 ${Math.max(22, Math.round(width * 0.082))}px "Plus Jakarta Sans", sans-serif`;
    const brandWord = 'CHUSKIFY';
    const bw = ctx.measureText(brandWord).width;
    ctx.fillText(brandWord, cupX - bw / 2, artTop + artHeight * 0.2);
    ctx.restore();

    // Animated 2D delivery rider moving toward a doorstep
    const groundY = artTop + artHeight * 0.66;
    ctx.strokeStyle = 'rgba(224,180,75,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad + 14, groundY + 12);
    ctx.lineTo(pad + artWidth - 14, groundY + 12);
    ctx.stroke();

    const riderX = pad + 18 + Math.min(0.62, clamped * 0.72) * artWidth;
    ctx.fillStyle = '#E0B44B';
    ctx.beginPath();
    ctx.roundRect(riderX, groundY - 12, 26, 14, 5);
    ctx.fill();
    ctx.fillStyle = '#14100D';
    ctx.beginPath();
    ctx.arc(riderX + 6, groundY + 6, 6, 0, Math.PI * 2);
    ctx.arc(riderX + 24, groundY + 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F7E3A8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Tiny rider box
    ctx.fillStyle = '#C87D3B';
    ctx.fillRect(riderX - 8, groundY - 22, 12, 12);

    // Doorstep house icon on right
    const doorX = pad + artWidth - 52;
    ctx.fillStyle = '#1F1610';
    ctx.strokeStyle = '#E0B44B';
    ctx.lineWidth = 1.8;
    ctx.fillRect(doorX, groundY - 34, 34, 46);
    ctx.strokeRect(doorX, groundY - 34, 34, 46);
    ctx.fillStyle = '#F7E3A8';
    ctx.fillRect(doorX + 10, groundY - 14, 14, 26);
  } else if (widget === 'confusion-problem') {
    const bg = ctx.createLinearGradient(0, artTop, 0, artTop + artHeight);
    bg.addColorStop(0, '#1B110B');
    bg.addColorStop(1, '#0C0907');
    ctx.fillStyle = bg;
    ctx.fillRect(pad, artTop, artWidth, artHeight);

    // Non-overlapping floating confused calendar card placed opposite the mascot
    const cw = Math.min(artWidth * 0.48, 190);
    const ch = artHeight * 0.34;
    const cx = mascotOnRight ? pad + 18 : pad + artWidth - cw - 18;
    const cy = artTop + artHeight * 0.16;
    ctx.fillStyle = '#191410';
    ctx.strokeStyle = '#E0B44B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E0B44B';
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, 24, [12, 12, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#090705';
    ctx.font = `800 10px "JetBrains Mono", monospace`;
    ctx.fillText('LAUNCH DATE?', cx + 12, cy + 16);
    ctx.fillStyle = '#F6EFE2';
    ctx.font = `800 ${Math.max(24, Math.round(width * 0.072))}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('? ? ?', cx + cw * 0.22, cy + ch * 0.72);

    // Animated bouncing question marks arched cleanly above mascot head
    const marks = [
      { x: mascotX - 38, y: mascotY - 88, s: 20, ph: 0 },
      { x: mascotX + 34, y: mascotY - 82, s: 18, ph: 2 },
      { x: mascotX - 2, y: mascotY - 108, s: 26, ph: 4 },
    ];
    marks.forEach((m) => {
      const my = m.y + Math.sin(clamped * Math.PI * 8 + m.ph) * 7;
      ctx.fillStyle = '#F7E3A8';
      ctx.font = `800 ${m.s}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('?', m.x, my);
    });
  } else if (widget === 'calendar-voting') {
    const bg = ctx.createLinearGradient(0, artTop, 0, artTop + artHeight);
    bg.addColorStop(0, '#0E0B07');
    bg.addColorStop(1, '#1E150A');
    ctx.fillStyle = bg;
    ctx.fillRect(pad, artTop, artWidth, artHeight);

    const dates =
      items.length >= 4
        ? items.slice(0, 8)
        : ['31 Dec', '1 Jan', '2 Jan', '3 Jan', '4 Jan', '5 Jan', '6 Jan', '7 Jan'];

    const calX = pad + 14;
    const calY = artTop + 18;
    const calW = artWidth - 28;
    const calH = artHeight * 0.56;

    ctx.fillStyle = '#14100C';
    ctx.strokeStyle = '#E0B44B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(calX, calY, calW, calH, 14);
    ctx.fill();
    ctx.stroke();

    // Header
    ctx.fillStyle = '#E0B44B';
    ctx.beginPath();
    ctx.roundRect(calX, calY, calW, 28, [14, 14, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#070605';
    ctx.font = `800 11px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('PICK CHUSKIFY LAUNCH DATE · VOTE NOW', calX + 14, calY + 18);

    // 4 x 2 animated date grid highlighting one by one in glowing gold
    const activeIdx = Math.floor(clamped * dates.length * 1.4) % dates.length;
    const cols = 4;
    const cellGap = 8;
    const cellW = (calW - 24 - cellGap * (cols - 1)) / cols;
    const cellH = (calH - 52 - cellGap) / 2;

    dates.forEach((d, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = calX + 12 + col * (cellW + cellGap);
      const y = calY + 40 + row * (cellH + cellGap);
      const lit = idx === activeIdx;

      ctx.fillStyle = lit ? '#E0B44B' : 'rgba(255,255,255,0.06)';
      ctx.strokeStyle = lit ? '#F7E3A8' : 'rgba(224,180,75,0.28)';
      ctx.lineWidth = lit ? 2.4 : 1;
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, 8);
      ctx.fill();
      ctx.stroke();

      const parts = d.split(' ');
      ctx.fillStyle = lit ? '#070605' : '#F6EFE2';
      ctx.font = `800 ${Math.max(12, Math.round(cellH * 0.34))}px "Plus Jakarta Sans", sans-serif`;
      const dayTxt = parts[0] || d;
      ctx.fillText(dayTxt, x + cellW / 2 - ctx.measureText(dayTxt).width / 2, y + cellH * 0.5);

      ctx.fillStyle = lit ? '#2A1D08' : '#F7E3A8';
      ctx.font = `700 ${Math.max(9, Math.round(cellH * 0.2))}px "JetBrains Mono", monospace`;
      const monTxt = (parts[1] || '').toUpperCase().slice(0, 3);
      ctx.fillText(monTxt, x + cellW / 2 - ctx.measureText(monTxt).width / 2, y + cellH * 0.78);
    });

    // Animated floating comment bubble
    const bx = calX + calW * 0.06;
    const by = calY + calH + 14;
    ctx.fillStyle = 'rgba(224,180,75,0.16)';
    ctx.strokeStyle = '#E0B44B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, Math.min(185, calW * 0.56), 28, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7E3A8';
    ctx.font = `700 10px "JetBrains Mono", monospace`;
    ctx.fillText(`💬 "${dates[activeIdx]}"`, bx + 12, by + 18);
  } else if (widget === 'emotional-kitchen') {
    // Warm sunlit Indian kitchen backdrop
    const bg = ctx.createLinearGradient(0, artTop, 0, artTop + artHeight);
    bg.addColorStop(0, '#2B180B');
    bg.addColorStop(0.55, '#4A2611');
    bg.addColorStop(1, '#1A0F08');
    ctx.fillStyle = bg;
    ctx.fillRect(pad, artTop, artWidth, artHeight);

    // Warm window light ray
    ctx.fillStyle = 'rgba(247,227,168,0.12)';
    ctx.beginPath();
    ctx.moveTo(pad + artWidth * 0.15, artTop);
    ctx.lineTo(pad + artWidth * 0.45, artTop);
    ctx.lineTo(pad + artWidth * 0.65, artTop + artHeight * 0.65);
    ctx.lineTo(pad + artWidth * 0.08, artTop + artHeight * 0.65);
    ctx.closePath();
    ctx.fill();

    // Kitchen counter
    const counterY = artTop + artHeight * 0.56;
    ctx.fillStyle = '#21130A';
    ctx.strokeStyle = '#C87D3B';
    ctx.lineWidth = 2;
    ctx.fillRect(pad, counterY, artWidth, 16);
    ctx.strokeRect(pad, counterY, artWidth, 16);

    // Teapot pouring amber stream into cup
    const cupX = pad + artWidth * 0.34;
    const potX = cupX - 38;
    const potY = counterY - 56;
    ctx.fillStyle = '#8B4513';
    ctx.strokeStyle = '#F7E3A8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(potX, potY, 22, 16, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pouring chai arc
    ctx.strokeStyle = '#C87D3B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(potX + 18, potY + 8);
    ctx.quadraticCurveTo(cupX - 6, potY + 18, cupX, counterY - 12);
    ctx.stroke();

    drawSteamingGoldCup(ctx, cupX, counterY - 14, 34, clamped);

    // Smartphone registering online order
    const px = pad + artWidth * 0.62;
    const py = artTop + artHeight * 0.16;
    const pw = Math.min(108, artWidth * 0.3);
    const ph = artHeight * 0.38;
    ctx.fillStyle = '#0D0C0B';
    ctx.strokeStyle = '#E0B44B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(px + pw / 2, py + ph * 0.42, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + pw / 2 - 7, py + ph * 0.42);
    ctx.lineTo(px + pw / 2 - 1, py + ph * 0.42 + 6);
    ctx.lineTo(px + pw / 2 + 8, py + ph * 0.42 - 6);
    ctx.stroke();
    ctx.fillStyle = '#F7E3A8';
    ctx.font = `700 8px "JetBrains Mono", monospace`;
    ctx.fillText('REGISTERED', px + pw / 2 - 26, py + ph * 0.78);

    // Glowing heart floating up
    const hy = counterY - 40 - Math.sin(clamped * Math.PI * 4) * 10;
    ctx.fillStyle = '#F59E0B';
    ctx.font = `700 18px sans-serif`;
    ctx.fillText('♥', cupX + 26, hy);
  } else if (widget === 'final-ending') {
    const bg = ctx.createRadialGradient(
      pad + artWidth * 0.5,
      artTop + artHeight * 0.38,
      14,
      pad + artWidth * 0.5,
      artTop + artHeight * 0.38,
      artWidth * 0.8
    );
    bg.addColorStop(0, '#33240B');
    bg.addColorStop(0.55, '#120D08');
    bg.addColorStop(1, '#050403');
    ctx.fillStyle = bg;
    ctx.fillRect(pad, artTop, artWidth, artHeight);

    // Hero black & gold CHUSKIFY emblem
    const cx = pad + artWidth * 0.5;
    drawSteamingGoldCup(ctx, cx, artTop + artHeight * 0.25, Math.min(54, artWidth * 0.16), clamped);

    ctx.fillStyle = '#F7E3A8';
    ctx.font = `800 ${Math.max(24, Math.round(width * 0.088))}px "Plus Jakarta Sans", sans-serif`;
    const logo = 'CHUSKIFY';
    ctx.fillText(logo, cx - ctx.measureText(logo).width / 2, artTop + artHeight * 0.45);

    ctx.fillStyle = '#F6EFE2';
    ctx.font = `700 ${Math.max(10, Math.round(width * 0.028))}px "Plus Jakarta Sans", sans-serif`;
    const tag = 'HAR CHUSKI MEIN APNAPAN!';
    ctx.fillText(tag, cx - ctx.measureText(tag).width / 2, artTop + artHeight * 0.52);

    // Compact returning date pills
    const dates = items.slice(0, 8);
    if (dates.length > 0) {
      ctx.fillStyle = 'rgba(224,180,75,0.14)';
      ctx.strokeStyle = 'rgba(224,180,75,0.5)';
      ctx.lineWidth = 1.2;
      const stripW = Math.min(artWidth - 28, 280);
      ctx.beginPath();
      ctx.roundRect(cx - stripW / 2, artTop + artHeight * 0.56, stripW, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F7E3A8';
      ctx.font = `700 9px "JetBrains Mono", monospace`;
      const dline = `${dates[0]} – ${dates[dates.length - 1]}`.toUpperCase();
      ctx.fillText(dline, cx - ctx.measureText(dline).width / 2, artTop + artHeight * 0.56 + 15);
    }

    // Bouncing COMING SOON IN INDORE pill
    const bounce = Math.sin(clamped * Math.PI * 6) * 4;
    ctx.fillStyle = '#E0B44B';
    ctx.beginPath();
    ctx.roundRect(cx - 98, artTop + artHeight * 0.65 + bounce, 196, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#070605';
    ctx.font = `800 10px "Plus Jakarta Sans", sans-serif`;
    const cta = 'COMING SOON IN INDORE';
    ctx.fillText(cta, cx - ctx.measureText(cta).width / 2, artTop + artHeight * 0.65 + bounce + 18);
  } else if (widget === 'security') {
    const cx = zoneX + zoneW * 0.34;
    const cy = zoneY + zoneH * 0.48;
    const r = Math.min(zoneW, zoneH) * 0.34;

    ctx.strokeStyle = `rgba(52, 211, 153, ${0.4 + 0.45 * Math.sin(clamped * Math.PI * 6)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r + Math.sin(clamped * Math.PI * 4) * 5, 0, Math.PI * 2);
    ctx.stroke();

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

    for (let i = 0; i < 3; i++) {
      const p = (clamped * 2.5 + i * 0.33) % 1;
      const ax = zoneX + p * (cx - r - zoneX);
      const ay = cy - r * 0.5 + i * r * 0.5;
      ctx.fillStyle = '#F87171';
      ctx.beginPath();
      ctx.arc(ax, ay, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#F7E3A8';
    ctx.beginPath();
    ctx.roundRect(cx - 12, cy - 4, 24, 20, 4);
    ctx.fill();
    ctx.strokeStyle = '#F7E3A8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 8, Math.PI, 0);
    ctx.stroke();
  } else if (widget === 'auth') {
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

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(cardX + 14, cardY + 38, cardW - 28, 18, 5);
    ctx.roundRect(cardX + 14, cardY + 64, cardW - 28, 18, 5);
    ctx.fill();

    const beamY = cardY + 34 + ((clamped * 2) % 1) * (cardH - 52);
    ctx.fillStyle = 'rgba(167, 139, 250, 0.35)';
    ctx.fillRect(cardX + 10, beamY, cardW - 20, 4);

    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.roundRect(cardX + 14, cardY + cardH - 36, cardW - 28, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#052E16';
    ctx.font = `700 ${Math.max(9, Math.round(width * 0.02))}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('mTLS VERIFIED ✓', cardX + 24, cardY + cardH - 21);
  } else if (widget === 'backend') {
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

      for (let r = 0; r < 5; r++) {
        const lit = Math.sin(clamped * Math.PI * 10 + i * 2 + r) > 0;
        ctx.fillStyle = lit ? '#F7E3A8' : 'rgba(255,255,255,0.18)';
        ctx.fillRect(tx + 8, startY + 12 + r * (th / 6), tw - 16, 6);
      }
      if (i < towerCount - 1) {
        const px = tx + tw + ((clamped * 3 + i * 0.4) % 1) * gap;
        ctx.fillStyle = '#F7E3A8';
        ctx.beginPath();
        ctx.arc(px, startY + th * 0.5, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (widget === 'chai-prep') {
    drawSteamingGoldCup(
      ctx,
      zoneX + zoneW * 0.34,
      zoneY + zoneH * 0.56,
      Math.min(82, zoneW * 0.35),
      clamped
    );
  } else if (widget === 'orders') {
    const beltY = zoneY + zoneH * 0.56;
    const beltW = zoneW * 0.62;
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#F7E3A8';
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
      ctx.strokeStyle = p > 0.62 ? '#34D399' : '#F7E3A8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(ox, oy, 44, 42, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 10px "JetBrains Mono", monospace`;
      ctx.fillText(`#${101 + i}`, ox + 10, oy + 18);
      ctx.fillStyle = p > 0.62 ? '#6EE7B7' : '#F7E3A8';
      ctx.fillText(p > 0.62 ? 'DONE' : 'LIVE', ox + 9, oy + 33);
    }
  } else if (widget === 'website') {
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
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(bx + 12, by + 10, bw - 24, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#F7E3A8';
    ctx.font = `600 9px "JetBrains Mono", monospace`;
    ctx.fillText('chuskify.app', bx + 20, by + 21);
    const btnX = bx + bw * 0.22;
    const btnY = by + bh * 0.6;
    const btnW = bw * 0.56;
    ctx.fillStyle = '#E0B44B';
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#050505';
    ctx.font = `700 10px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('ORDER NOW', btnX + btnW * 0.2, btnY + 15);
  } else if (widget === 'voting') {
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
      ctx.fillStyle = i === 0 ? '#E0B44B' : i === 1 ? '#34D399' : '#C87D3B';
      ctx.beginPath();
      ctx.roundRect(zoneX, y + 14, fillW, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#F6EFE2';
      ctx.font = `600 11px "DM Sans", sans-serif`;
      ctx.fillText(label.slice(0, 18), zoneX, y + 9);
    });
  } else if (widget === 'reveal') {
    const cx = zoneX + zoneW * 0.4;
    const cy = zoneY + zoneH * 0.46;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.12);
    const slam = Math.min(1, clamped * 3.5);
    const sc = 1.45 - 0.45 * slam;
    ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(224, 180, 75, 0.22)';
    ctx.strokeStyle = '#F7E3A8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-110, -34, 220, 68, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7E3A8';
    ctx.font = `800 ${Math.max(14, Math.round(width * 0.036))}px "Plus Jakarta Sans", sans-serif`;
    const txt = (items[0] || 'CHUSKIFY 2D').toUpperCase().slice(0, 18);
    ctx.fillText(txt, -ctx.measureText(txt).width / 2, 7);
    ctx.restore();
  } else {
    const cx = zoneX;
    const cy = zoneY + 12;
    const cw = zoneW * 0.64;
    const ch = zoneH * 0.72;
    ctx.fillStyle = '#111115';
    ctx.strokeStyle = '#E0B44B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(cx + 12, cy + 12, cw - 24, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#F7E3A8';
    ctx.font = `600 11px "JetBrains Mono", monospace`;
    ctx.fillText('⌘K Search & Run...'.slice(0, Math.max(4, Math.floor(clamped * 24))), cx + 22, cy + 29);
    items.slice(0, 3).forEach((lbl, idx) => {
      const ry = cy + 48 + idx * 24;
      if (ry + 18 > cy + ch) return;
      ctx.fillStyle = idx === Math.floor(clamped * 3) % 3 ? 'rgba(224,180,75,0.22)' : 'transparent';
      ctx.beginPath();
      ctx.roundRect(cx + 12, ry, cw - 24, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#F6EFE2';
      ctx.font = `500 10px "DM Sans", sans-serif`;
      ctx.fillText(lbl.slice(0, 22), cx + 20, ry + 13);
    });
  }

  // Topic badges for standard infographic widgets (not cluttering the 6 custom teaser scenes)
  const isCustomTeaserScene =
    widget === 'indore-intro' ||
    widget === 'brand-reveal' ||
    widget === 'confusion-problem' ||
    widget === 'calendar-voting' ||
    widget === 'emotional-kitchen' ||
    widget === 'final-ending';

  if (!isCustomTeaserScene) {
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
      ctx.fillStyle = 'rgba(10,10,12,0.9)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(x, y, chipW, 24, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F6EFE2';
      ctx.font = `600 10px "DM Sans", sans-serif`;
      ctx.fillText(lbl.length > 16 ? `${lbl.slice(0, 15)}…` : lbl, x + 9, y + 15);
      ctx.restore();
    });
  }

  // Animated mascot with pose, emotion & talking lip-sync
  if (mascotEnabled) {
    const poseMap: Record<InfographicWidget, MascotPoseLocal> = {
      'indore-intro': 'wave',
      'brand-reveal': 'serve',
      'confusion-problem': 'confused',
      'calendar-voting': 'point',
      'emotional-kitchen': 'serve',
      'final-ending': 'cheer',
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
      'indore-intro': '#1C1612',
      'brand-reveal': '#1B140C',
      'confusion-problem': '#2A1D12',
      'calendar-voting': '#19140E',
      'emotional-kitchen': '#3A2313',
      'final-ending': '#1A1409',
      security: '#F97316',
      auth: '#FB923C',
      backend: '#F59E0B',
      uiux: '#F97316',
      'chai-prep': '#C87D3B',
      orders: '#F59E0B',
      website: '#FB923C',
      voting: '#F97316',
      reveal: '#E0B44B',
    };
    drawMascot(
      ctx,
      mascotX,
      mascotY,
      scale,
      clamped,
      poseMap[widget],
      colorMap[widget],
      emotion,
      isSpeaking
    );
  }
}
