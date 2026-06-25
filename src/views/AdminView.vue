<template>
  <div class="admin-view-container">
    <!-- Header -->
    <header class="header">
      <div class="header-logo-container">
        <Logo />
      </div>
      <div class="header-actions">
        <span class="header-badge admin-badge">관리자</span>
        <button class="header-logout-btn" @click="$emit('navigate', 'login')">로그아웃</button>
      </div>
    </header>

    <!-- Main Content -->
    <main class="content-area admin-content">
      <!-- Tab 1: Approval Management -->
      <div v-if="activeTab === 'approvals'" class="tab-panel">
        <!-- Subpage: Hidden Users list -->
        <template v-if="showHiddenList">
          <div class="screen-title-area hidden-title-row">
            <button class="btn-back-hidden" @click="showHiddenList = false" aria-label="뒤로 가기">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
            </button>
            <h1 class="screen-title">표시안함 관리</h1>
          </div>

          <!-- Search Bar -->
          <div class="search-bar-container">
            <input 
              type="text" 
              v-model="searchQuery" 
              class="search-input" 
              placeholder="성명, 소속부서, 휴대폰 번호 검색..."
            />
            <span v-if="searchQuery" class="search-clear-btn" @click="searchQuery = ''">✕</span>
          </div>

          <!-- User List -->
          <div class="admin-user-list">
            <div v-if="filteredUsers.length === 0" class="no-results">     
              <span class="no-results-text">검색 결과가 없습니다.</span>
            </div>
            <template v-else>
              <div v-for="user in filteredUsers" :key="user.phone" class="user-item-card">
                <div class="user-card-header">
                  <!-- Avatar or uploaded photo -->
                  <div v-if="user.photo" class="user-avatar photo-avatar" @click="openLightbox(user.photo, user.name)">
                    <img :src="user.photo" alt="Photo" class="user-photo-img" />
                  </div>
                  <div v-else class="user-avatar" :style="{ backgroundColor: getAvatarBgColor(user.name) }">
                    {{ user.name.slice(-2) }}
                  </div>
                  <div class="user-details">
                    <div class="user-name-row">
                      <span class="user-name">{{ user.name }}</span>
                      <span class="status-badge badge-rejected">반려됨 (표시안함)</span>
                    </div>
                    <div class="user-info-text">{{ user.department }} · {{ user.rank }}</div>
                    <div class="user-phone-text">{{ user.phone }}</div>
                    <div class="user-date-info">
                      <span class="date-label">신청:</span> {{ user.regDate }}
                    </div>
                  </div>
                </div>

                <!-- Action buttons -->
                <div class="user-card-actions">
                  <button class="btn-user-pending" @click="handleUnhide(user.phone)">다시 표시</button>
                </div>
              </div>
            </template>
          </div>
        </template>

        <!-- Normal Approvals View -->
        <template v-else>
          <div class="screen-title-area">
            <h1 class="screen-title">승인 관리</h1>
          </div>

          <!-- Filter Tabs -->
          <div class="filter-tab-bar">
            <button 
              type="button"
              class="filter-tab-btn" 
              :class="{ active: filterStatus === 'all' }" 
              @click="filterStatus = 'all'"
            >
              전체 <span class="filter-count">{{ totalCount }}</span>
            </button>
            <button 
              type="button"
              class="filter-tab-btn" 
              :class="{ active: filterStatus === 'pending' }" 
              @click="filterStatus = 'pending'"
            >
              대기 <span class="filter-count">{{ pendingCount }}</span>
            </button>
            <button 
              type="button"
              class="filter-tab-btn" 
              :class="{ active: filterStatus === 'approved' }" 
              @click="filterStatus = 'approved'"
            >
              승인 <span class="filter-count">{{ approvedCount }}</span>
            </button>
            <button 
              type="button"
              class="filter-tab-btn" 
              :class="{ active: filterStatus === 'rejected' }" 
              @click="filterStatus = 'rejected'"
            >
              반려 <span class="filter-count">{{ rejectedCount }}</span>
            </button>
          </div>

          <!-- Search Bar -->
          <div class="search-bar-container">
            <input 
              type="text" 
              v-model="searchQuery" 
              class="search-input" 
              placeholder="성명, 소속부서, 휴대폰 번호 검색..."
            />
            <span v-if="searchQuery" class="search-clear-btn" @click="searchQuery = ''">✕</span>
          </div>

          <!-- 표시안함 바로가기 링크 (반려 탭에서만 노출) -->
          <div v-if="filterStatus === 'rejected'" class="hidden-users-link-container">
            <button type="button" class="btn-link-hidden-users" @click="showHiddenList = true">
              표시안함 목록 보기 ({{ hiddenCount }}) ➔
            </button>
          </div>

          <!-- User List -->
          <div class="admin-user-list">
            <div v-if="filteredUsers.length === 0" class="no-results">     
              <span class="no-results-text">검색 결과가 없습니다.</span>
            </div>
            <template v-else>
              <div v-for="user in filteredUsers" :key="user.phone" class="user-item-card">
                <div class="user-card-header">
                  <!-- Avatar or uploaded photo -->
                  <div v-if="user.photo" class="user-avatar photo-avatar" @click="openLightbox(user.photo, user.name)">
                    <img :src="user.photo" alt="Photo" class="user-photo-img" />
                  </div>
                  <div v-else class="user-avatar" :style="{ backgroundColor: getAvatarBgColor(user.name) }">
                    {{ user.name.slice(-2) }}
                  </div>
                  <div class="user-details">
                    <div class="user-name-row">
                      <span class="user-name">{{ user.name }}</span>
                      <span 
                        class="status-badge" 
                        :class="{
                          'badge-approved': user.status === 'approved',
                          'badge-pending': user.status === 'pending',
                          'badge-rejected': user.status === 'rejected'
                        }"
                      >
                        {{ 
                          user.status === 'approved' ? '승인 완료' : 
                          user.status === 'pending' ? '승인 대기' : '반려됨' 
                        }}
                      </span>
                    </div>
                    <div class="user-info-text">{{ user.department }} · {{ user.rank }}</div>
                    <div class="user-phone-text">{{ user.phone }}</div>
                    <div class="user-date-info">
                      <span class="date-label">신청:</span> {{ user.regDate }}
                      <span v-if="user.status === 'approved' && user.approvedAt" class="date-divider">|</span>
                      <span v-if="user.status === 'approved' && user.approvedAt" class="date-label">승인:</span>
                      <span v-if="user.status === 'approved' && user.approvedAt">{{ user.approvedAt }}</span>
                    </div>
                  </div>
                </div>

                <!-- Action buttons depending on status -->
                <div class="user-card-actions">
                  <template v-if="user.status === 'pending'">
                    <button class="btn-user-reject" @click="handleReject(user.phone)">반려</button>
                    <button class="btn-user-approve" @click="handleApprove(user.phone)">승인</button>
                  </template>
                  <template v-else-if="user.status === 'approved'">
                    <button class="btn-user-pending" @click="handlePending(user.phone)">대기로 변경</button>
                    <button class="btn-user-reject" @click="handleReject(user.phone)">반려</button>
                  </template>
                  <template v-else-if="user.status === 'rejected'">
                    <button class="btn-user-pending" @click="handlePending(user.phone)">대기</button>
                    <button class="btn-user-approve" @click="handleApprove(user.phone)">승인</button>
                    <button class="btn-user-hide" @click="handleHide(user.phone)">표시안함</button>
                  </template>
                </div>
              </div>
            </template>
          </div>
        </template>
      </div>

      <!-- Tab 2: Notice Management -->
      <div v-else-if="activeTab === 'notices'" class="tab-panel">
        <div class="screen-title-area notice-title-row">
          <h1 class="screen-title">공지 관리</h1>
          <button v-if="!isFormOpen" class="btn-add-notice" @click="openCreateForm">+ 새 공지</button>
        </div>

        <!-- Write / Edit Form Container -->
        <transition name="slide-down">
          <div v-if="isFormOpen" class="card form-container-card">
            <h2 class="form-title-text">{{ isEditing ? '공지 수정' : '새 공지 작성' }}</h2>
            
            <div class="form-group">
              <input 
                type="text" 
                v-model="noticeTitle" 
                class="form-input" 
                placeholder="공지 제목"
              />
            </div>
            
            <div class="form-group">
              <textarea 
                v-model="noticeContent" 
                class="form-input text-area" 
                rows="6"
                placeholder="공지 내용을 입력하세요"
              ></textarea>
            </div>
            
            <!-- Switch slider toggle -->
            <div class="form-group toggle-row">
              <label class="switch">
                <input type="checkbox" v-model="noticePinned">
                <span class="slider round"></span>
              </label>
              <span class="toggle-label">상단 고정</span>
            </div>
            
            <div class="form-actions-row">
              <button class="btn-form-cancel" @click="closeForm">취소</button>
              <button class="btn-form-save" @click="saveNoticeItem">저장</button>
            </div>
          </div>
        </transition>

        <!-- Notices list with edit/delete actions -->
        <div class="admin-notice-list">
          <div v-for="notice in notices" :key="notice.id" class="notice-admin-item">
            <div class="notice-admin-content-box">
              <div class="notice-admin-title-line">
                <span v-if="notice.isPinned" class="pinned-badge">고정</span>
                <span class="notice-title-text">{{ notice.title }}</span>
              </div>
              <div class="notice-admin-date-line">{{ notice.date }}</div>
            </div>
            <div class="notice-admin-buttons">
              <button class="btn-action-edit" @click="startEdit(notice)">수정</button>
              <button class="btn-action-delete" @click="handleDeleteNotice(notice.id)">삭제</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab 3: Hidden Users Management -->
      <div v-else-if="activeTab === 'hidden'" class="tab-panel">
        <div class="screen-title-area">
          <h1 class="screen-title">표시안함 관리</h1>
        </div>

        <!-- Search Bar -->
        <div class="search-bar-container">
          <input 
            type="text" 
            v-model="searchQuery" 
            class="search-input" 
            placeholder="성명, 소속부서, 휴대폰 번호 검색..."
          />
          <span v-if="searchQuery" class="search-clear-btn" @click="searchQuery = ''">✕</span>
        </div>

        <!-- User List -->
        <div class="admin-user-list">
          <div v-if="filteredUsers.length === 0" class="no-results">     
            <span class="no-results-text">검색 결과가 없습니다.</span>
          </div>
          <template v-else>
            <div v-for="user in filteredUsers" :key="user.phone" class="user-item-card">
              <div class="user-card-header">
                <div class="user-avatar" :style="{ backgroundColor: getAvatarBgColor(user.name) }">
                  {{ user.name.slice(-2) }}
                </div>
                <div class="user-details">
                  <div class="user-name-row">
                    <span class="user-name">{{ user.name }}</span>
                    <span class="status-badge badge-rejected">반려됨 (표시안함)</span>
                  </div>
                  <div class="user-info-text">{{ user.department }} · {{ user.rank }}</div>
                  <div class="user-phone-text">{{ user.phone }}</div>
                  <div class="user-date-info">
                    <span class="date-label">신청:</span> {{ user.regDate }}
                  </div>
                </div>
              </div>

              <!-- Action buttons -->
              <div class="user-card-actions">
                <button class="btn-user-pending" @click="handleUnhide(user.phone)">다시 표시</button>
              </div>
            </div>
          </template>
        </div>
      </div>
    </main>

    <!-- Bottom Tab Navigation -->
    <nav class="tab-navigation">
      <div 
        class="tab-item" 
        :class="{ active: activeTab === 'approvals' }" 
        @click="activeTab = 'approvals'; showHiddenList = false;"
      >
        승인관리 ({{ pendingCount }})
      </div>
      <div 
        class="tab-item" 
        :class="{ active: activeTab === 'notices' }" 
        @click="activeTab = 'notices'"
      >
        공지관리
      </div>
    </nav>

    <!-- Photo Lightbox Modal -->
    <transition name="fade">
      <div v-if="lightboxPhoto" class="lightbox-overlay" @click.self="closeLightbox">
        <div class="lightbox-box">
          <div class="lightbox-header">
            <span class="lightbox-name">{{ lightboxName }}</span>
            <button class="lightbox-close-btn" @click="closeLightbox">✕</button>
          </div>
          <img :src="lightboxPhoto" alt="증명사진" class="lightbox-img" />
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import Logo from '../components/Logo.vue';
import { 
  User, getUsers, updateApprovalStatus, hideUser, unhideUser,
  Notice, getNotices, addNotice, updateNotice, deleteNotice 
} from '../utils/db';

