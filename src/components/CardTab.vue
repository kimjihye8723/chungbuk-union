<template>
  <div class="card-tab-container">
    <!-- Card Container -->
    <div class="membership-card">
      
      


      <!-- Card Header -->
      <div class="card-header">
        <div class="card-header-left">
          <div class="card-header-title">조합원증</div>
          <div class="card-header-subtitle">MEMBERSHIP CARD</div>
        </div>
        <div class="card-status-badge">
          <span class="status-dot"></span>정상
        </div>
      </div>
      
      <!-- Card Body -->
      <div class="card-body">
        <!-- Diagonal Flowing Text Watermark (Prevents static copy forging) -->
        <div class="watermark-overlay"></div>
        
        <div class="card-profile-section">
          <!-- Photo area -->
          <div class="profile-photo-container" @click="user.photo && (showLightbox = true)" :class="{ 'clickable-photo': user.photo }">
            <img v-if="user.photo" :src="user.photo" alt="Profile" class="profile-photo" />
            <div v-else class="profile-avatar-fallback">
              {{ fallbackName }}
            </div>
          </div>
          
          <!-- Personal details -->
          <div class="profile-details">
            <div class="profile-name-row">
              <span class="profile-name">{{ user.name }}</span>
            </div>
            
            <div class="profile-badge-row">
              <span class="profile-rank-badge">{{ user.rank }}</span>
            </div>
            
            <div class="profile-info-row">
              <span class="info-label">소속</span>
              <span class="info-value">{{ user.department }}</span>
            </div>
            
            <div class="profile-info-row">
              <span class="info-label">연락처</span>
              <span class="info-value">{{ user.phone }}</span>
            </div>
          </div>
        </div>
        
        <!-- Divider -->
        <div class="card-divider"></div>
        
        <!-- Card Footer (Issued No & Live Clock) -->
        <div class="card-footer-section">
          <div class="footer-left">
            <div class="footer-label">발급번호</div>
            <div class="footer-value card-no">{{ user.cardNo || 'CB-PENDING' }}</div>
          </div>
          <div class="footer-right">
            <div class="footer-label text-right">실시간 인증</div>
            <div class="live-clock">{{ liveTime }}</div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Under-card metadata -->
    <div class="under-card-meta">
      <div class="meta-date">{{ liveDate }}</div>
      <div class="security-ticker-mini">
        <div class="ticker-track">
          <span class="ticker-text">화면 캡처 무효 • 실시간 확인 • 충청북도공무원노동조합 • 화면 캡처 무효 • 실시간 확인 • 충청북도공무원노동조합 • 화면 캡처 무효 • 실시간 확인 • 충청북도공무원노동조합 • 화면 캡처 무효 • 실시간 확인 • 충청북도공무원노동조합 • &nbsp;</span>
          <span class="ticker-text">화면 캡처 무효 • 실시간 확인 • 충청북도공무원노동조합 • 화면 캡처 무효 • 실시간 확인 • 충청북도공무원노동조합 • 화면 캡처 무효 • 실시간 확인 • 충청북도공무원노동조합 • 화면 캡처 무효 • 실시간 확인 • 충청북도공무원노동조합 • &nbsp;</span>
        </div>
      </div>
    </div>
    
    <!-- Guidelines banner -->
    <div class="guidelines-banner">
      <span class="banner-dot"></span>제휴 업체에 본 화면을 제시하세요
    </div>

    <!-- Photo Lightbox -->
    <Teleport to="body">
      <Transition name="lightbox">
        <div v-if="showLightbox" class="photo-lightbox-overlay" @click.self="closeLightbox">
          <button class="lightbox-close" @click="closeLightbox" aria-label="닫기">✕</button>
          <!-- zoom hint -->
          <p class="lightbox-hint">핀치로 움직이면 확대 / 축소 &nbsp;&nbsp; 더블탭으로 초기화</p>
          <div
            class="lightbox-img-wrap"
            @touchstart.passive="onTouchStart"
            @touchmove.prevent="onTouchMove"
            @touchend.passive="onTouchEnd"
          >
            <img
              :src="user.photo"
              alt="증명사진"
              class="lightbox-image"
              :style="imgStyle"
              draggable="false"
            />
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Screenshot Warning Toast -->
    <Teleport to="body">
      <Transition name="toast-slide">
        <div v-if="showCaptureWarning" class="screenshot-warning-toast">
          <span class="toast-icon">📵</span>
          <div class="toast-body">
            <strong class="toast-title">캡처된 화면은 무효입니다</strong>
            <span class="toast-sub">조합원증은 실시간 인증 화면만 유효합니다</span>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { User } from '../utils/db';

