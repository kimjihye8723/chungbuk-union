<template>
  <div class="signup-page-wrapper">
    <!-- Sticky Header -->
    <header class="signup-header">
      <button class="btn-back" @click="$emit('navigate', 'login')" aria-label="뒤로 가기">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="back-icon">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
      </button>
      <div class="header-titles">
        <h1 class="header-title">신규 조합원 가입</h1>
        <p class="header-subtitle">관리자 승인 후 조합원증이 발급됩니다</p>
      </div>
    </header>

    <!-- Main Content Form Area -->
    <div class="signup-content">
      <!-- Photo Upload Card -->
      <div class="photo-upload-container">
        <div class="photo-upload-zone">
          <div v-if="photoPreview" class="photo-preview-box">
            <img :src="photoPreview" alt="Preview" class="photo-img-preview" />
            <button type="button" class="btn-delete-uploaded-photo" @click="removePhoto">사진 삭제</button>
          </div>
          <div v-else class="photo-placeholder-box" @click="triggerFilePicker">
            <div class="plus-circle-btn">
              <span class="plus-icon">+</span>
            </div>
            <span class="upload-label-text">증명사진 등록</span>
          </div>
          <input 
            type="file" 
            ref="fileInput" 
            class="hidden-file-input" 
            accept="image/*" 
            @change="handleFileChange"
          />
        </div>
      </div>

      <!-- Form Fields (No Card Wrapper, sits directly on background) -->
      <div class="signup-fields-form">
        <!-- 성명 -->
        <div class="form-group">
          <label class="form-label" for="name">성명 <span class="required-asterisk">*</span></label>
          <input 
            type="text" 
            id="name" 
            v-model="name" 
            class="form-input" 
            placeholder="홍길동"
          />
        </div>

        <!-- 소속부서 -->
        <div class="form-group">
          <label class="form-label" for="dept">소속부서 <span class="required-asterisk">*</span></label>
          <input 
            type="text" 
            id="dept" 
            v-model="dept" 
            class="form-input" 
            placeholder="예) 행정지원과"
          />
        </div>

        <!-- 직급 -->
        <div class="form-group">
          <label class="form-label" for="rank">직급 <span class="required-asterisk">*</span></label>
          <input 
            type="text" 
            id="rank" 
            v-model="rank" 
            class="form-input" 
            placeholder="예) 주무관 (6급)"
          />
        </div>

        <!-- 휴대폰 번호 -->
        <div class="form-group">
          <label class="form-label" for="phone">휴대폰 번호 <span class="required-asterisk">*</span></label>
          <input 
            type="tel" 
            id="phone" 
            v-model="formattedPhone" 
            class="form-input" 
            placeholder="010-0000-0000"
            maxlength="13"
            @input="formatPhoneInput"
          />
        </div>
      </div>

      <!-- Privacy Info Box -->
      <div class="privacy-notice-box">
        <div class="info-icon-circle">i</div>
        <p class="privacy-notice-text">
          입력하신 개인정보는 HTTPS 암호화로 전송되며, 조합원 자격 확인 목적으로만 사용됩니다.
        </p>
      </div>

      <!-- Submit Button -->
      <button class="btn-primary btn-signup-submit" @click="handleSignup">승인 요청하기</button>
      
      <!-- Error / Success messages -->
      <p v-if="errorMessage" class="error-msg text-center">{{ errorMessage }}</p>
      <p v-if="successMessage" class="success-msg text-center">{{ successMessage }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { registerUser } from '../utils/db';

const emit = defineEmits<{
  (e: 'navigate', view: 'login'): void;
}>();

const name = ref('');
const dept = ref('');
const rank = ref('');
const formattedPhone = ref('');
const photoBase64 = ref('');
const photoPreview = ref('');
const errorMessage = ref('');
const successMessage = ref('');

const fileInput = ref<HTMLInputElement | null>(null);

const triggerFilePicker = () => {
  fileInput.value?.click();
};

const handleFileChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    errorMessage.value = '이미지 파일만 업로드 가능합니다.';
    return;
  }

  errorMessage.value = '';

  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      // 증명사진 비율(3:4) 기준 최대 400×533px로 리사이즈
      const MAX_W = 400;
      const MAX_H = 533;
      let w = img.width;
      let h = img.height;

      if (w > MAX_W || h > MAX_H) {
        const ratio = Math.min(MAX_W / w, MAX_H / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);

      const compressed = canvas.toDataURL('image/jpeg', 0.8);
      photoBase64.value = compressed;
      photoPreview.value = compressed;
    };
    img.src = event.target?.result as string;
  };
  reader.readAsDataURL(file);
};