defineEmits<{
  (e: 'navigate', view: 'login'): void;
}>();

const activeTab = ref<'approvals' | 'notices'>('approvals');
const showHiddenList = ref(false);
const lightboxPhoto = ref('');
const lightboxName = ref('');

const openLightbox = (photo: string, name: string) => {
  lightboxPhoto.value = photo;
  lightboxName.value = name;
};
const closeLightbox = () => {
  lightboxPhoto.value = '';
  lightboxName.value = '';
};
const userList = ref<User[]>([]);
const notices = ref<Notice[]>([]);

// Filter and search states
const filterStatus = ref<'all' | 'pending' | 'approved' | 'rejected'>('all');
const searchQuery = ref('');

// Form states
const isFormOpen = ref(false);
const isEditing = ref(false);
const editingId = ref('');
const noticeTitle = ref('');
const noticeContent = ref('');
const noticePinned = ref(false);

const loadData = async () => {
  userList.value = await getUsers();
  // Sort userList: pending first, then by registration date descending
  userList.value.sort((a, b) => {
    if (a.status === 'pending' && b.status !== 'pending') return -1;
    if (a.status !== 'pending' && b.status === 'pending') return 1;
    return b.regDate.localeCompare(a.regDate);
  });
  notices.value = await getNotices();
};

