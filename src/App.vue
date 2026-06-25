<template>
  <div class="app-viewport">
    <transition name="fade" mode="out-in">
      <LoginView 
        v-if="currentView === 'login'" 
        @navigate="handleNavigate"
        @login-success="handleLoginSuccess"
      />
      <SignUpView 
        v-else-if="currentView === 'signup'" 
        @navigate="handleNavigate"
      />
      <MainLayout 
        v-else-if="currentView === 'main' && currentUser" 
        :user="currentUser"
        @logout="handleLogout"
      />
      <AdminView 
        v-else-if="currentView === 'admin'" 
        @navigate="handleNavigate"
      />
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import LoginView from './views/LoginView.vue';
import SignUpView from './views/SignUpView.vue';
import MainLayout from './views/MainLayout.vue';
import AdminView from './views/AdminView.vue';
import { findUserByPhone, User } from './utils/db';

const currentView = ref<'login' | 'signup' | 'main' | 'admin'>('login');
const currentUserPhone = ref('');
const currentUser = ref<User | null>(null);

const initSession = async () => {
  const savedView = localStorage.getItem('currentView');
  const savedPhone = localStorage.getItem('userPhone');

  if (savedView === 'admin') {
    currentView.value = 'admin';
  } else if (savedView === 'main' && savedPhone) {
    currentUserPhone.value = savedPhone;
    const user = await findUserByPhone(savedPhone);
    if (user) {
      currentUser.value = user;
      currentView.value = 'main';
    } else {
      handleLogout();
    }
  } else if (savedView === 'signup') {
    currentView.value = 'signup';
  } else {
    currentView.value = 'login';
  }
};

onMounted(() => {
  initSession();
});

const handleNavigate = (view: 'login' | 'signup' | 'main' | 'admin') => {
  currentView.value = view;
  localStorage.setItem('currentView', view);
};

const handleLoginSuccess = async (phone: string) => {
  currentUserPhone.value = phone;
  currentUser.value = await findUserByPhone(phone) || null;
  currentView.value = 'main';
  
  localStorage.setItem('currentView', 'main');
  localStorage.setItem('userPhone', phone);
};

const handleLogout = () => {
  currentUserPhone.value = '';
  currentUser.value = null;
  currentView.value = 'login';
  
  localStorage.removeItem('currentView');
  localStorage.removeItem('userPhone');
};
</script>

<style>
/* Global resets or overrides for smooth scroll */
.app-viewport {
  width: 100%;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* App transition fade */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.fade-enter-from {
  opacity: 0;
  transform: translateY(4px);
}
.fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