const props = defineProps<{
  user: User;
}>();

// Compute fallback name (last two characters of name)
const fallbackName = computed(() => {
  if (!props.user.name) return '';
  return props.user.name.length > 2 
    ? props.user.name.slice(-2) 
    : props.user.name;
});

// Lightbox state
const showLightbox = ref(false);

// ─── Pinch-zoom & pan state ───────────────────────────────────────────────
const scale   = ref(1);
const offsetX = ref(0);
const offsetY = ref(0);

const imgStyle = computed(() => ({
  transform: `translate(${offsetX.value}px, ${offsetY.value}px) scale(${scale.value})`,
  transformOrigin: 'center center',
  transition: 'none',
}));

const MIN_SCALE = 1;
const MAX_SCALE = 5;

// Touch tracking
let lastTouchDist  = 0;
let lastPanX       = 0;
let lastPanY       = 0;
let isPinching     = false;
let lastTapTime    = 0;

function getTouchDist(touches: TouchList) {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

function onTouchStart(e: TouchEvent) {
  if (e.touches.length === 2) {
    isPinching = true;
    lastTouchDist = getTouchDist(e.touches);
  } else if (e.touches.length === 1) {
    isPinching = false;
    lastPanX = e.touches[0].clientX;
    lastPanY = e.touches[0].clientY;

    // Double-tap detection → reset
    const now = Date.now();
    if (now - lastTapTime < 300) {
      resetZoom();
      lastTapTime = 0;
    } else {
      lastTapTime = now;
    }
  }
}

function onTouchMove(e: TouchEvent) {
  if (e.touches.length === 2 && isPinching) {
    const newDist = getTouchDist(e.touches);
    const ratio   = newDist / lastTouchDist;
    scale.value   = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale.value * ratio));
    lastTouchDist = newDist;
  } else if (e.touches.length === 1 && !isPinching && scale.value > 1) {
    // pan only when zoomed in
    const dx  = e.touches[0].clientX - lastPanX;
    const dy  = e.touches[0].clientY - lastPanY;
    offsetX.value += dx;
    offsetY.value += dy;
    lastPanX = e.touches[0].clientX;
    lastPanY = e.touches[0].clientY;
  }
}

function onTouchEnd(e: TouchEvent) {
  if (e.touches.length < 2) {
    isPinching = false;
  }
  // Snap back if zoomed out below 1
  if (scale.value < MIN_SCALE) {
    resetZoom();
  }
}

function resetZoom() {
  scale.value   = 1;
  offsetX.value = 0;
  offsetY.value = 0;
}

function closeLightbox() {
  showLightbox.value = false;
  resetZoom();
}

// ─── Screenshot Warning ───────────────────────────────────────────────────
const showCaptureWarning = ref(false);
let captureWarnTimer: number | null = null;

const triggerCaptureWarning = () => {
  showCaptureWarning.value = true;
  if (captureWarnTimer !== null) clearTimeout(captureWarnTimer);
  captureWarnTimer = window.setTimeout(() => {
    showCaptureWarning.value = false;
  }, 4000);
};

// Desktop: PrintScreen key detection
const onKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'PrintScreen') {
    triggerCaptureWarning();
  }
};
// Live clock and date state
const liveTime = ref('');
const liveDate = ref('');
let timerId: number | null = null;

const weekdays = ['일', '월', '화', '수', '목', '금', '토'];

const updateClock = () => {
  const now = new Date();
  
  // Format time (HH:MM:SS)
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  liveTime.value = `${hours}:${minutes}:${seconds}`;
  
  // Format date (YYYY.MM.DD (요일))
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const date = String(now.getDate()).padStart(2, '0');
  const day = weekdays[now.getDay()];
  liveDate.value = `${year}.${month}.${date} (${day})`;
};

onMounted(() => {
  updateClock();
  timerId = window.setInterval(updateClock, 30);
  window.addEventListener('keydown', onKeyDown);
  // Show entry reminder after 1.5s
  captureWarnTimer = window.setTimeout(() => {
    triggerCaptureWarning();
  }, 1500);
});

onUnmounted(() => {
  if (timerId !== null) clearInterval(timerId);
  window.removeEventListener('keydown', onKeyDown);
  if (captureWarnTimer !== null) clearTimeout(captureWarnTimer);
});
</script>

