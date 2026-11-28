#!/usr/bin/env bash
# SASS-Coach API smoke test — runs the SAME code against a SQLite mirror of the
# PostgreSQL schema (this sandbox has no PostgreSQL/Docker). Reproducible:
#   cd server && npm run smoke
set -u
cd "$(dirname "$0")/.."

export DATABASE_URL="file:./smoke.db"
# Use locally installed Prisma engines directly (avoids a CDN re-download;
# the files exist in node_modules/@prisma/engines after npm install).
if [ -f node_modules/@prisma/engines/schema-engine-debian-openssl-3.0.x ]; then
  export PRISMA_SCHEMA_ENGINE_BINARY="$PWD/node_modules/@prisma/engines/schema-engine-debian-openssl-3.0.x"
  export PRISMA_QUERY_ENGINE_LIBRARY="$PWD/node_modules/@prisma/engines/libquery_engine-debian-openssl-3.0.x.so.node"
fi
export CHECKPOINT_DISABLE=1
export PORT=4100
export JWT_ACCESS_SECRET="smoke-access-secret"
export JWT_REFRESH_SECRET="smoke-refresh-secret"
export CORS_ORIGIN="http://localhost:3000"
BASE="http://localhost:4100/api"

echo "== 1. Generate SQLite schema + client =="
node scripts/make-sqlite-schema.mjs || exit 1
rm -f prisma/smoke.db
npx prisma generate --schema prisma/schema.sqlite.prisma >/dev/null || { echo "SQLITE GENERATE FAILED"; exit 1; }
npx prisma db push --schema prisma/schema.sqlite.prisma --skip-generate >/dev/null || { echo "DB PUSH FAILED"; exit 1; }
echo "db pushed"

echo "== 2. Seed =="
DATABASE_URL="file:./smoke.db" npx tsx prisma/seed.ts

echo "== 3. Build + start server =="
npm run build >/dev/null 2>&1 || { echo "BUILD FAILED"; exit 1; }
node dist/src/index.js > /tmp/sass-smoke-server.log 2>&1 &
SERVER_PID=$!
cleanup() { kill $SERVER_PID 2>/dev/null; }
trap cleanup EXIT
for i in $(seq 1 30); do
  curl -s "$BASE/health" >/dev/null 2>&1 && break
  sleep 1
done

pass=0; fail=0
check() { # name, condition(0/1)
  if [ "$2" = "0" ]; then echo "PASS: $1"; pass=$((pass+1)); else echo "FAIL: $1"; fail=$((fail+1)); fi
}

echo "== 4. Health =="
curl -s "$BASE/health"; echo
curl -s "$BASE/health" | grep -q '"status":"ok"'; check "health ok" $?

echo "== 5. Register =="
REG=$(curl -s -X POST "$BASE/auth/register" -H 'Content-Type: application/json' -d '{"email":"smoke@test.com","password":"Smoke@12345","fullName":"مستخدم تجريبي","age":30,"gender":"MALE","currentWeight":90,"targetWeight":80,"height":175,"goal":"FAT_LOSS","activityLevel":"MODERATE"}')
echo "$REG" | head -c 300; echo
echo "$REG" | grep -q '"accessToken"'; check "register returns tokens" $?

echo "== 6. Login (admin + trainee) =="
ADMIN=$(curl -s -X POST "$BASE/auth/login" -H 'Content-Type: application/json' -d '{"email":"admin@sass-coach.com","password":"Admin@12345"}')
ADMIN_TOKEN=$(echo "$ADMIN" | sed -n 's/.*"accessToken":"\([^"]*\)".*/\1/p')
TRAINEE=$(curl -s -X POST "$BASE/auth/login" -H 'Content-Type: application/json' -d '{"email":"trainee1@sass-coach.com","password":"Trainee@12345"}')
TRAINEE_TOKEN=$(echo "$TRAINEE" | sed -n 's/.*"accessToken":"\([^"]*\)".*/\1/p')
REFRESH_TOKEN=$(echo "$TRAINEE" | sed -n 's/.*"refreshToken":"\([^"]*\)".*/\1/p')
[ -n "$ADMIN_TOKEN" ]; check "admin login" $?
[ -n "$TRAINEE_TOKEN" ]; check "trainee login" $?

echo "== 7. Refresh rotation =="
NEW=$(curl -s -X POST "$BASE/auth/refresh" -H 'Content-Type: application/json' -d "{\"refreshToken\":\"$REFRESH_TOKEN\"}")
echo "$NEW" | grep -q '"accessToken"'; check "refresh issues new access token" $?
OLD_AGAIN=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/auth/refresh" -H 'Content-Type: application/json' -d "{\"refreshToken\":\"$REFRESH_TOKEN\"}")
[ "$OLD_AGAIN" = "401" ]; check "old refresh token rejected after rotation (got $OLD_AGAIN)" $?

echo "== 8. RBAC: trainee -> /admin/stats must be 403 =="
CODE=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/admin/stats" -H "Authorization: Bearer $TRAINEE_TOKEN")
[ "$CODE" = "403" ]; check "trainee denied admin stats (got $CODE)" $?
CODE=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/admin/stats")
[ "$CODE" = "401" ]; check "anonymous denied admin stats (got $CODE)" $?

echo "== 9. Packages (public) =="
curl -s "$BASE/packages" | grep -q 'الاحترافية'; check "packages list contains الاحترافية" $?

echo "== 10. Create check-in as trainee =="
CI=$(curl -s -X POST "$BASE/check-ins" -H "Authorization: Bearer $TRAINEE_TOKEN" -H 'Content-Type: application/json' -d '{"weekNumber":2,"weight":92.8,"bodyFat":26.5,"measurements":{"waist":96},"notes":"أسبوع جيد"}')
echo "$CI" | head -c 300; echo
echo "$CI" | grep -q '"weight":92.8'; check "check-in created" $?

echo "== 11. Admin stats with admin token =="
STATS=$(curl -s "$BASE/admin/stats" -H "Authorization: Bearer $ADMIN_TOKEN")
echo "$STATS" | head -c 400; echo
echo "$STATS" | grep -q '"totalUsers"'; check "admin stats returned" $?
echo "$STATS" | grep -q '"total":499'; check "revenue counts confirmed payment only (499)" $?

echo "== 12. Coupon validate =="
curl -s -X POST "$BASE/coupons/validate" -H "Authorization: Bearer $TRAINEE_TOKEN" -H 'Content-Type: application/json' -d '{"code":"WELCOME10","amount":499}' | grep -q '"valid":true'; check "WELCOME10 valid (10% of 499)" $?

echo "== 13. Subscription creates PENDING payment (never auto-paid) =="
PKG_ID=$(curl -s "$BASE/packages" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);const items=j.data||j;const p=items.find(x=>x.slug==='basic');console.log(p?p.id:'')})")
SUB=$(curl -s -X POST "$BASE/subscriptions" -H "Authorization: Bearer $TRAINEE_TOKEN" -H 'Content-Type: application/json' -d "{\"packageId\":\"$PKG_ID\"}")
echo "$SUB" | head -c 300; echo
echo "$SUB" | grep -q '"status":"PENDING"'; check "subscription+payment are PENDING" $?

echo ""
echo "SMOKE RESULT: $pass passed, $fail failed"
[ "$fail" = "0" ]