// Statistics counts
const pendingCount = computed(() => userList.value.filter(u => u.status === 'pending' && !u.isHidden).length);
const approvedCount = computed(() => userList.value.filter(u => u.status === 'approved' && !u.isHidden).length);
const rejectedCount = computed(() => userList.value.filter(u => u.status === 'rejected' && !u.isHidden).length);
const totalCount = computed(() => userList.value.filter(u => !u.isHidden).length);
const hiddenCount = computed(() => userList.value.filter(u => u.isHidden).length);

const filteredUsers = computed(() => {
  let list = userList.value;

  // Filter based on showHiddenList
  if (showHiddenList.value) {
    list = list.filter(u => u.isHidden);
  } else {
    list = list.filter(u => !u.isHidden);
    // 1. Filter by Status Tab
    if (filterStatus.value !== 'all') {
      list = list.filter(u => u.status === filterStatus.value);
    }
  }

  // 2. Filter by Search Query (name, department, phone)
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.trim().toLowerCase();
    const numericQ = q.replace(/[^0-9]/g, '');
    list = list.filter(u => {
      const nameMatch = u.name.toLowerCase().includes(q);
      const deptMatch = u.department.toLowerCase().includes(q);
      const phoneMatch = u.phone.includes(q);
      const numericPhoneMatch = numericQ ? u.phone.replace(/[^0-9]/g, '').includes(numericQ) : false;
      return nameMatch || deptMatch || phoneMatch || numericPhoneMatch;
    });
  }

  return list;
});

