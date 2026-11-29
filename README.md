# CPNT AutoPost Interface (Frontend SvelteKit)

Antarmuka web editorial untuk otomasi dan penjadwalan utas Shopee Affiliate ke **Meta Threads** dengan prinsip desain **Strict Monochrome** dan panduan **Anti-Slop**.

## Tech Stack
- **Framework:** SvelteKit (JavaScript, Vite)
- **Styling:** Tailwind CSS (Mode Monokrom #FFFFFF / #0A0A0A)
- **Tipografi:** Inter, JetBrains Mono (dengan `tabular-nums` untuk penghitung karakter 500)
- **Komponen:**
  - `Sidebar.svelte`: Minimal rail navigation ala Threads + toggle Light/Dark mode
  - `ThreadPreview.svelte`: Pratinjau utas interaktif dengan garis vertikal 2px dan inline editing
  - `RuleSelector.svelte`: Kontrol segmented 1-4 post & pemilih komponen CPNT

## Setup & Instalasi

1. Instal dependensi:
   ```bash
   npm install
   ```

2. Jalankan development server:
   ```bash
   npm run dev
   ```
   *Aplikasi dapat diakses di `http://localhost:5173`.*

3. Build untuk produksi:
   ```bash
   npm run build
   npm run preview
   ```
