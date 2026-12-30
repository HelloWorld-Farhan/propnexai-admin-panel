# 🛡️ PropnexAI Admin Panel - Operations & Control Console

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white"/>
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB"/>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white"/>
  <img src="https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white"/>
  <img src="https://img.shields.io/badge/License-MIT-brightgreen?style=for-the-badge"/>
</p>

<p align="center">
  <strong>PropnexAI Admin Panel</strong> is the internal operations console built with Next.js App Router for managing tenant companies, approvals, DID number assignments, white-label branding, agent libraries, job applications, and billing alerts.
</p>

---

## ✨ Features

- **Tenant & Approval Management:** Review pending user registrations, approve/decline companies, allocate credits, and inspect detailed organization records.
- **DID & Telephony Control:** Manage phone number inventory, process assignment requests, and synchronize live changes with the voice web platform.
- **White-Label Branding Suite:** Configure custom domains, onboarding links, logos, and client DNS setup workflows from a unified dark UI.
- **Agent Library & Audio Player:** Upload, preview, and assign voice AI agent templates across organizations.
- **Environment-Driven Configuration:** All backend APIs, website URLs, guide links, and notification webhooks are configured strictly via environment variables — zero hardcoded URLs or secrets.
- **Modern Dark UI:** Crafted with Radix UI primitives, TanStack Table, Framer Motion, and Tailwind CSS v4.

---

## 📥 Environment Setup

Create a `.env.local` file in the project root and configure your values before running (never commit `.env*` files):

Key variable groups:
- **Database:** `DATABASE_URL`
- **Admin Session & Auth:** `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `JWT_SECRET`
- **Service URLs:** `MAIN_SERVER_URL`, `VOICE_WEB_URL`, `NEXT_PUBLIC_MAIN_WEBSITE_URL`, `NEXT_PUBLIC_WHITE_LABEL_GUIDE_URL`
- **Webhooks:** `GOOGLE_APPS_SCRIPT_URL`, `APPS_SCRIPT_WEBHOOK_URL`

---

## 💻 How to Build & Run (For Developers)

Before you begin, ensure you have **Node.js (v18+)** and **npm** installed.

### Step 1 — Clone the Repository
```bash
git clone https://github.com/HelloWorld-Farhan/propnexai-admin-panel.git
cd propnexai-admin-panel
```

### Step 2 — Install Dependencies
```bash
npm install
```

### Step 3 — Generate Prisma Client
```bash
npm run db:generate
```

### Step 4 — Run Locally (Development)
```bash
npm run dev
```
*Runs on `http://localhost:3003` by default.*

### Step 5 — Build for Production
```bash
npm run build
npm run start
```

---

## 👨‍💻 Author

**Farhan Khalid**  
📧 farhankhalid17968@gmail.com  
🔗 [LinkedIn](https://www.linkedin.com/in/farhan-khalid-117514259/)  
🐙 [GitHub](https://github.com/HelloWorld-Farhan)  

---

## 📄 License

```text
MIT License

Copyright (c) 2026 Farhan Khalid

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is furnished
to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
```

---

## 🌟 Support

If you found this project helpful, please consider giving it a ⭐ on GitHub!

<p align="center">Made with ❤️ in India</p>
