import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Content Security Policy: yalnız production build-ə əlavə olunur (dev serverin inline skriptlərini sındırmasın deyə).
// İstifadəçinin API açarı brauzerdə saxlandığı üçün, hər hansı XSS halında belə skriptlərin
// başqa ünvanlara məlumat göndərməsinin və kənar skript yükləməsinin qarşısını alır.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  // AI provayderləri (Study Friend) və tərcümə xidmətləri (Sözlərim)
  "connect-src 'self' https://api.anthropic.com https://api.openai.com https://generativelanguage.googleapis.com https://openrouter.ai https://translate.googleapis.com https://api.mymemory.translated.net",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const securityMeta = {
  name: 'lexa-security-meta',
  apply: 'build',
  transformIndexHtml() {
    return [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
      { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head-prepend' },
    ];
  },
};

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), securityMeta],
});
