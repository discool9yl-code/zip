# نشر LOAYX

البوت يعمل بعملية Node واحدة + SQLite. **مهم:** خزّن `data/` على قرص دائم،
وإلا ستضيع قاعدة البيانات عند إعادة النشر على الاستضافات المؤقتة.

## المتغيرات المطلوبة (من `.env.example`)
`DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_GUILD_ID`, `PREFIX`, والاختياري:
`GIPHY_API_KEY`, `KLIPY_API_KEY`, `ANTHROPIC_API_KEY`, `DATABASE_PATH=/app/data/loayx.sqlite`, `DASHBOARD_PORT`

## الأسهل — Docker على أي VPS
```bash
tar -xzf loayx-deploy.tar.gz
cp .env.example .env   # ضع التوكن الحقيقي
docker compose up -d --build
docker compose logs -f
```

## Railway / Render / Fly.io
- Railway: ارفع المشروع، أضف Volume على `/app/data` ومتغيرات البيئة، النشر تلقائي من Dockerfile.
- Render: Blueprint من `render.yaml` (الخطة المجانية مؤقتة القرص — للتجربة فقط).
- Fly.io: `fly launch` ثم `fly volumes create loayx_data 1` ثم `fly deploy`.

## ملاحظات
- نسخة واحدة فقط (قفل ملف) — لا تشغّل نسختين على نفس التوكن.
- لوحة المعلومات اختيارية: `node scripts/dashboard.js` بمنفذ `DASHBOARD_PORT`.
