<template>
  <div class="login-container">
    <!-- Admin Login Mode -->
    <div v-if="isAdminMode" class="login-box fade-in">
      <div class="logo-area">
        <Logo :centered="true" />
      </div>
      
      <div class="login-form">
        <div class="screen-title-area text-center">
          <h1 class="admin-title">관리자 로그인</h1>
          <p class="admin-subtitle">승인 및 공지 관리 권한</p>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="admin-id">아이디</label>
          <input 
            type="text" 
            id="admin-id" 
            v-model="adminId" 
            class="form-input" 
            placeholder="admin"
            @keyup.enter="handleAdminLogin"
          />
        </div>
        
        <div class="form-group">
          <label class="form-label" for="admin-pw">비밀번호</label>
          <input 
            type="password" 
            id="admin-pw" 
            v-model="adminPw" 
            class="form-input" 
            placeholder="••••"
            @keyup.enter="handleAdminLogin"
          />
        </div>
        
        <button class="btn-primary" @click="handleAdminLogin">로그인</button>
        
        <!-- Error Message -->
        <p v-if="errorMessage" class="error-msg text-center">{{ errorMessage }}</p>
        
        <div class="login-links">
          <a href="#" class="login-link back-to-user-link" @click.prevent="isAdminMode = false; errorMessage = ''">
            ← 조합원 로그인으로
          </a>
        </div>
      </div>
    </div>

    <!-- Regular User Login Mode -->
    <div v-else class="login-box">
      <div class="logo-area">
        <Logo :centered="true" />
      </div>
      
      <div class="login-form">
        <div class="screen-title-area text-center">
          <h1 class="main-title">모바일 조합원증</h1>
          <p class="main-subtitle">충청북도공무원노동조합</p>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="user-phone">휴대폰 번호</label>
          <input 
            type="tel" 
            id="user-phone" 
            v-model="formattedPhone" 
            class="form-input" 
            placeholder="010-0000-0000"
            maxlength="13"
            @input="formatPhoneInput"
            @keyup.enter="handleUserLogin"
          />
        </div>
        
        <button class="btn-primary" @click="handleUserLogin">로그인</button>
        
        <!-- Error / Status Message -->
        <p v-if="errorMessage" class="error-msg text-center">{{ errorMessage }}</p>
        <p v-if="pendingMessage" class="pending-msg text-center">{{ pendingMessage }}</p>
        
        <div class="login-links">
          <a href="#" class="login-link" @click.prevent="$emit('navigate', 'signup')">신규 조합원 가입</a>
          <span class="divider">|</span>
          <a href="#" class="login-link" @click.prevent="isAdminMode = true; errorMessage = ''">관리자 로그인</a>
        </div>
      </div>
    </div>
    <!-- Demo guide block -->
    <div class="demo-guide-box">
        <div class="demo-title">데모 안내</div>
        <div class="demo-row">
          <span class="demo-label">승인된 조합원</span>
          <span class="demo-value">— 010-1234-5678</span>
        </div>
        <div class="demo-row">
          <span class="demo-label">관리자</span>
          <span class="demo-value">— 아이디 admin / 비밀번호 1234</span>
        </div>
      </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import Logo from '../components/Logo.vue';
import { findUserByPhone } from '../utils/db';

const emit = defineEmits<{
  (e: 'navigate', view: 'signup' | 'main' | 'admin'): void;
  (e: 'login-success', phone: string): void;
}>();

const isAdminMode = ref(false);
const formattedPhone = ref('');
const errorMessage = ref('');
const pendingMessage = ref('');

// Admin inputs
const adminId = ref('');
const adminPw = ref('');

// Format phone number to 010-XXXX-XXXX
const formatPhoneInput = () => {
  let val = formattedPhone.value.replace(/[^0-9]/g, '');
  if (val.length > 3 && val.length <= 7) {
    formattedPhone.value = `${val.slice(0, 3)}-${val.slice(3)}`;
  } else if (val.length > 7) {
    formattedPhone.value = `${val.slice(0, 3)}-${val.slice(3, 7)}-${val.slice(7, 11)}`;
  } else {
    formattedPhone.value = val;
  }
  errorMessage.value = '';
  pendingMessage.value = '';
};