const removePhoto = () => {
  photoBase64.value = '';
  photoPreview.value = '';
  if (fileInput.value) {
    fileInput.value.value = '';
  }
};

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
};

const handleSignup = async () => {
  errorMessage.value = '';
  successMessage.value = '';

  if (!name.value.trim()) {
    errorMessage.value = '성명을 입력해 주세요.';
    return;
  }
  if (!dept.value.trim()) {
    errorMessage.value = '소속부서를 입력해 주세요.';
    return;
  }
  if (!rank.value.trim()) {
    errorMessage.value = '직급을 입력해 주세요.';
    return;
  }
  if (!formattedPhone.value) {
    errorMessage.value = '휴대폰 번호를 입력해 주세요.';
    return;
  }
  if (formattedPhone.value.length < 12) {
    errorMessage.value = '올바른 휴대폰 번호를 입력해 주세요.';
    return;
  }
  if (!photoBase64.value) {
    errorMessage.value = '증명사진을 등록해 주세요.';
    return;
  }

  // Register
  const result = await registerUser({
    name: name.value.trim(),
    department: dept.value.trim(),
    rank: rank.value.trim(),
    phone: formattedPhone.value,
    photo: photoBase64.value
  });

  if (result.success) {
    successMessage.value = result.message;
    // Delay going back to login
    setTimeout(() => {
      emit('navigate', 'login');
    }, 2000);
  } else {
    errorMessage.value = result.message;
  }
};
</script>

<style scoped>
.signup-page-wrapper {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: var(--bg-app);
  overflow: hidden;
}

/* Sticky Header styling */
.signup-header {
  background-color: #ffffff;
  padding: 14px 16px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 0;
  z-index: 10;
  gap: 12px;
}

.btn-back {
  background: none;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px;
  border-radius: 50%;
  transition: background-color 0.2s ease;
  flex-shrink: 0;
}

.btn-back:hover {
  background-color: #f1f5f9;
}

.back-icon {
  display: block;
}

.header-titles {
  display: flex;
  flex-direction: column;
}

.header-title {
  font-size: 17px;
  font-weight: 800;
  color: var(--primary-color);
  line-height: 1.25;
}

.header-subtitle {
  font-size: 11.5px;
  color: #94a3b8;
  font-weight: 600;
  margin-top: 1px;
}

/* Content styling */
.signup-content {
  flex: 1;
  padding: 24px 20px;
  overflow-y: auto;
}

/* Photo Uploader Card */
.photo-upload-container {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
}

.photo-upload-zone {
  width: 120px;
  height: 155px;
}

.photo-placeholder-box {
  width: 100%;
  height: 100%;
  border: 1px dashed #cbd5e1;
  background-color: #edf2f7;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.photo-placeholder-box:hover {
  background-color: #e2e8f0;
  border-color: #94a3b8;
}

.plus-circle-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background-color: #cbd5e1;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow-sm);
}

.plus-icon {
  font-size: 18px;
  color: #475569;
  line-height: 1;
  margin-top: -1px;
}

.upload-label-text {
  font-size: 12px;
  font-weight: 700;
  color: #64748b;
}

.photo-preview-box {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.photo-img-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 12px;
  border: 1px solid #cbd5e1;
  box-shadow: var(--shadow-sm);
}

.btn-delete-uploaded-photo {
  background-color: var(--accent-red-bg);
  color: var(--accent-red);
  border: 1px solid rgba(239, 68, 68, 0.2);
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-top: 4px;
}

.btn-delete-uploaded-photo:hover {
  background-color: #fecaca;
}

.hidden-file-input {
  display: none;
}

/* Fields Form */
.signup-fields-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 20px;
}

.required-asterisk {
  color: var(--accent-red);
  margin-left: 2px;
  font-weight: 800;
}

/* Info Box */
.privacy-notice-box {
  background-color: #f1f5f9;
  border-radius: 12px;
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
}

.info-icon-circle {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background-color: var(--primary-color);
  color: #ffffff;
  font-size: 11px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: serif;
  flex-shrink: 0;
}

.privacy-notice-text {
  font-size: 11.5px;
  color: #7a818bff;
  line-height: 1.45;
}

/* Submit Button */
.btn-signup-submit {
  width: 100%;
  background-color: var(--primary-color);
  color: #ffffff;
  padding: 14px;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 4px 12px rgba(26, 54, 93, 0.2);
}

.btn-signup-submit:hover {
  background-color: var(--primary-hover);
}

.error-msg {
  color: var(--accent-red);
  font-size: 12px;
  font-weight: 700;
  margin-top: 12px;
}

.success-msg {
  color: var(--accent-green);
  font-size: 12.5px;
  font-weight: 700;
  margin-top: 12px;
}

.text-center {
  text-align: center;
}
</style>
