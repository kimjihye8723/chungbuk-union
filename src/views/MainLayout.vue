<template>
  <div class="main-layout">
    <!-- Header -->
    <header class="header">
      <div class="header-logo-container">
        <Logo />
      </div>
      <div class="header-actions">
        <span class="header-badge">조합원</span>
        <button class="header-logout-btn" @click="$emit('logout')">로그아웃</button>
      </div>
    </header>

    <!-- Main Content Container -->
    <main class="content-area">
      <transition name="fade" mode="out-in">
        <CardTab v-if="activeTab === 'card'" :user="user" />
        <NoticeTab v-else-if="activeTab === 'notice'" />
      </transition>
    </main>

    <!-- Bottom Tab Navigation -->
    <nav class="tab-navigation">
      <div 
        class="tab-item" 
        :class="{ active: activeTab === 'card' }" 
        @click="activeTab = 'card'"
      >
        조합원증
      </div>
      <div 
        class="tab-item" 
        :class="{ active: activeTab === 'notice' }" 
        @click="activeTab = 'notice'"
      >
        공지사항
      </div>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import Logo from '../components/Logo.vue';
import CardTab from '../components/CardTab.vue';
import NoticeTab from '../components/NoticeTab.vue';
import { User } from '../utils/db';

defineProps<{
  user: User;
}>();

defineEmits<{
  (e: 'logout'): void;
}>();

const activeTab = ref<'card' | 'notice'>('card');
</script>

<style scoped>
.main-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  position: relative;
  overflow: hidden;
}

.header-actions {
  display: flex;
  align-items: center;
}
</style>