// Handle user login
const handleUserLogin = async () => {
  errorMessage.value = '';
  pendingMessage.value = '';
  
  if (!formattedPhone.value) {
    errorMessage.value = '휴대폰 번호를 입력해 주세요.';
    return;
  }
  
  if (formattedPhone.value.length < 12) {
    errorMessage.value = '올바른 휴대폰 번호를 입력해 주세요.';
    return;
  }
  
  const user = await findUserByPhone(formattedPhone.value);
  
  if (!user) {
    errorMessage.value = '등록되지 않은 휴대폰 번호입니다. 신규 가입 신청을 해주세요.';
    return;
  }
  
  if (user.status === 'pending') {
    pendingMessage.value = '관리자 승인 대기 중입니다. 승인이 완료되면 로그인할 수 있습니다.';
    return;
  }
  
  if (user.status === 'rejected') {
    errorMessage.value = '가입 신청이 반려되었습니다. 노동조합 사무처로 문의해 주세요.';
    return;
  }
  
  // Success!
  emit('login-success', user.phone);
  emit('navigate', 'main');
};

// Handle admin login
const handleAdminLogin = async () => {
  errorMessage.value = '';
  
  if (!adminId.value || !adminPw.value) {
    errorMessage.value = '아이디와 비밀번호를 모두 입력해 주세요.';
    return;
  }
  
  try {
    const res = await fetch('/api/login/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminId: adminId.value, adminPw: adminPw.value })
    });
    const data = await res.json();
    if (data.success) {
      emit('navigate', 'admin');
    } else {
      errorMessage.value = data.message || '아이디 또는 비밀번호가 올바르지 않습니다.';
    }
  } catch (err) {
    errorMessage.value = '서버 통신 오류가 발생했습니다.';
  }
};
</script>

<style scoped>
.login-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 48px 24px;
  background-color: var(--bg-app);
  overflow-y: auto;
}

.login-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  margin-top: auto;
  margin-bottom: 15vh;
}

.logo-area {
  margin-bottom: 32px;
}

.login-form {
  width: 100%;
  padding: 32px 24px;
}

.text-center {
  text-align: center;
}

.main-title {
  font-size: 22px;
  font-weight: 800;
  color: var(--primary-color);
  letter-spacing: -1px;
}

.main-subtitle {
  font-size: 13px;
  color: #788291ff;
  margin-top: 10px;
}

.admin-symbol-area {
  margin-bottom: 24px;
}

.admin-symbol-icon {
  width: 72px;
  height: 72px;
  filter: drop-shadow(0 4px 6px rgba(26, 54, 93, 0.15));
}

.admin-title {
  font-size: 22px;
  font-weight: 800;
  color: var(--primary-color);
  letter-spacing: -0.5px;
}

.admin-subtitle {
  font-size: 12px;
  color: #64748b;
  font-weight: 600;
  margin-top: 4px;
}

.back-to-user-link {
  color: #64748b !important;
  font-size: 13px;
  font-weight: 700;
}

.back-to-user-link:hover {
  color: var(--primary-color) !important;
}

.login-links {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  margin-top: 24px;
}

.login-link {
  color: #475569;
  text-decoration: none;
  font-size: 13px;
  font-weight: 600;
  transition: color 0.2s ease;
}

.login-link:hover {
  color: var(--primary-color);
}

.divider {
  color: #cbd5e1;
  font-size: 12px;
}

/* Demo Guide Box */
.demo-guide-box {
  width: 100%;
  background-color: #edf2f7;
  border-radius: 16px;
  padding: 16px 20px;
  margin-top: 32px;
  border: 1px solid #e2e8f0;
}

.demo-title {
  font-size: 12px;
  font-weight: 800;
  color: #4a5568;
  margin-bottom: 8px;
}

.demo-row {
  display: flex;
  font-size: 12px;
  line-height: 1.5;
}

.demo-label {
  color: #718096;
  width: 80px;
  font-weight: 600;
}

.demo-value {
  color: var(--primary-color);
  font-weight: 600;
}

/* Status messages */
.error-msg {
  color: var(--accent-red);
  font-size: 12px;
  font-weight: 700;
  margin-top: 12px;
}

.pending-msg {
  color: #d97706; /* amber-600 */
  font-size: 12px;
  font-weight: 700;
  margin-top: 12px;
}

/* Animations */
.fade-in {
  animation: fadeIn 0.3s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