<style scoped>
.card-tab-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
}

.membership-card {
  width: 100%;
  background-color: #ffffff;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 10px 25px -5px rgba(26, 54, 93, 0.15), 0 8px 10px -6px rgba(26, 54, 93, 0.1);
  border: 1px solid #e2e8f0;
  position: relative; /* relative for overlays and reflection */
}

/* Card Header styles */
.card-header {
  background-color: var(--primary-color);
  padding: 18px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
  overflow: hidden;
  z-index: 2;
}

.card-header-left {
  display: flex;
  flex-direction: column;
}

.card-header-title {
  color: #ffffff;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.5px;
}

.card-header-subtitle {
  color: rgba(255, 255, 255, 0.6);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.5px;
  margin-top: 1px;
}

.card-status-badge {
  background-color: rgba(255, 255, 255, 0.15);
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  padding: 6px 12px;
  border-radius: 9999px;
  display: flex;
  align-items: center;
  gap: 6px;
  backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.status-dot {
  width: 8px;
  height: 8px;
  background-color: #10b981; /* green dot */
  border-radius: 50%;
  display: inline-block;
  box-shadow: 0 0 8px #10b981;
}

/* Card Body styles */
.card-body {
  padding: 24px;
  position: relative;
  background-color: #ffffff;
  z-index: 1;
}

/* Diagonal Scrolling Watermark Overlay */
.watermark-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 0;
  pointer-events: none;
  opacity: 0.12; /* subtle watermark color */
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='60' viewBox='0 0 120 60'%3E%3Ctext x='60' y='25' fill='%23475569' font-size='12' font-weight='800' font-family='sans-serif' transform='rotate(-20 60 30)' text-anchor='middle'%3E%EC%B6%A9%EC%B2%AD%EB%B6%81%EB%8F%84%EA%B3%B5%EB%AC%B4%EC%9B%90%EB%85%B8%EB%8F%99%EC%A1%B0%ED%95%A9%3C/text%3E%3Ctext x='60' y='42' fill='%23475569' font-size='9.5' font-weight='800' font-family='sans-serif' transform='rotate(-20 60 30)' text-anchor='middle'%3EMEMBER%3C/text%3E%3C/svg%3E");
  animation: scrollWatermark 12s linear infinite;
}

@keyframes scrollWatermark {
  0% {
    background-position: 0 0;
  }
  100% {
    background-position: 120px 60px;
  }
}


@keyframes fadeInOverlay {
  from { opacity: 0; }
  to { opacity: 1; }
}

.secure-blur-content {
  text-align: center;
  color: #ffffff;
  padding: 20px;
}

.secure-lock-icon {
  width: 48px;
  height: 48px;
  stroke: #ffffff;
  margin-bottom: 12px;
}

.secure-message-title {
  font-size: 16px;
  font-weight: 800;
  margin-bottom: 6px;
  letter-spacing: -0.5px;
}

.secure-message-desc {
  font-size: 12.5px;
  color: rgba(255, 255, 255, 0.7);
  line-height: 1.5;
}

/* Profile area details */
.card-profile-section {
  display: flex;
  gap: 20px;
  align-items: center;
  position: relative;
  z-index: 1;
}

.profile-photo-container {
  width: 115px;
  height: 153px;
  background-color: #f1f5f9;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #cbd5e1;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: var(--shadow-sm);
}

.profile-photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-avatar-fallback {
  width: 100%;
  height: 100%;
  background-color: var(--primary-color);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 800;
  letter-spacing: 2px;
}

.profile-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.profile-name-row {
  display: flex;
  align-items: center;
}

.profile-name {
  font-size: 24px;
  font-weight: 800;
  color: #1e293b;
  letter-spacing: -0.8px;
  line-height: 1.1;
}

.profile-badge-row {
  margin-bottom: 6px;
}

.profile-rank-badge {
  background-color: #f1f5f9;
  color: var(--primary-color);
  font-size: 11px;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
  display: inline-block;
}

.profile-info-row {
  display: flex;
  align-items: center;
  font-size: 14px;
}

.info-label {
  color: #64748b;
  width: 50px;
  font-weight: 500;
}

.info-value {
  color: #1e293b;
  font-weight: 700;
}

.card-divider {
  border-top: 1px dashed #cbd5e1;
  margin: 20px 0;
  position: relative;
  z-index: 1;
}

