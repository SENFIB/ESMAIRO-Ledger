#!/usr/bin/env bash
# ============================================================
#  استقرار ورکر کاملاً جدید روی حساب کلودفلر «خودت»
#  بی‌ربط به ورکر قبلی — دیتابیس خالی، کلید تازه
#  استفاده:  bash setup.sh   یا   bash setup.sh اسم-دلخواه
# ============================================================
set -euo pipefail

NAME="${1:-esmairo-ledger-admin}"
REPO_DIR="${2:-$HOME/esmairo-party-deploy}"

echo "==> اسم ورکر جدید: $NAME"

command -v npx >/dev/null 2>&1 || { echo "❌ اول Node.js نصب کن: https://nodejs.org"; exit 1; }
command -v git >/dev/null 2>&1 || { echo "❌ git لازم است"; exit 1; }

# ۱) کلون تازه پروژه سرور (هیچ ربطی به ورکر قبلی ندارد)
if [ ! -d "$REPO_DIR" ]; then
  echo "==> کلون SENFIB/esmairo-party ..."
  git clone https://github.com/SENFIB/esmairo-party.git "$REPO_DIR"
fi
cd "$REPO_DIR"

# ۲) عوض کردن اسم ورکر در wrangler.jsonc
python3 - "$NAME" <<'PY'
import io, re, sys
name = sys.argv[1]
p = "wrangler.jsonc"
s = io.open(p, encoding="utf-8").read()
s2, n = re.subn(r'"name"\s*:\s*"[^"]*"', '"name": "%s"' % name, s, count=1)
assert n == 1, "name field not found in wrangler.jsonc"
io.open(p, "w", encoding="utf-8").write(s2)
print("==> wrangler name ->", name)
PY

# ۳) ورود به کلودفلر (مرورگر باز می‌شود — با حساب «جدید» وارد شو)
echo "==> wrangler login (در مرورگر: حساب جدید را انتخاب کن)"
npx wrangler login

# ۴) استقرار
echo "==> wrangler deploy ..."
npx wrangler deploy

# ۵) کلید ادمین تازه (کیاستور محیط جدید)
echo ""
echo "==> حالا ADMIN_KEY جدید بساز (رمزی که فقط خودت را می‌دانی):"
npx wrangler secret put ADMIN_KEY

# ۶) نتیجه
echo ""
echo "✅ تمام شد. آدرس‌هایت:"
npx wrangler deployments list 2>/dev/null | head -8 || true
echo ""
echo "راهنما: deploy/cloudflare-new/README.md"
