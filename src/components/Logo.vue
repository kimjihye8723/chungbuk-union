<template>
  <div class="logo-container" :class="{ center: centered }">
    <img src="../assets/logo.png" alt="충청북도공무원노동조합" class="logo-img" />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  centered?: boolean;
}>();
</script>

<style scoped>
.logo-container {
  display: flex;
  align-items: center;
}

.logo-container.center {
  justify-content: center;
}

.logo-img {
  height: 28px;
  width: auto;
  object-fit: contain;
  display: block;
}

.logo-container.center .logo-img {
  height: 38px; /* Slightly larger on login and main entry screens */
}
</style>