// Avatar background colors matching the screenshot
const getAvatarBgColor = (name: string) => {
  if (name === '이서연') return '#881337'; // Burgundy
  if (name === '박준호') return '#14532d'; // Forest green
  if (name === '김민수') return '#1e3a8a'; // Dark navy
  if (name === '정하늘') return '#1d4ed8'; // Royal blue
  
  // Hash function for any new registration fallback color
  const colors = ['#1e3a8a', '#0d9488', '#b91c1c', '#6d28d9', '#4338ca', '#be185d'];
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum += name.charCodeAt(i);
  }
  return colors[sum % colors.length];
};

const handleApprove = async (phone: string) => {
  await updateApprovalStatus(phone, 'approved');
  await loadData();
};

const handleReject = async (phone: string) => {
  if (confirm('이 가입 신청을 반려하시겠습니까?')) {
    await updateApprovalStatus(phone, 'rejected');
    await loadData();
  }
};

const handlePending = async (phone: string) => {
  if (confirm('이 사용자를 승인 대기 상태로 변경하시겠습니까?')) {
    await updateApprovalStatus(phone, 'pending');
    await loadData();
  }
};

const handleHide = async (phone: string) => {
  if (confirm('이 사용자를 목록에서 표시안함 처리하시겠습니까?')) {
    await hideUser(phone);
    await loadData();
  }
};

