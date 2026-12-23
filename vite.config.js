import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))

// src/core is the AnniGo mobile app's data layer (API services, mappers, Redux store, actions, live sync),
// copied unchanged. These aliases give its few react-native imports browser versions.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      'react-native': here('./src/web/shims/react-native.ts'),
      '@react-native-async-storage/async-storage': here('./src/web/shims/async-storage.ts'),
      '@react-native-community/geolocation': here('./src/web/shims/geolocation.ts'),
    },
  },
  define: { __DEV__: JSON.stringify(mode !== 'production') },
  server: { port: 5173 },
}))
