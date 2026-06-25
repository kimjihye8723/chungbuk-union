<template>
  <div class="notice-tab-container">
    <div class="screen-title-area">
      <h1 class="screen-title">공지사항</h1>
    </div>

    <!-- Notice List -->
    <div class="notice-list">
      <div 
        v-for="notice in notices" 
        :key="notice.id" 
        class="notice-card"
        :class="{ expanded: expandedIds.includes(notice.id) }"
        @click="toggleNotice(notice.id)"
      >
        <div class="notice-header">
          <div class="notice-title-row">
            <span v-if="notice.isPinned" class="pinned-badge">고정</span>
            <h3 class="notice-title">{{ notice.title }}</h3>
          </div>
          <span class="notice-date">{{ notice.date }}</span>
        </div>
        
        <!-- Accordion Content -->
        <transition name="accordion">
          <div v-if="expandedIds.includes(notice.id)" class="notice-body">
            <p class="notice-content">{{ notice.content }}</p>
          </div>
        </transition>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Notice, getNotices } from '../utils/db';

const notices = ref<Notice[]>([]);
const expandedIds = ref<string[]>([]);

const loadNotices = async () => {
  notices.value = await getNotices();
  // By default, expand all pinned notices
  expandedIds.value = notices.value
    .filter(n => n.isPinned)
    .map(n => n.id);
};

const toggleNotice = (id: string) => {
  const index = expandedIds.value.indexOf(id);
  if (index > -1) {
    expandedIds.value.splice(index, 1);
  } else {
    expandedIds.value.push(id);
  }
};

onMounted(() => {
  loadNotices();
});
</script>

<style scoped>
.notice-tab-container {
  width: 100%;
}

.notice-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.notice-card {
  background-color: #ffffff;
  border-radius: 16px;
  padding: 20px;
  border: 1px solid var(--border-color);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.notice-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.04);
}

.notice-card:active {
  transform: translateY(0);
}

.notice-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.notice-title-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.pinned-badge {
  background-color: var(--accent-red-bg);
  color: var(--accent-red);
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 6px;
  flex-shrink: 0;
  margin-top: 2px;
}

.notice-title {
  font-size: 15.5px;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.4;
  letter-spacing: -0.5px;
}

.notice-date {
  font-size: 12px;
  color: var(--text-muted);
  font-weight: 500;
}

.notice-body {
  border-top: 1px solid #f1f5f9;
  margin-top: 14px;
  padding-top: 14px;
}

.notice-content {
  font-size: 14px;
  color: #475569;
  line-height: 1.6;
  white-space: pre-line;
}

/* Accordion Transition */
.accordion-enter-active, .accordion-leave-active {
  transition: max-height 0.3s ease, opacity 0.3s ease, padding 0.3s ease;
  max-height: 200px;
  opacity: 1;
  overflow: hidden;
}

.accordion-enter-from, .accordion-leave-to {
  max-height: 0;
  opacity: 0;
  padding-top: 0;
  margin-top: 0;
}
</style>