const handleUnhide = async (phone: string) => {
  if (confirm('이 사용자를 다시 승인 관리 목록에 표시하시겠습니까?')) {
    await unhideUser(phone);
    await loadData();
  }
};

// Notice management actions
const openCreateForm = () => {
  isEditing.value = false;
  editingId.value = '';
  noticeTitle.value = '';
  noticeContent.value = '';
  noticePinned.value = false;
  isFormOpen.value = true;
};

const closeForm = () => {
  isFormOpen.value = false;
  isEditing.value = false;
  editingId.value = '';
  noticeTitle.value = '';
  noticeContent.value = '';
  noticePinned.value = false;
};

const saveNoticeItem = async () => {
  if (!noticeTitle.value.trim()) {
    alert('공지 제목을 입력하세요.');
    return;
  }
  if (!noticeContent.value.trim()) {
    alert('공지 내용을 입력하세요.');
    return;
  }

  const currentDate = new Date().toISOString().slice(0, 10).replace(/-/g, '.');

  if (isEditing.value) {
    await updateNotice(editingId.value, {
      title: noticeTitle.value.trim(),
      content: noticeContent.value.trim(),
      date: currentDate,
      isPinned: noticePinned.value
    });
  } else {
    await addNotice({
      title: noticeTitle.value.trim(),
      content: noticeContent.value.trim(),
      date: currentDate,
      isPinned: noticePinned.value
    });
  }

  closeForm();
  await loadData();
};

