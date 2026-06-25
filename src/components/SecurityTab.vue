<template>
  <div class="security-tab-container">
    <div class="screen-title-area">
      <h1 class="screen-title">보안 정보</h1>
      <p class="screen-subtitle">승인된 조합원에게만 제공되는 전용 정보입니다</p>
    </div>

    <!-- Security Info Card -->
    <div class="card security-card">
      <h2 class="card-section-title">노동조합 홈페이지 접속</h2>
      
      <!-- Field 1: URL -->
      <div class="security-field">
        <label class="form-label">주소 (URL)</label>
        <div class="input-with-action">
          <input 
            type="text" 
            class="form-input read-only-input" 
            :value="securityInfo.url" 
            readonly 
            ref="urlInput"
          />
          <button class="btn-copy" @click="copyText(securityInfo.url, '주소가')">복사</button>
        </div>
      </div>
      
      <!-- Field 2: Common ID -->
      <div class="security-field">
        <label class="form-label">공용 아이디</label>
        <input 
          type="text" 
          class="form-input read-only-input no-btn" 
          :value="securityInfo.sharedId" 
          readonly 
        />
      </div>
      
      <!-- Field 3: Password -->
      <div class="security-field">
        <label class="form-label">접속 비밀번호</label>
        <div class="input-with-action">
          <input 
            :type="showPassword ? 'text' : 'password'" 
            class="form-input read-only-input password-input" 
            :value="securityInfo.passwordSecret" 
            readonly 
          />
          <div class="action-buttons">
            <button class="btn-toggle-view" @click="showPassword = !showPassword">
              {{ showPassword ? '숨기기' : '보기' }}
            </button>
            <button class="btn-copy btn-copy-primary" @click="copyText(securityInfo.passwordSecret, '비밀번호가')">복사</button>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Warning alert box -->
    <div class="warning-box">
      <span class="warning-icon">!</span>
      <p class="warning-text">
        본 정보는 조합원 본인만 사용할 수 있으며, 외부 유출 시 조합 규약에 따라 책임이 따릅니다.
      </p>
    </div>

    <!-- Toast Notification -->
    <transition name="toast-fade">
      <div v-if="toastVisible" class="toast-notification">
        {{ toastMessage }} 복사되었습니다.
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { SecurityInfo, getSecurityInfo } from '../utils/db';

const securityInfo = ref<SecurityInfo>({ url: '', sharedId: '', passwordSecret: '' });
const showPassword = ref(false);
const toastVisible = ref(false);
const toastMessage = ref('');
let toastTimer: number | null = null;

const loadSecurityInfo = async () => {
  securityInfo.value = await getSecurityInfo();
};

const copyText = async (text: string, label: string) => {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label);
  } catch (err) {
    console.error('Failed to copy: ', err);
  }
};

const showToast = (message: string) => {
  toastMessage.value = message;
  toastVisible.value = true;
  
  if (toastTimer !== null) {
    clearTimeout(toastTimer);
  }
  
  toastTimer = window.setTimeout(() => {
    toastVisible.value = false;
  }, 2000);
};

onMounted(() => {
  loadSecurityInfo();
});
</script>

<style scoped>
.security-tab-container {
  width: 100%;
}

.security-card {
  padding: 24px 20px;
}

.card-section-title {
  font-size: 15px;
  font-weight: 800;
  color: var(--primary-color);
  margin-bottom: 20px;
  letter-spacing: -0.5px;
}

.security-field {
  margin-bottom: 20px;
}

.security-field:last-of-type {
  margin-bottom: 0;
}

.input-with-action {
  display: flex;
  gap: 8px;
  align-items: center;
}

.read-only-input {
  background-color: #f1f5f9 !important;
  border-color: #e2e8f0 !important;
  font-weight: 700;
  color: #334155;
  cursor: default;
}

.read-only-input.no-btn {
  width: 100%;
}

.read-only-input.password-input {
  letter-spacing: 2px;
}

.input-with-action .form-input {
  flex: 1;
}

.action-buttons {
  display: flex;
  gap: 6px;
}

.btn-toggle-view {
  background-color: #ffffff;
  border: 1px solid #cbd5e1;
  color: #475569;
  font-size: 12px;
  font-weight: 600;
  padding: 10px 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.btn-toggle-view:hover {
  background-color: #f8fafc;
  border-color: #94a3b8;
}

.btn-copy-primary {
  background-color: var(--primary-color) !important;
  color: #ffffff !important;
  border-color: var(--primary-color) !important;
  padding: 10px 14px !important;
}

.btn-copy-primary:hover {
  background-color: var(--primary-hover) !important;
}

/* Toast styling */
.toast-notification {
  position: fixed;
  bottom: 84px;
  left: 50%;
  transform: translateX(-50%);
  background-color: rgba(30, 41, 59, 0.9);
  color: #ffffff;
  padding: 10px 20px;
  border-radius: 9999px;
  font-size: 13px;
  font-weight: 600;
  z-index: 1000;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3);
  pointer-events: none;
  white-space: nowrap;
}

.toast-fade-enter-active, .toast-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.toast-fade-enter-from, .toast-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, 10px);
}
</style>