.security-ticker-mini {
  flex: 1;
  overflow: hidden;
  position: relative;
  background-color: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 4px 8px;
  display: flex;
  align-items: center;
}

.ticker-track {
  display: flex;
  width: max-content;
  animation: scrollMarquee 15s linear infinite;
}

.ticker-text {
  font-size: 10px;
  font-weight: 700;
  color: #64748b;
  white-space: nowrap;
}

@keyframes scrollMarquee {
  0% {
    transform: translate3d(0, 0, 0);
  }
  100% {
    transform: translate3d(-50%, 0, 0);
  }
}

/* Card Footer styles */
.card-footer-section {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  position: relative;
  z-index: 1;
}

.footer-left, .footer-right {
  display: flex;
  flex-direction: column;
}

.footer-label {
  color: #64748b;
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 4px;
}

.text-right {
  text-align: right;
}

.footer-value {
  font-size: 13px;
  font-weight: 700;
  color: #334155;
}

.card-no {
  font-size: 14px;
  color: #475569;
  font-weight: 700;
}

.live-clock {
  font-size: 24px;
  font-weight: 800;
  color: var(--primary-color);
  line-height: 1;
}

/* Meta texts */
.under-card-meta {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 11px;
  color: #94a3b8;
  padding: 12px 6px;
  font-weight: 600;
}

.meta-date {
  white-space: nowrap;
  flex-shrink: 0;
}

.guidelines-banner {
  width: 100%;
  background-color: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  padding: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;
  color: #475569;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02);
  margin-top: 10px;
}

.banner-dot {
  width: 8px;
  height: 8px;
  background-color: #10b981;
  border-radius: 50%;
  display: inline-block;
  animation: blink 1.5s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 1; }
}

/* Hide card elements during printing to completely prevent print to PDF exploits */
@media print {
  .membership-card {
    display: none !important;
  }
}

/* Clickable photo hint */
.clickable-photo {
  cursor: zoom-in;
}

/* Photo lightbox overlay – rendered via Teleport so use :global() */
:global(.photo-lightbox-overlay) {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(0, 0, 0, 0.88);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

:global(.lightbox-img-wrap) {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  touch-action: none; /* hand off all gestures to our JS */
  cursor: grab;
}

:global(.lightbox-img-wrap:active) {
  cursor: grabbing;
}

:global(.lightbox-image) {
  max-width: 90vw;
  max-height: 80vh;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
  object-fit: contain;
  user-select: none;
  -webkit-user-drag: none;
  will-change: transform;
  pointer-events: none; /* prevent image drag interfering with gestures */
}

:global(.lightbox-close) {
  position: fixed;
  top: 18px;
  right: 18px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);
  transition: background 0.2s;
}

:global(.lightbox-close:hover) {
  background: rgba(255, 255, 255, 0.3);
}

/* Lightbox transition */
:global(.lightbox-enter-active),
:global(.lightbox-leave-active) {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

:global(.lightbox-enter-from),
:global(.lightbox-leave-to) {
  opacity: 0;
  transform: scale(0.92);
}

/* Overlay layout: stack hint above img-wrap */
:global(.photo-lightbox-overlay) {
  flex-direction: column;
  gap: 12px;
}

/* Gesture hint label */
:global(.lightbox-hint) {
  color: rgba(255, 255, 255, 0.55);
  font-size: 11px;
  letter-spacing: 0.02em;
  text-align: center;
  margin: 0;
  pointer-events: none;
  flex-shrink: 0;
}
/* Screenshot Warning Toast */
.screenshot-warning-toast {
  position: fixed;
  top: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(15, 23, 42, 0.96);
  color: #ffffff;
  border-radius: 16px;
  padding: 14px 18px;
  display: flex;
  align-items: center;
  gap: 12px;
  z-index: 9999;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  max-width: 340px;
  width: calc(100vw - 48px);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.toast-icon {
  font-size: 26px;
  flex-shrink: 0;
}

.toast-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.toast-title {
  font-size: 13.5px;
  font-weight: 700;
  color: #f8fafc;
  letter-spacing: -0.3px;
}

.toast-sub {
  font-size: 11.5px;
  color: #94a3b8;
  line-height: 1.4;
}

.toast-slide-enter-active {
  transition: all 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.toast-slide-leave-active {
  transition: all 0.3s ease;
}

.toast-slide-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(-24px);
}

.toast-slide-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-12px);
}
</style>