const startEdit = (notice: Notice) => {
  isEditing.value = true;
  editingId.value = notice.id;
  noticeTitle.value = notice.title;
  noticeContent.value = notice.content;
  noticePinned.value = notice.isPinned;
  isFormOpen.value = true;
  
  // Scroll to top of content area to see the form
  const contentArea = document.querySelector('.content-area');
  if (contentArea) {
    contentArea.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

const handleDeleteNotice = async (id: string) => {
  if (confirm('이 공지사항을 정말 삭제하시겠습니까?')) {
    await deleteNotice(id);
    await loadData();
  }
};

onMounted(() => {
  loadData();
});
</script>

<style scoped>
.admin-view-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  position: relative;
  overflow: hidden;
}

.admin-badge {
  background-color: var(--primary-color) !important;
  font-weight: 700;
}

.admin-content {
  padding-bottom: 84px;
}

/* Filter tab bar */
.filter-tab-bar {
  display: flex;
  background-color: #f1f5f9;
  padding: 4px;
  border-radius: 12px;
  margin-bottom: 16px;
  width: 100%;
}

.filter-tab-btn {
  flex: 1;
  border: none;
  background: transparent;
  padding: 8px 4px;
  font-size: 13px;
  font-weight: 700;
  color: #64748b;
  border-radius: 9px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: all 0.2s ease;
}

.filter-tab-btn.active {
  background-color: #ffffff;
  color: var(--primary-color);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.filter-count {
  font-size: 10px;
  background-color: #e2e8f0;
  color: #475569;
  padding: 1px 6px;
  border-radius: 9999px;
  font-weight: 800;
  transition: all 0.2s ease;
}

.filter-tab-btn.active .filter-count {
  background-color: var(--primary-color);
  color: #ffffff;
}

/* Search bar */
.search-bar-container {
  position: relative;
  width: 100%;
  margin-bottom: 20px;
}

.search-input {
  width: 100%;
  padding: 12px 38px 12px 14px;
  font-size: 14px;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background-color: #ffffff;
  color: #1e293b;
  font-weight: 600;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.search-input:focus {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px rgba(26, 54, 93, 0.1);
}

.search-clear-btn {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  cursor: pointer;
  font-size: 14px;
  padding: 4px;
  user-select: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.search-clear-btn:hover {
  background-color: #f1f5f9;
  color: #475569;
}

/* User lists */
.admin-user-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.no-results {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  background-color: #ffffff;
  border-radius: 16px;
  border: 1px dashed #cbd5e1;
  text-align: center;
  color: #64748b;
  gap: 8px;
}

.no-results-icon {
  font-size: 32px;
}

.no-results-text {
  font-size: 14px;
  font-weight: 600;
}

.user-item-card {
  background-color: #ffffff;
  border-radius: 16px;
  padding: 16px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.user-card-header {
  display: flex;
  gap: 14px;
  align-items: center;
}

.user-avatar {
  width: 60px;
  height: 80px;
  border-radius: 10px;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.5px;
  flex-shrink: 0;
  box-shadow: inset 0 -2px 4px rgba(0, 0, 0, 0.15);
}

.photo-avatar {
  background-color: transparent !important;
  box-shadow: none !important;
  overflow: hidden;
  border: 1px solid var(--border-color);
}

.user-photo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 10px;
}

.user-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.user-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.user-name {
  font-size: 16px;
  font-weight: 800;
  color: #1e293b;
}

.status-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 6px;
}

.badge-pending {
  background-color: #fef3c7;
  color: #d97706;
}

.badge-approved {
  background-color: #d1fae5;
  color: #065f46;
}

.badge-rejected {
  background-color: #fee2e2;
  color: #991b1b;
}

.user-info-text {
  font-size: 13px;
  color: #475569;
  font-weight: 600;
}

.user-phone-text {
  font-size: 12px;
  color: #94a3b8;
  font-weight: 500;
}

.user-date-info {
  font-size: 11px;
  color: #64748b;
  font-weight: 500;
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.date-label {
  color: #94a3b8;
  font-weight: 600;
}

.date-divider {
  color: #cbd5e1;
  margin: 0 2px;
}

.user-card-actions {
  display: flex;
  gap: 8px;
  margin-top: 14px;
  border-top: 1px solid #f1f5f9;
  padding-top: 12px;
}

.btn-user-reject, .btn-user-approve, .btn-user-pending, .btn-user-hide {
  flex: 1;
  padding: 10px;
  font-size: 13px;
  font-weight: 700;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.btn-user-reject {
  background-color: #fee2e2;
  color: var(--accent-red);
}

.btn-user-reject:hover {
  background-color: #fecaca;
}

.btn-user-approve {
  background-color: #059669; /* emerald green */
  color: #ffffff;
}

.btn-user-approve:hover {
  background-color: #047857;
}

.btn-user-pending {
  background-color: #f1f5f9;
  color: #475569;
}

.btn-user-pending:hover {
  background-color: #e2e8f0;
}

.btn-user-hide {
  background-color: #64748b;
  color: #ffffff;
}

.btn-user-hide:hover {
  background-color: #475569;
}

/* Hidden users page styles */
.hidden-users-link-container {
  display: flex;
  justify-content: flex-end;
  margin-top: -8px;
  margin-bottom: 16px;
}

.btn-link-hidden-users {
  background: none;
  border: none;
  color: #64748b;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.2s ease;
}

.btn-link-hidden-users:hover {
  background-color: #e2e8f0;
  color: var(--primary-color);
}

.hidden-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.btn-back-hidden {
  background: none;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px;
  border-radius: 50%;
  transition: background-color 0.2s ease;
}

.btn-back-hidden:hover {
  background-color: #e2e8f0;
}

/* Notice View Header styles */
.notice-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.btn-add-notice {
  background-color: var(--primary-color);
  color: #ffffff;
  border: none;
  font-size: 12px;
  font-weight: 700;
  padding: 8px 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-add-notice:hover {
  background-color: var(--primary-hover);
}

/* Form Styles */
.form-container-card {
  padding: 20px;
  border: 1.5px solid var(--primary-color);
  margin-bottom: 24px;
  box-shadow: 0 4px 12px rgba(26, 54, 93, 0.08);
}

.form-title-text {
  font-size: 14px;
  font-weight: 800;
  color: var(--primary-color);
  margin-bottom: 14px;
}

.toggle-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.toggle-label {
  font-size: 13px;
  font-weight: 700;
  color: #475569;
}

.form-actions-row {
  display: flex;
  gap: 8px;
}

.btn-form-cancel, .btn-form-save {
  flex: 1;
  padding: 12px;
  font-size: 14px;
  font-weight: 700;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-form-cancel {
  background-color: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: #475569;
}

.btn-form-cancel:hover {
  background-color: #e2e8f0;
}

.btn-form-save {
  background-color: var(--primary-color);
  color: #ffffff;
  border: none;
}

.btn-form-save:hover {
  background-color: var(--primary-hover);
}

/* Switch styling */
.switch {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #cbd5e1;
  transition: .3s;
}

.slider:before {
  position: absolute;
  content: "";
  height: 18px;
  width: 18px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: .3s;
}

input:checked + .slider {
  background-color: var(--primary-color);
}

input:checked + .slider:before {
  transform: translateX(20px);
}

.slider.round {
  border-radius: 34px;
}

.slider.round:before {
  border-radius: 50%;
}

/* Notices admin list */
.admin-notice-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.notice-admin-item {
  background-color: #ffffff;
  border-radius: 16px;
  padding: 16px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.notice-admin-content-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.notice-admin-title-line {
  display: flex;
  align-items: center;
  gap: 6px;
}

.pinned-badge {
  background-color: var(--accent-red-bg);
  color: var(--accent-red);
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 6px;
  flex-shrink: 0;
}

.notice-title-text {
  font-size: 15px;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.3;
}

.notice-admin-date-line {
  font-size: 12px;
  color: #64748b;
  font-weight: 500;
}

.notice-admin-buttons {
  display: flex;
  gap: 8px;
}

.btn-action-edit, .btn-action-delete {
  flex: 1;
  padding: 8px;
  font-size: 12.5px;
  font-weight: 700;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.btn-action-edit {
  background-color: #e2e8f0;
  color: #334155;
}

.btn-action-edit:hover {
  background-color: #cbd5e1;
}

.btn-action-delete {
  background-color: #fee2e2;
  color: var(--accent-red);
}

.btn-action-delete:hover {
  background-color: #fecaca;
}

/* slide transitions for form */
.slide-down-enter-active, .slide-down-leave-active {
  transition: all 0.25s ease-out;
  max-height: 400px;
  opacity: 1;
  overflow: hidden;
}

.slide-down-enter-from, .slide-down-leave-to {
  max-height: 0;
  opacity: 0;
  margin-bottom: 0;
  padding-top: 0;
  padding-bottom: 0;
}

/* Lightbox */
.lightbox-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.75);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.lightbox-box {
  background: #ffffff;
  border-radius: 16px;
  overflow: hidden;
  max-width: 320px;
  width: 100%;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.4);
}

.lightbox-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid #e2e8f0;
}

.lightbox-name {
  font-size: 14px;
  font-weight: 700;
  color: var(--primary-color);
}

.lightbox-close-btn {
  background: none;
  border: none;
  font-size: 16px;
  color: #94a3b8;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 6px;
  line-height: 1;
  transition: background-color 0.2s ease;
}

.lightbox-close-btn:hover {
  background-color: #f1f5f9;
  color: #475569;
}

.lightbox-img {
  width: 100%;
  display: block;
  object-fit: contain;
  max-height: 70vh;
}

.photo-avatar {
  cursor: pointer;
}

.photo-avatar:hover .user-photo-img {
  opacity: 0.85;
  outline: 2px solid var(--primary-color);
}

/* Fade transition for lightbox */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
